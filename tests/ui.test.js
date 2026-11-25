'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function renderUI(auth) {
 const store=new Map(),app={innerHTML:'',addEventListener(){},querySelector(){return null;}},toast={textContent:'',classList:{add(){},remove(){}}};
 const mockSocket={connected:true,on(){},emit(){},disconnect(){return this;},connect(){return this;}};
 const context=vm.createContext({
  document:{getElementById:id=>id==='app'?app:toast,body:{style:{}}},
  window:{addEventListener(){},isSecureContext:true},
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)},
  sessionStorage:{getItem:key=>store.get('s:'+key)||null,setItem:(key,value)=>store.set('s:'+key,value),removeItem:key=>store.delete('s:'+key)},
  location:{pathname:'/prof',origin:'http://localhost:3000',search:''},
  history:{pushState(){},replaceState(){}},
  setInterval(){},setTimeout(){},clearTimeout(){},scrollTo(){},confirm(){return true;},
  io:()=>mockSocket,URL,URLSearchParams,structuredClone,Math,Date,Number,String,
  fetch:async url=>({ok:true,json:async()=> url==='/api/auth/me'?{authenticated:auth}:url==='/api/quizzes'?[{id:'test',title:'Les chromosomes',subject:'4e',questions:[{question:'X',type:'wordwall'}]}]:url==='/api/classes'?[{id:'a',name:'4e A',students:[{id:'s1',firstName:'Alix',lastName:'DUPONT'}]}]:[]})
 });
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8'),context);
 return {context,app,eval:(value)=>vm.runInContext(value,context)};
}
test('écran professeur verrouillé sans authentification',async()=>{
 const ui=renderUI(false);await new Promise(r=>setImmediate(r));
 assert.match(ui.app.innerHTML,/Code d’accès/);
 assert.doesNotMatch(ui.app.innerHTML,/Les chromosomes/);
});
test('bibliothèque en ligne, classes, historique et choix de classe',async()=>{
 const ui=renderUI(true);await new Promise(r=>setImmediate(r));
 assert.match(ui.app.innerHTML,/Les chromosomes/);
 ui.eval("view='classes';render();");assert.match(ui.app.innerHTML,/4e A/);
 ui.eval("classDraft={name:'4e A',students:[{firstName:'Alix',lastName:'DUPONT'}]};view='class-editor';render();");
 assert.match(ui.app.innerHTML,/DUPONT; Alix/);
 ui.eval("selectedQuizId='test';selectedClassId='a';view='launch';render();");
 assert.match(ui.app.innerHTML,/Quelle classe va jouer/);
 assert.match(ui.app.innerHTML,/Créer la partie/);
});
test('le parcours élève impose de choisir dans la liste de classe',async()=>{
 const ui=renderUI(false);await new Promise(r=>setImmediate(r));
 ui.eval("joinCode='123456';joinRoster={className:'4e A',students:[{id:'s1',name:'Alix DUPONT',joined:false}]};view='join';render();");
 assert.match(ui.app.innerHTML,/Alix DUPONT/);
 assert.match(ui.app.innerHTML,/join-student/);
 assert.doesNotMatch(ui.app.innerHTML,/join-name/);
});
