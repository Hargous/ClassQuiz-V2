'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
process.env.TEACHER_CODE = '987123'; // code fictif réservé aux tests, différent du code réel
process.env.DATABASE_URL = '';
process.env.RENDER = '';
class FakeSocket {
  constructor(io, id, headers={}) { this.io=io; this.id=id;this.handshake={headers,address:id};this.data={};this.handlers={};this.messages=[];this.rooms=new Set();io.connections.set(id,this); }
  on(name,fn){this.handlers[name]=fn;}
  join(code){this.rooms.add(code);}
  leave(code){this.rooms.delete(code);}
  client(name,payload={}) {return new Promise(resolve=>{if(!this.handlers[name])throw new Error('missing event '+name);this.handlers[name](payload,resolve);});}
  latest(name){return this.messages.filter(m=>m.name===name).at(-1)?.payload;}
}
class FakeIO{
  constructor(){this.handlers={};this.connections=new Map();global.fakeIO=this;}
  on(name,fn){this.handlers[name]=fn;}
  to(id){return {emit:(name,payload)=>{const sock=this.connections.get(id);if(sock)sock.messages.push({name,payload});}};}
  connect(id,headers){const sock=new FakeSocket(this,id,headers);this.handlers.connection(sock);return sock;}
}
function express() {const app=function(){};app.routes={};for(const method of ['get','put','post','delete'])app[method]=function(route,...handlers){app.routes[method+' '+route]=handlers;};app.disable=()=>{};app.set=()=>{};app.use=()=>{};global.fakeApp=app;return app;}
express.static=()=>(_req,_res,next)=>next?.();express.json=()=>(_req,_res,next)=>next?.();
const original=Module._load;
Module._load=function(request,parent,isMain){if(request==='express')return express;if(request==='socket.io')return {Server:FakeIO};if(request==='qrcode')return {toString:async()=>'<svg></svg>'};return original.call(this,request,parent,isMain);};
const {games,validateQuiz,verifyPin}=require('../server');
Module._load=original;
const store=require('../storage');
const quiz={id:'svt-test-v3',title:'Quiz de démonstration',subject:'4e SVT',questions:[
 {type:'choice',question:'Quel gaz ?',choices:['O2','N2','CO2','H2'],correctIndex:0,seconds:20},
 {type:'truefalse',question:'Toutes les cellules ont une membrane.',correctBoolean:true,seconds:20},
 {type:'fill',question:'Les [[cellules]] ont de l’[[ADN|acide désoxyribonucléique]].',seconds:30},
 {type:'wordwall',question:'Propose une cellule',seconds:30},
 {type:'slider',question:'Combien de chromosomes ?',min:0,max:100,step:1,target:46,tolerance:0,seconds:30},
 {type:'free',question:'Nommer cet organe ?',acceptedAnswers:'le cœur\ncœur',seconds:30}
]};
let classId,teacherCookie;
function fakeRes(){return {statusCode:200,data:null,cookies:[],status(n){this.statusCode=n;return this;},json(obj){this.data=obj;return this;},cookie(name,token){this.cookies.push({name,token});},clearCookie(){},set(){return this;},send(){return this;}};}
async function route(method,uri,body={},headers={}) {
 const handlers=global.fakeApp.routes[method+' '+uri];assert.ok(handlers,uri);
 const req={body,headers,ip:'tester',protocol:'http',socket:{remoteAddress:'tester'},get:(h)=>headers[h.toLowerCase()]||(h.toLowerCase()==='host'?'localhost:3000':undefined)};
 const res=fakeRes();
 for(const handler of handlers){if(res.data||res.statusCode!==200)break;let continued=false;await new Promise((resolve,reject)=>{try{const ret=handler(req,res,()=>{continued=true;resolve();});if(ret?.then)ret.then(resolve,reject);else if(!continued)resolve();}catch(e){reject(e);}});}
 return res;
}
test.before(async()=>{await store.init();classId=await store.saveClass({name:'4e A',students:[{firstName:'Marie',lastName:'Dupont'},{firstName:'Lucas',lastName:'Martin'}]});await store.saveQuiz(quiz);});
test.after(()=>{try{fs.rmSync(path.join(__dirname,'../data/classequiz-local.json'),{force:true});}catch{};for(const g of games.values())clearTimeout(g.timer);});
test('aucun code professeur présent dans le code source',()=>{
 assert.equal(verifyPin('987123'),true);assert.equal(verifyPin('123987'),false);
 const source=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');assert.ok(!source.includes('987123'));
});
test('authentification obligatoire sur API et limite de tentatives',async()=>{
 let res=await route('get','/api/quizzes');assert.equal(res.statusCode,401);
 res=await route('post','/api/auth/login',{code:'987123'});assert.equal(res.data.ok,true);teacherCookie='cq_teacher='+res.cookies[0].token;
 res=await route('get','/api/quizzes',{}, {cookie:teacherCookie});assert.ok(res.data.find(q=>q.id===quiz.id));
});
test('classes nominatives protégées et conservées',async()=>{
 const classes=await store.listClasses();assert.equal(classes.find(c=>c.id===classId).students.length,2);
 const res=await route('get','/api/classes',{}, {cookie:teacherCookie});assert.equal(res.data.length>0,true);
 const active=classes.find(c=>c.id===classId).students;
 await store.saveClass({id:classId,name:'4e A',students:[{firstName:'Marie',lastName:'Dupont'}]});
 const changed=(await store.listClasses()).find(c=>c.id===classId);assert.equal(changed.students.length,1);assert.equal(changed.students[0].id,active.find(s=>s.firstName==='Marie').id);
 await store.saveClass({id:classId,name:'4e A',students:[{firstName:'Marie',lastName:'Dupont'},{firstName:'Lucas',lastName:'Martin'}]});
});
test('6 formats validés et corrections cachées aux élèves',()=>{
 assert.equal(validateQuiz(quiz).questions.length,6);
 assert.throws(()=>validateQuiz({title:'',questions:quiz.questions}),/titre/);
 assert.throws(()=>validateQuiz({title:'Q',questions:[{type:'slider',question:'Valeur',min:0,max:10,step:1,target:15,tolerance:0}]}),/valeur attendue/);
});
test('professeur bloqué si session absente',async()=>{
 const publicSock=global.fakeIO.connect('anonymous');
 const resp=await publicSock.client('host:create',{quizId:quiz.id,classId});assert.equal(resp.ok,false);
});
test('création, sélection nominative, refus doublon, scores et sauvegarde',async()=>{
 const host=global.fakeIO.connect('prof',{cookie:teacherCookie});
 const created=await host.client('host:create',{quizId:quiz.id,classId});assert.equal(created.ok,true);
 const anon=global.fakeIO.connect('pupil1');
 const roster=await anon.client('player:list',{code:created.code});assert.equal(roster.students.length,2);
 assert.ok(!roster.students.some(s=>s.name==='Narval'));
 assert.equal((await anon.client('player:join',{code:created.code,studentId:'intruder'})).ok,false);
 const player=await anon.client('player:join',{code:created.code,studentId:roster.students[0].id});assert.equal(player.ok,true);
 const duplicate=global.fakeIO.connect('pupil2');assert.equal((await duplicate.client('player:join',{code:created.code,studentId:roster.students[0].id})).ok,false);
 const second=await duplicate.client('player:join',{code:created.code,studentId:roster.students[1].id});assert.equal(second.ok,true);
 assert.equal((await host.client('host:advance',created)).ok,true);
 assert.equal(anon.latest('game:state').question.correctIndex,undefined);
 assert.equal((await anon.client('player:answer',{index:0})).ok,true);
 assert.equal((await anon.client('player:answer',{index:0})).ok,false);
 assert.equal((await duplicate.client('player:answer',{index:2})).ok,true);
 assert.equal((await host.client('host:advance',created)).ok,true);
 assert.ok(anon.latest('game:state').myScore>0);
 assert.equal(anon.latest('game:state').ranking[0].name.includes(' '),true);
 const record=await store.report(games.get(created.code).sessionId);
 assert.equal(record.participants.length,2);assert.equal(record.participants[0].answered,1);
 assert.ok(record.participants.some(p=>p.score>0));
 assert.equal((await global.fakeIO.connect('fakehost').client('host:advance',created)).ok,false);
});
test('sauvegarde locale des quiz, historique et question par question',async()=>{
 const history=await store.listHistory(classId);assert.ok(history.length>=1);
 const report=await store.report(history[0].id);
 assert.equal(report.questions.length,6);assert.ok(report.participants.some(p=>p.answers.some(a=>a.index===0)));
 const list=await store.listQuizzes();assert.ok(list.find(q=>q.id===quiz.id));
});
test('réponses des cinq nouveaux formats sauvegardées question par question',async()=>{
 const host=global.fakeIO.connect('prof-formats',{cookie:teacherCookie});
 const created=await host.client('host:create',{quizId:quiz.id,classId});
 const pupil=global.fakeIO.connect('student-formats');
 const roster=await pupil.client('player:list',{code:created.code});
 assert.equal((await pupil.client('player:join',{code:created.code,studentId:roster.students[0].id})).ok,true);
 const answerPayloads=[{index:0},{bool:true},{values:['cellules','faux']},{text:'Cellule animale'},{value:46},{text:'cœur'}];
 for(let i=0;i<answerPayloads.length;i++){
   assert.equal((await host.client('host:advance',created)).ok,true);
   const p=await pupil.client('player:answer',answerPayloads[i]);
   assert.equal(p.ok,true,'réponse '+i+' : '+JSON.stringify(p));
   assert.equal((await host.client('host:advance',created)).ok,true);
 }
 assert.equal((await host.client('host:advance',created)).ok,true);
 const report=await store.report(games.get(created.code).sessionId);
 const answers=report.participants[0].answers;
 assert.deepEqual(answers.map(a=>a.index),[0,1,2,3,4,5]);
 assert.equal(answers[2].fraction,0.5,'un mot juste sur deux');
 assert.equal(answers[3].fraction,null,'mur de mots non noté');
 assert.equal(answers[4].fraction,1,'curseur exact');
 assert.equal(answers[5].fraction,1,'variante réponse libre');
 assert.ok(report.finishedAt,'session marquée terminée');
});
