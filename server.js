 'use strict';
const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { Server } = require('socket.io');
const store = require('./storage');

const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS = 45;
const MAX_QUESTIONS = 35;
const MAX_GAMES = 300;
const GAMES_EXPIRY = 6 * 60 * 60 * 1000;
const games = new Map();
const teacherSessions = new Map();
const loginAttempts = new Map();
const requests = new Map();
const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 200000, transports: ['polling','websocket'] });
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({limit:'240kb'}));
app.use((req,res,next) => { res.set('X-Content-Type-Options','nosniff'); res.set('Referrer-Policy','no-referrer'); res.set('Cache-Control','no-store'); next(); });
const publicDir = path.join(__dirname,'public');
app.use(express.static(publicDir,{maxAge:0}));
for (const route of ['/prof','/jouer']) app.get(route,(_req,res)=>res.sendFile(path.join(publicDir,'index.html')));
app.get('/health', (_req,res) => res.json({ok:true, database: store.isPostgres() ? 'postgres' : 'local'}));
app.get('/api/qr', async (req,res)=>{
  try { const target=String(req.query.url||''); const url=new URL(target);
    if (!['http:','https:'].includes(url.protocol)||target.length>300) return res.status(400).send('URL invalide');
    const svg=await QRCode.toString(target,{type:'svg',margin:2,width:230,errorCorrectionLevel:'M',color:{dark:'#17234a',light:'#ffffffff'}});
    res.set('Content-Type','image/svg+xml; charset=utf-8');res.send(svg);
  } catch { res.status(400).send('URL invalide'); }
});
function cookieToken(header) {
  const part=String(header||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('cq_teacher='));
  return part ? part.slice('cq_teacher='.length) : '';
}
function teacherOk(headers) {
  const token=cookieToken(headers.cookie), expiry=teacherSessions.get(token);
  if (!expiry) return false;
  if (expiry<Date.now()) {teacherSessions.delete(token);return false;}
  return true;
}
function teacherOnly(req,res,next) { if (!teacherOk(req.headers)) return res.status(401).json({error:'Accès professeur requis.'});next(); }
function sameOrigin(req,res,next) {
  const origin=req.get('Origin');
  if (origin && origin!==`${req.protocol}://${req.get('host')}`) return res.status(403).json({error:'Origine non autorisée.'});
  next();
}
function api(fn) { return (req,res)=>Promise.resolve().then(()=>fn(req,res)).catch(err=>{console.error('API:',err.message);if (!res.headersSent)res.status(err.status||400).json({error:err.publicMessage||err.message||'Erreur serveur.'});}); }
function verifyPin(candidate) {
  if (!process.env.TEACHER_CODE || !/^\d{6,12}$/.test(process.env.TEACHER_CODE)) return false;
  const expected=crypto.createHash('sha256').update(process.env.TEACHER_CODE).digest();
  const provided=crypto.createHash('sha256').update(String(candidate||'')).digest();
  return crypto.timingSafeEqual(expected,provided);
}
app.get('/api/auth/me',(req,res)=>res.json({authenticated:teacherOk(req.headers), configured:!!process.env.TEACHER_CODE,database:store.isPostgres()?'postgres':'local'}));
app.post('/api/auth/login',sameOrigin,(req,res)=>{
  const ip=req.ip||req.socket.remoteAddress||'unknown', now=Date.now();
  let data=loginAttempts.get(ip);if (!data||now-data.since>15*60*1000) data={since:now,tries:0};
  if (data.tries>=5) return res.status(429).json({error:'Trop de tentatives. Réessaie dans 15 minutes.'});
  if (!verifyPin(req.body?.code)) {data.tries++;loginAttempts.set(ip,data);return res.status(401).json({error:'Code incorrect.'});}
  loginAttempts.delete(ip);
  const token=crypto.randomBytes(32).toString('hex');teacherSessions.set(token,now+8*60*60*1000);
  res.cookie('cq_teacher',token,{httpOnly:true,secure:!!process.env.RENDER||process.env.NODE_ENV==='production',sameSite:'strict',maxAge:8*60*60*1000,path:'/'});
  res.json({ok:true});
});
app.post('/api/auth/logout',sameOrigin,(req,res)=>{teacherSessions.delete(cookieToken(req.headers.cookie));res.clearCookie('cq_teacher',{path:'/',sameSite:'strict'});res.json({ok:true});});
app.get('/api/quizzes',teacherOnly,api(async(_req,res)=>res.json(await store.listQuizzes())));
app.put('/api/quizzes/:id',sameOrigin,teacherOnly,api(async(req,res)=>{
  const validated=validateQuiz(req.body);
  const id=String(req.params.id||'');
  if (!/^[a-zA-Z0-9_-]{3,100}$/.test(id)) return res.status(400).json({error:'Identifiant de quiz invalide.'});
  const quiz={...validated,id,subject:cleanText(req.body.subject,80)};
  await store.saveQuiz(quiz);res.json({ok:true,quiz});
}));
app.delete('/api/quizzes/:id',sameOrigin,teacherOnly,api(async(req,res)=>{await store.deleteQuiz(req.params.id);res.json({ok:true});}));
app.get('/api/classes',teacherOnly,api(async(_req,res)=>res.json(await store.listClasses())));
app.put('/api/classes',sameOrigin,teacherOnly,api(async(req,res)=>{const id=await store.saveClass(req.body);res.json({ok:true,id});}));
app.delete('/api/classes/:id',sameOrigin,teacherOnly,api(async(req,res)=>{await store.archiveClass(req.params.id);res.json({ok:true});}));
app.get('/api/history',teacherOnly,api(async(req,res)=>res.json(await store.listHistory(String(req.query.classId||'').slice(0,90)))));
app.get('/api/history/:id',teacherOnly,api(async(req,res)=>{const result=await store.report(req.params.id);if(!result)return res.status(404).json({error:'Partie introuvable.'});res.json(result);}));

function makeCode() {
  let code;
  do { code = String(crypto.randomInt(100000, 1000000)); } while (games.has(code));
  return code;
}
function cleanText(v, max = 140) {
  return String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}
const QUESTION_TYPES = new Set(['choice', 'truefalse', 'fill', 'wordwall', 'slider', 'free']);
function normalizeAnswer(value) {
  return cleanText(value, 300).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr').replace(/[’']/g, ' ').replace(/[^\p{L}\p{N} -]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}
function fillBlanks(question) {
  return [...question.matchAll(/\[\[([^\[\]\r\n]{1,90})\]\]/g)].map(m =>
    m[1].split('|').map(v => cleanText(v, 80)).filter(Boolean)
  );
}
function publicQuestion(q, revealed) {
  const publicQ = { type: q.type, question: q.type === 'fill'
    ? q.question.replace(/\[\[([^\[\]\r\n]{1,90})\]\]/g, (() => { let n = 0; return () => `{{${++n}}}`; })())
    : q.question, imageUrl: q.imageUrl, seconds: q.seconds };
  if (q.type === 'choice') Object.assign(publicQ, { choices: q.choices });
  if (q.type === 'fill') publicQ.blankCount = q.blanks.length;
  if (q.type === 'slider') Object.assign(publicQ, { min: q.min, max: q.max, step: q.step, unit: q.unit });
  if (revealed) {
    Object.assign(publicQ, { explanation: q.explanation, graded: q.graded });
    if (q.type === 'choice') publicQ.correctIndex = q.correctIndex;
    if (q.type === 'truefalse') publicQ.correctBoolean = q.correctBoolean;
    if (q.type === 'fill') publicQ.solutions = q.blanks.map(b => b[0]);
    if (q.type === 'slider') Object.assign(publicQ, { target: q.target, tolerance: q.tolerance });
    if (q.type === 'free') publicQ.acceptedAnswers = q.acceptedAnswers;
  }
  return publicQ;
}
function validateQuiz(raw) {
  if (!raw || !Array.isArray(raw.questions) || !raw.questions.length || raw.questions.length > MAX_QUESTIONS) {
    throw new Error('Le quiz doit comporter entre 1 et 35 questions.');
  }
  const title = cleanText(raw.title, 85);
  if (!title) throw new Error('Donne un titre au quiz.');
  return { title, questions: raw.questions.map((q, i) => {
    const type = q?.type || 'choice'; // compatibilité des quiz de la version 1
    if (!QUESTION_TYPES.has(type)) throw new Error(`Question ${i + 1} : format inconnu.`);
    const question = cleanText(q.question, 600);
    if (!question) throw new Error(`Question ${i + 1} : complète l’énoncé.`);
    const seconds = Math.max(10, Math.min(180, Number(q.seconds) || 20));
    let imageUrl = cleanText(q.imageUrl, 500);
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) imageUrl = '';
    const explanation = cleanText(q.explanation, 450);
    const base = { type, question, seconds, imageUrl, explanation, graded: true };
    if (type === 'choice') {
      if (!Array.isArray(q.choices) || q.choices.length !== 4 || q.choices.some(c => !cleanText(c, 180)))
        throw new Error(`Question ${i + 1} : 4 propositions sont nécessaires.`);
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3)
        throw new Error(`Question ${i + 1} : sélectionne la bonne réponse.`);
      Object.assign(base, { choices: q.choices.map(c => cleanText(c, 180)), correctIndex: q.correctIndex });
    } else if (type === 'truefalse') {
      if (typeof q.correctBoolean !== 'boolean') throw new Error(`Question ${i + 1} : choisis Vrai ou Faux.`);
      base.correctBoolean = q.correctBoolean;
    } else if (type === 'fill') {
      const blanks = fillBlanks(question);
      if (!blanks.length || blanks.length > 6 || blanks.some(b => !b.length))
        throw new Error(`Question ${i + 1} : ajoute 1 à 6 trous au format [[réponse]] ou [[réponse|variante]].`);
      base.blanks = blanks;
    } else if (type === 'wordwall') {
      base.graded = false;
    } else if (type === 'slider') {
      const min = Number(q.min), max = Number(q.max), step = Number(q.step), target = Number(q.target), tolerance = Number(q.tolerance ?? 0);
      if (![min, max, step, target, tolerance].every(Number.isFinite) || max <= min || min < -1000000 || max > 1000000 || step <= 0 || step > max - min || tolerance < 0 || (max - min) / step > 10000)
        throw new Error(`Question ${i + 1} : paramètres du curseur invalides.`);
      if (target < min || target > max || Math.abs((target - min) / step - Math.round((target - min) / step)) > 1e-6)
        throw new Error(`Question ${i + 1} : la valeur attendue doit être accessible avec le pas choisi.`);
      Object.assign(base, { min, max, step, target, tolerance, unit: cleanText(q.unit, 20) });
    } else if (type === 'free') {
      const choices = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : String(q.acceptedAnswers || '').split(/\r?\n/);
      base.acceptedAnswers = choices.map(v => cleanText(v, 200)).filter(Boolean).slice(0, 12);
      base.graded = base.acceptedAnswers.length > 0;
    }
    return base;
  }) };
}
function validateSubmission(q, payload) {
  if (q.type === 'choice') {
    if (!Number.isInteger(payload.index) || payload.index < 0 || payload.index > 3) throw new Error('Réponse invalide.');
    return { index: payload.index, fraction: Number(payload.index === q.correctIndex) };
  }
  if (q.type === 'truefalse') {
    if (typeof payload.bool !== 'boolean') throw new Error('Choisis Vrai ou Faux.');
    return { bool: payload.bool, fraction: Number(payload.bool === q.correctBoolean) };
  }
  if (q.type === 'slider') {
    if (typeof payload.value !== 'number' || !Number.isFinite(payload.value) || payload.value < q.min - 1e-8 || payload.value > q.max + 1e-8 || Math.abs((payload.value - q.min) / q.step - Math.round((payload.value - q.min) / q.step)) > 1e-6)
      throw new Error('Choisis une valeur autorisée sur le curseur.');
    return { value: payload.value, fraction: Number(Math.abs(payload.value - q.target) <= q.tolerance + 1e-8) };
  }
  if (q.type === 'fill') {
    if (!Array.isArray(payload.values) || payload.values.length !== q.blanks.length || payload.values.some(v => typeof v !== 'string' || !v.trim() || v.length > 80))
      throw new Error('Complète tous les trous.');
    const values = payload.values.map(v => cleanText(v, 80));
    const successes = values.filter((v, i) => q.blanks[i].some(ans => normalizeAnswer(ans) === normalizeAnswer(v))).length;
    return { values, fraction: successes / q.blanks.length, correctBlanks: successes };
  }
  if (q.type === 'wordwall' || q.type === 'free') {
    if (typeof payload.text !== 'string' || !payload.text.trim() || payload.text.length > (q.type === 'wordwall' ? 65 : 280))
      throw new Error(q.type === 'wordwall' ? 'Écris un mot ou une expression courte.' : 'Écris ta réponse avant de valider.');
    const answer = cleanText(payload.text, q.type === 'wordwall' ? 65 : 280);
    return { text: answer, fraction: q.type === 'free' && q.graded ? Number(q.acceptedAnswers.some(v => normalizeAnswer(v) === normalizeAnswer(answer))) : null };
  }
  throw new Error('Format non reconnu.');
}

function summaryFor(game, q, revealed) {
  if (!revealed && q.type !== 'wordwall') return undefined;
  const submissions = [...game.answers.values()];
  if (q.type === 'choice') return { counts: [0, 1, 2, 3].map(i => submissions.filter(a => a.index === i).length) };
  if (q.type === 'truefalse') return { counts: [false, true].map(b => submissions.filter(a => a.bool === b).length) };
  const grouped = new Map();
  for (const a of submissions) {
    const displayed = q.type === 'fill' ? a.values.join(' / ') : q.type === 'slider' ? String(a.value) : a.text;
    const key = normalizeAnswer(displayed);
    const entry = grouped.get(key);
    if (entry) entry.count++;
    else grouped.set(key, { value: displayed, count: 1 });
  }
  return { entries: [...grouped.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fr')).slice(0, MAX_PLAYERS) };
}
function ranking(game) {
  return [...game.players.values()].sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt)
    .map((p, i) => ({ rank: i + 1, name: p.name, score: p.score, connected: p.connected, token: p.token }));
}
function stateFor(game, role, player) {
  const q = game.quiz.questions[game.currentIndex];
  const revealed = game.phase === 'review' || game.phase === 'finished';
  const answer = player && game.answers.get(player.token);
  const stats = q ? summaryFor(game, q, revealed) : undefined;
  return {
    code: game.code, role, title: game.quiz.title, className: game.className, phase: game.phase,
    index: game.currentIndex, total: game.quiz.questions.length,
    deadline: game.phase === 'question' ? game.deadline : 0,
    question: q ? publicQuestion(q, revealed) : null,
    players: role === 'host' ? [...game.players.values()].map(p => ({ name: p.name, connected: p.connected, answered: game.answers.has(p.token), score: revealed || game.phase === 'lobby' ? p.score : undefined })) : undefined,
    playerCount: game.players.size, answeredCount: game.answers.size,
    counts: stats?.counts, entries: role === 'host' || revealed ? stats?.entries : undefined,
    ranking: revealed || game.phase === 'lobby' ? ranking(game).map(({ token, name, ...safe }) => ({ ...safe, name: role === 'host' ? name : name.split(' ')[0] + ' ' + (name.split(' ').at(-1)?.[0] || '') + '.' })) : undefined,
    myAnswer: player ? (answer ? { ...answer, ...(revealed ? {} : { correct: undefined, fraction: undefined, correctBlanks: undefined, points: undefined }) } : null) : undefined,
    myScore: player && (revealed || game.phase === 'lobby') ? player.score : undefined,
    hostConnected: !!game.hostSocketId
  };
}
function broadcast(game) {
  if (game.hostSocketId) io.to(game.hostSocketId).emit('game:state', stateFor(game, 'host', null));
  for (const player of game.players.values()) {
    if (player.socketId) io.to(player.socketId).emit('game:state', stateFor(game, 'player', player));
  }
}
function reveal(game) {
  if (game.phase !== 'question') return;
  clearTimeout(game.timer);
  game.timer = null;
  game.phase = 'review';
  game.deadline = 0;
  broadcast(game);
}
function nextQuestion(game) {
  clearTimeout(game.timer);
  if (game.currentIndex + 1 >= game.quiz.questions.length) {
    game.phase = 'finished'; game.deadline = 0; store.finishSession(game.sessionId).catch(err => console.error('Fin de session non sauvée:', err.message)); broadcast(game); return;
  }
  game.currentIndex += 1;
  game.answers = new Map();
  game.phase = 'question';
  const q = game.quiz.questions[game.currentIndex];
  game.deadline = Date.now() + q.seconds * 1000;
  game.timer = setTimeout(() => reveal(game), q.seconds * 1000 + 30);
  broadcast(game);
}

function callback(ack,payload){if(typeof ack==='function')ack(payload);}
function fail(ack,msg){callback(ack,{ok:false,error:msg});}
function rateLimit(socket,label,limit=25) {
  const ip=socket.handshake?.address||socket.id, key=`${label}:${ip}`, now=Date.now();
  const count=requests.get(key)||{start:now,amount:0};
  if(now-count.start>60_000){count.start=now;count.amount=0;}
  count.amount++;requests.set(key,count);return count.amount<=limit;
}
function unlink(socket) {
  const game=games.get(socket.data.code);if(!game)return;
  if(socket.data.role==='host'&&game.hostSocketId===socket.id)game.hostSocketId=null;
  if(socket.data.role==='player'){
    const p=game.players.get(socket.data.token);
    if(p&&p.socketId===socket.id){p.connected=false;p.socketId=null;}
  }
  socket.leave(game.code);socket.data.role=null;socket.data.code=null;socket.data.token=null;broadcast(game);
}
function attach(socket,game,role,token){
  unlink(socket);socket.data.code=game.code;socket.data.role=role;socket.data.token=token;socket.join(game.code);
  if(role==='host')game.hostSocketId=socket.id;
  else{const p=game.players.get(token);if(p){p.socketId=socket.id;p.connected=true;}}
  broadcast(game);
}
function canHost(socket){return teacherOk(socket.handshake?.headers||{});}
function asyncSocket(ack,action){Promise.resolve().then(action).catch(err=>{console.error('Session:',err.message);fail(ack,'Action impossible : '+(err.publicMessage||err.message));});}
io.on('connection',socket=>{
  socket.on('host:create',(payload={},ack)=>asyncSocket(ack,async()=>{
    if(!canHost(socket))return fail(ack,'Déverrouille d’abord l’espace professeur.');
    if(games.size>=MAX_GAMES)return fail(ack,'Trop de parties actives.');
    const classes=await store.listClasses(),classData=classes.find(c=>c.id===payload.classId);
    if(!classData)return fail(ack,'Sélectionne une classe.');
    if(!classData.students.length)return fail(ack,'La classe choisie ne contient aucun élève.');
    const quiz=(await store.listQuizzes()).find(q=>q.id===payload.quizId);
    if(!quiz)return fail(ack,'Quiz introuvable dans la bibliothèque.');
    const validatedQuiz=validateQuiz(quiz);
    const sessionId=await store.createSession({classId:classData.id,quizId:quiz.id,quizTitle:quiz.title,questions:validatedQuiz.questions});
    const game={code:makeCode(),sessionId,hostToken:crypto.randomBytes(24).toString('hex'),hostSocketId:null,
      quiz:validatedQuiz,classId:classData.id,className:classData.name,
      roster:classData.students,phase:'lobby',currentIndex:-1,deadline:0,timer:null,
      players:new Map(),answers:new Map(),pending:new Set(),createdAt:Date.now()};
    games.set(game.code,game);attach(socket,game,'host',game.hostToken);
    callback(ack,{ok:true,code:game.code,token:game.hostToken});
  }));
  socket.on('host:resume',({code,token}={},ack)=>{
    if(!canHost(socket))return fail(ack,'Accès professeur verrouillé.');
    const game=games.get(String(code||''));
    if(!game||game.hostToken!==token)return fail(ack,'Partie ou accès invalides.');
    attach(socket,game,'host',token);callback(ack,{ok:true,code:game.code});
  });
  socket.on('host:advance',({code,token}={},ack)=>{
    if(!canHost(socket))return fail(ack,'Accès professeur verrouillé.');
    const game=games.get(String(code||''));
    if(!game||game.hostToken!==token||game.hostSocketId!==socket.id)return fail(ack,'Action non autorisée.');
    if(game.phase==='lobby'&&game.players.size<1)return fail(ack,'Un élève doit rejoindre la partie.');
    if(game.phase==='question')reveal(game);
    else if(game.phase==='lobby'||game.phase==='review')nextQuestion(game);
    else return fail(ack,'La partie est terminée.');
    callback(ack,{ok:true});
  });
  socket.on('player:list',({code}={},ack)=>{
    if(!rateLimit(socket,'roster',15))return fail(ack,'Trop de tentatives.');
    const game=games.get(String(code||''));
    if(!game||game.phase!=='lobby')return fail(ack,'Partie introuvable ou déjà commencée.');
    const choices=game.roster.map(s=>({id:s.id,name:`${s.firstName} ${s.lastName}`,joined:[...game.players.values()].some(p=>p.studentId===s.id)}));
    callback(ack,{ok:true,code:game.code,className:game.className,students:choices});
  });
  socket.on('player:join',({code,studentId,token}={},ack)=>asyncSocket(ack,async()=>{
    if(!rateLimit(socket,'join',30))return fail(ack,'Trop de tentatives.');
    const game=games.get(String(code||''));if(!game)return fail(ack,'Code de partie introuvable.');
    if(token&&game.players.has(token)) {
      const p=game.players.get(token);attach(socket,game,'player',p.token);
      return callback(ack,{ok:true,token:p.token,code:game.code,name:p.name});
    }
    if(game.phase!=='lobby')return fail(ack,'La partie a déjà commencé.');
    const student=game.roster.find(s=>s.id===studentId);
    if(!student)return fail(ack,'Sélectionne ton nom dans la liste.');
    if([...game.players.values()].some(p=>p.studentId===studentId))return fail(ack,'Cet élève est déjà connecté.');
    if(game.players.size>=MAX_PLAYERS)return fail(ack,'La partie est complète.');
    const newToken=crypto.randomBytes(24).toString('hex'),name=`${student.firstName} ${student.lastName}`;
    await store.joinSession(game.sessionId,student.id);
    game.players.set(newToken,{token:newToken,studentId:student.id,name,score:0,connected:false,socketId:null,joinedAt:Date.now()});
    attach(socket,game,'player',newToken);
    callback(ack,{ok:true,token:newToken,code:game.code,name});
  }));
  socket.on('player:answer',(payload={},ack)=>asyncSocket(ack,async()=>{
    const game=games.get(socket.data.code),player=game?.players.get(socket.data.token);
    if(!game||!player||socket.data.role!=='player'||player.socketId!==socket.id)return fail(ack,'Reconnecte-toi.');
    if(game.phase!=='question'||Date.now()>game.deadline)return fail(ack,'Le temps est écoulé.');
    if(game.answers.has(player.token)||game.pending.has(player.token))return fail(ack,'Tu as déjà répondu.');
    const q=game.quiz.questions[game.currentIndex];let submission;
    try{submission=validateSubmission(q,payload&&typeof payload==='object'?payload:{});}catch(err){return fail(ack,err.message);}
    const remaining=Math.max(0,game.deadline-Date.now()),basePoints=Math.round(600+400*remaining/(q.seconds*1000));
    const points=submission.fraction==null?0:Math.round(basePoints*submission.fraction);
    const correct=submission.fraction==null?null:submission.fraction===1;
    game.pending.add(player.token);
    try { await store.recordAnswer({sessionId:game.sessionId,studentId:player.studentId,index:game.currentIndex,answer:submission,points,fraction:submission.fraction}); }
    finally {game.pending.delete(player.token);}
    game.answers.set(player.token,{...submission,correct,points});player.score+=points;
    if(game.hostSocketId)io.to(game.hostSocketId).emit('game:state',stateFor(game,'host',null));
    io.to(player.socketId).emit('game:state',stateFor(game,'player',player));
    callback(ack,{ok:true});
  }));
  socket.on('disconnect',()=>unlink(socket));
});
const cleaner=setInterval(()=>{
  const now=Date.now();
  for(const [code,game] of games)if(now-game.createdAt>GAMES_EXPIRY){
    clearTimeout(game.timer);
    if(game.hostSocketId)io.to(game.hostSocketId).emit('game:expired');
    for(const p of game.players.values())if(p.socketId)io.to(p.socketId).emit('game:expired');
    games.delete(code);
  }
  for(const [token,exp] of teacherSessions)if(exp<now)teacherSessions.delete(token);
  for(const [key,val] of requests)if(now-val.start>60000)requests.delete(key);
  for(const [key,val] of loginAttempts)if(now-val.since>900000)loginAttempts.delete(key);
},600000);cleaner.unref?.();
if(require.main===module){
  (async()=>{
    if(!/^\d{6,12}$/.test(process.env.TEACHER_CODE||''))throw new Error('Définis TEACHER_CODE dans les variables d’environnement Render (6 à 12 chiffres), jamais dans GitHub.');
    await store.init();server.listen(PORT,'0.0.0.0',()=>console.log(`ClasseQuiz V3 prêt sur le port ${PORT} (${store.isPostgres()?'PostgreSQL':'JSON local'})`));
  })().catch(err=>{console.error('Démarrage impossible:',err.message);process.exitCode=1;});
}
module.exports={app,server,io,games,validateQuiz,verifyPin,teacherOk};
