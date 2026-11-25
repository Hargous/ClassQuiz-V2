'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createUI() {
  const store = new Map();
  const app = { innerHTML: '', addEventListener() {}, querySelector() { return null; } };
  const toast = { textContent: '', classList: { add(){}, remove() {} } };
  const context = vm.createContext({
    document: { getElementById: id => id === 'app' ? app : toast, body: { style: {} } },
    window: { addEventListener() {}, isSecureContext: true },
    localStorage: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    sessionStorage: { getItem: k => store.get('session:' + k) || null, setItem: (k, v) => store.set('session:' + k, v), removeItem: k => store.delete('session:' + k) },
    location: { pathname: '/', origin: 'http://localhost:3000', search: '' },
    history: { pushState() {}, replaceState() {} },
    setInterval() {}, setTimeout() {}, clearTimeout() {}, scrollTo() {}, confirm() { return true; },
    io() { return { connected: true, on() {}, emit() {} }; },
    URL, URLSearchParams, structuredClone, Math, Date, Number, String
  });
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf-8');
  vm.runInContext(source, context);
  return { context, app, eval(code) { return vm.runInContext(code, context); } };
}
test('interface d’accueil, bibliothèque et éditeur des quiz', () => {
  const ui = createUI();
  assert.match(ui.app.innerHTML, /Apprendre, c’est/);
  ui.eval("view='library';render();");
  assert.match(ui.app.innerHTML, /Les enzymes, catalyseurs biologiques/);
  assert.match(ui.app.innerHTML, /Les besoins vitaux des animaux/);
  ui.eval('newDraft();');
  assert.match(ui.app.innerHTML, /Énoncé/);
  assert.match(ui.app.innerHTML, /Bonne réponse/);
  const count = ui.eval('draft.questions.length');
  assert.equal(count, 1);
  ui.eval('draft.questions.push(blankQuestion());render();');
  assert.match(ui.app.innerHTML, /Question 2/);
});
test('interface élève : connexion, question, correction, classement', () => {
  const ui = createUI();
  ui.eval("view='join';render();");
  assert.match(ui.app.innerHTML, /Code de la partie/);
  assert.match(ui.app.innerHTML, /Ton pseudonyme/);
  ui.eval(`state = {
    role:'player',code:'123456',title:'Quiz de SVT',phase:'question',index:0,total:1,deadline:Date.now()+10000,
    question:{question:'Quel est le gaz ?',choices:['A','B','C','D'],seconds:20},myAnswer:null,playerCount:2
  };view='player';render();`);
  assert.match(ui.app.innerHTML, /Quel est le gaz/);
  assert.match(ui.app.innerHTML, /data-action="answer"/);
  ui.eval(`state.phase='review';state.question.correctIndex=2;state.question.explanation='Explication scientifique.';state.myAnswer={index:2,correct:true,points:900};render();`);
  assert.match(ui.app.innerHTML, /Bonne réponse !/);
  assert.match(ui.app.innerHTML, /900 points/);
  ui.eval(`state.phase='finished';state.myScore=900;state.ranking=[{name:'Neurone',rank:1,score:900}];render();`);
  assert.match(ui.app.innerHTML, /Classement final/);
  assert.match(ui.app.innerHTML, /900 points/);
});
test('interface professeur : code et QR, question et résultats', () => {
  const ui = createUI();
  ui.eval(`state={role:'host',code:'123456',title:'Quiz SVT',phase:'lobby',index:-1,total:1,playerCount:1,
    players:[{name:'Élève1',connected:true,answered:false}],ranking:[]};view='host';render();`);
  assert.match(ui.app.innerHTML, /123456/);
  assert.match(ui.app.innerHTML, /api\/qr/);
  assert.match(ui.app.innerHTML, /Démarrer la partie/);
  ui.eval(`state.phase='question';state.index=0;state.deadline=Date.now()+10000;state.answeredCount=0;
    state.question={question:'Quel gaz ?',choices:['O2','CO2','N2','H2'],seconds:20};render();`);
  assert.match(ui.app.innerHTML, /Afficher la correction/);
  ui.eval(`state.phase='review';state.question.correctIndex=0;state.question.explanation='O2';
    state.counts=[1,0,0,0];state.ranking=[{name:'Élève1',rank:1,score:950}];render();`);
  assert.match(ui.app.innerHTML, /Classement provisoire/);
  assert.match(ui.app.innerHTML, /Afficher le classement final/);
});

test('édition des nouveaux types et affichage mobile de chaque format', () => {
  const ui = createUI();
  ui.eval('newDraft();');
  assert.match(ui.app.innerHTML, /Type de question/);
  assert.match(ui.app.innerHTML, /Texte à trous/);
  assert.match(ui.app.innerHTML, /Mur de mots/);
  ui.eval("draft.questions=[blankQuestion('truefalse'),blankQuestion('fill'),blankQuestion('wordwall'),blankQuestion('slider'),blankQuestion('free')];render();");
  assert.match(ui.app.innerHTML, /Bonne réponse/);
  assert.match(ui.app.innerHTML, /\[\[dioxygène\]\]/);
  assert.match(ui.app.innerHTML, /Mur de mots non noté/);
  assert.match(ui.app.innerHTML, /Marge acceptée/);
  assert.match(ui.app.innerHTML, /Réponses acceptées/);
  for (const [q, pattern] of [
    ["{type:'truefalse',question:'Vrai ou faux ?',seconds:20}", /data-action="answer-bool"/],
    ["{type:'fill',question:'La {{1}} est vivante.',blankCount:1,seconds:30}", /fill-answer-form/],
    ["{type:'wordwall',question:'Donne un mot',seconds:30}", /wordwall-answer-form/],
    ["{type:'slider',question:'Combien ?',min:0,max:100,step:1,unit:'cm',seconds:30}", /slider-answer-form/],
    ["{type:'free',question:'Explique',seconds:40}", /free-answer-form/]
  ]) {
    ui.eval(`state={role:'player',code:'123456',title:'SVT',phase:'question',index:0,total:1,deadline:Date.now()+10000,question:${q},myAnswer:null,playerCount:1};view='player';render();`);
    assert.match(ui.app.innerHTML, pattern);
  }
  ui.eval("state.phase='review';state.question={type:'wordwall',question:'Un mot',seconds:30,graded:false};state.myAnswer={text:'cœur',correct:null,points:0};render();");
  assert.match(ui.app.innerHTML, /Merci pour ta contribution/);
  assert.match(ui.app.innerHTML, /Sans points/);
});
