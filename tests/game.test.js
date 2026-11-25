'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

class FakeSocket {
  constructor(io, id) { this.io = io; this.id = id; this.data = {}; this.handlers = {}; this.messages = []; this.rooms = new Set(); io.connections.set(id, this); }
  on(name, handler) { this.handlers[name] = handler; }
  join(code) { this.rooms.add(code); }
  leave(code) { this.rooms.delete(code); }
  client(name, payload = {}) { let result; this.handlers[name]?.(payload, response => { result = response; }); return result; }
  latest(name) { return this.messages.filter(v => v.name === name).at(-1)?.payload; }
}
class FakeIO {
  constructor() { this.handlers = {}; this.connections = new Map(); global.testIO = this; }
  on(name, handler) { this.handlers[name] = handler; }
  to(id) { return { emit: (name, payload) => { const socket = this.connections.get(id); if (socket) socket.messages.push({ name, payload }); } }; }
  connect(id) { const sock = new FakeSocket(this, id); this.handlers.connection(sock); return sock; }
}
function fakeExpress() {
  const app = () => {};
  app.use = () => {};
  app.disable = () => {};
  app.get = () => {};
  return app;
}
fakeExpress.static = () => (_req, _res, next) => next?.();
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'express') return fakeExpress;
  if (request === 'socket.io') return { Server: FakeIO };
  if (request === 'qrcode') return { toString: async () => '<svg></svg>' };
  return original.call(this, request, parent, isMain);
};
const { games, validateQuiz } = require(path.join(__dirname, '..', 'server.js'));
Module._load = original;
const testQuiz = {
  title: 'SVT en classe',
  questions: [{question: 'Quel gaz respirons-nous ?', choices: ['Azote', 'Oxygène', 'Argon', 'Hydrogène'], correctIndex: 1, seconds: 20, explanation: 'O2 est prélevé lors de la respiration.'}]
};
test('validation des questions et du format', () => {
  assert.equal(validateQuiz(testQuiz).questions[0].seconds, 20);
  assert.throws(() => validateQuiz({ title: '', questions: testQuiz.questions }), /titre/);
  assert.throws(() => validateQuiz({ title: 'Quiz', questions: [] }), /entre 1 et 35/);
  assert.throws(() => validateQuiz({ title: 'Quiz', questions: [{ ...testQuiz.questions[0], correctIndex: 8 }] }), /bonne réponse/);
  assert.equal(validateQuiz({ title: 'Test', questions: [{ ...testQuiz.questions[0], imageUrl: 'javascript:alert(1)' }] }).questions[0].imageUrl, '');
});
test('professeur + joueurs, quiz en direct, réponse et classement', () => {
  const io = global.testIO;
  const prof = io.connect('teacher1');
  const { ok, code, token } = prof.client('host:create', { quiz: testQuiz });
  assert.equal(ok, true);
  assert.match(code, /^\d{6}$/);
  assert.equal(games.get(code).phase, 'lobby');
  const lea = io.connect('student1');
  const join = lea.client('player:join', { code, name: 'Lea' });
  assert.equal(join.ok, true);
  assert.equal(lea.latest('game:state').phase, 'lobby');
  const max = io.connect('student2');
  assert.equal(max.client('player:join', { code, name: 'Max' }).ok, true);
  assert.equal(io.connect('student3').client('player:join', { code, name: 'lea' }).ok, false);
  assert.equal(prof.client('host:advance', { code, token }).ok, true);
  assert.equal(games.get(code).phase, 'question');
  assert.equal(lea.latest('game:state').question.correctIndex, undefined, 'solution cachée avant la correction');
  const ans = lea.client('player:answer', { index: 1 });
  assert.equal(ans.ok, true);
  assert.equal(lea.client('player:answer', { index: 1 }).ok, false, 'un seul vote');
  assert.equal(max.client('player:answer', { index: 3 }).ok, true);
  assert.equal(lea.latest('game:state').myScore, undefined, 'score caché pendant la question');
  assert.equal(prof.client('host:advance', { code, token }).ok, true);
  assert.equal(lea.latest('game:state').question.correctIndex, 1, 'correction visible');
  assert.equal(lea.latest('game:state').myAnswer.correct, true);
  assert.equal(max.latest('game:state').myAnswer.correct, false);
  assert.ok(lea.latest('game:state').myScore > 0);
  assert.equal(max.latest('game:state').myScore, 0);
  assert.equal(prof.latest('game:state').ranking[0].name, 'Lea');
  assert.equal(prof.client('host:advance', { code, token }).ok, true);
  assert.equal(games.get(code).phase, 'finished');
  assert.equal(max.latest('game:state').ranking.length, 2);
  assert.equal(io.connect('newkid').client('player:join', { code, name: 'Retardataire' }).ok, false);
  clearTimeout(games.get(code).timer);
  games.delete(code);
});
test('reconnexion avec jeton et accès professeur refusé', () => {
  const io = global.testIO;
  const prof = io.connect('teacher2');
  const create = prof.client('host:create', { quiz: testQuiz });
  const player = io.connect('student4');
  const join = player.client('player:join', { code: create.code, name: 'Neurone' });
  player.handlers.disconnect();
  assert.equal(prof.latest('game:state').players[0].connected, false);
  const back = io.connect('student5');
  const resumed = back.client('player:join', { code: create.code, token: join.token });
  assert.equal(resumed.ok, true);
  assert.equal(prof.latest('game:state').playerCount, 1, 'pas de doublon après reconnexion');
  assert.equal(back.latest('game:state').role, 'player');
  const impostor = io.connect('impostor');
  assert.equal(impostor.client('host:resume', { code: create.code, token: 'BAD' }).ok, false);
  assert.equal(impostor.client('host:advance', { code: create.code, token: 'BAD' }).ok, false);
  games.delete(create.code);
});

test('les cinq nouveaux formats fonctionnent et gardent les réponses cachées avant la correction', () => {
  const io = global.testIO;
  const quiz = { title: 'Tous les formats', questions: [
    { type:'truefalse', question:'Les poissons vivent dans l’eau.', correctBoolean:true, seconds:20 },
    { type:'fill', question:'La [[cellule]] contient de l’[[ADN|acide désoxyribonucléique]].', seconds:40 },
    { type:'wordwall', question:'Propose un organe.', seconds:30 },
    { type:'slider', question:'Combien de chromosomes ?', min:0, max:100, step:1, target:46, tolerance:1, unit:'chromosomes', seconds:30 },
    { type:'free', question:'Les organes respiratoires du poisson ?', acceptedAnswers:'branchies\nles branchies', seconds:30 },
    { type:'free', question:'Donne une question scientifique.', acceptedAnswers:'', seconds:30 }
  ] };
  const teacher = io.connect('formats-host');
  const start = teacher.client('host:create', { quiz });
  assert.equal(start.ok, true);
  const student = io.connect('formats-student');
  assert.equal(student.client('player:join', { code:start.code, name:'Epinoche' }).ok, true);
  const advance = () => teacher.client('host:advance', { code:start.code, token:start.token });
  const state = () => student.latest('game:state');
  assert.equal(advance().ok, true);
  assert.equal(state().question.correctBoolean, undefined);
  assert.equal(student.client('player:answer', { bool:'true' }).ok, false);
  assert.equal(student.client('player:answer', { bool:true }).ok, true);
  assert.equal(state().myAnswer.correct, undefined);
  assert.equal(advance().ok, true);
  assert.equal(state().question.correctBoolean, true);
  assert.equal(state().myAnswer.correct, true);

  assert.equal(advance().ok, true);
  assert.equal(state().question.blankCount, 2);
  assert.equal(state().question.question, 'La {{1}} contient de l’{{2}}.');
  assert.equal(state().question.solutions, undefined);
  assert.equal(student.client('player:answer', { values:['cellule'] }).ok, false);
  assert.equal(student.client('player:answer', { values:['CELLULE','autre'] }).ok, true);
  assert.equal(advance().ok, true);
  assert.equal(state().myAnswer.correct, false);
  assert.equal(state().myAnswer.correctBlanks, 1);
  assert.ok(state().myAnswer.points > 0, 'des points partiels sont attribués pour les textes à trous');
  assert.equal(state().question.solutions[1], 'ADN');

  assert.equal(advance().ok, true);
  assert.equal(state().question.type, 'wordwall');
  assert.equal(student.client('player:answer', { text:'Estomac' }).ok, true);
  assert.equal(teacher.latest('game:state').entries[0].value, 'Estomac', 'le mur est visible en direct chez le professeur');
  assert.equal(state().entries, undefined, 'les réponses des autres ne sont pas envoyées aux élèves avant la correction');
  assert.equal(advance().ok, true);
  assert.equal(state().myAnswer.correct, null);
  assert.equal(state().myAnswer.points, 0);

  assert.equal(advance().ok, true);
  assert.equal(state().question.target, undefined, 'cible du curseur non révélée');
  assert.equal(student.client('player:answer', { value:46.5 }).ok, false);
  assert.equal(student.client('player:answer', { value:47 }).ok, true);
  assert.equal(advance().ok, true);
  assert.equal(state().question.target, 46);
  assert.equal(state().myAnswer.correct, true, 'tolérance ±1 appliquée');

  assert.equal(advance().ok, true);
  assert.equal(state().question.acceptedAnswers, undefined);
  assert.equal(student.client('player:answer', { text:'LES BRANCHIES' }).ok, true);
  assert.equal(advance().ok, true);
  assert.equal(state().myAnswer.correct, true, 'casse ignorée');
  assert.equal(state().question.acceptedAnswers.length, 2);

  assert.equal(advance().ok, true);
  assert.equal(student.client('player:answer', { text:'Comment grandissent les cellules ?' }).ok, true);
  assert.equal(advance().ok, true);
  assert.equal(state().myAnswer.correct, null);
  assert.equal(state().question.graded, false);
  assert.equal(state().myAnswer.points, 0);
  assert.equal(advance().ok, true);
  assert.equal(state().phase, 'finished');
  clearTimeout(games.get(start.code).timer);
  games.delete(start.code);
});

test('validation des paramètres de nouveaux formats', () => {
  const make = q => validateQuiz({ title:'Validation', questions:[{ seconds:20, ...q }] });
  assert.throws(() => make({ type:'fill', question:'Pas de trou.' }), /trous/);
  assert.throws(() => make({ type:'fill', question:'Un [[ ]] vide.' }), /trous/);
  assert.throws(() => make({ type:'slider', question:'Un curseur', min:0, max:10, step:2, target:5, tolerance:0 }), /accessible/);
  assert.throws(() => make({ type:'slider', question:'Un curseur', min:20, max:10, step:1, target:10, tolerance:0 }), /invalides/);
  const free = make({type:'free', question:'Une réponse', acceptedAnswers:''}).questions[0];
  assert.equal(free.graded, false);
  const wall = make({type:'wordwall', question:'Un mot'}).questions[0];
  assert.equal(wall.graded, false);
  assert.equal(make({type:'truefalse', question:'Vrai ?', correctBoolean:false}).questions[0].correctBoolean, false);
});
