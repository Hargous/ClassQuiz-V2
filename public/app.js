'use strict';

const SAMPLE_QUIZZES = [
  {
    id: 'demo-enzymes', title: 'Les enzymes, catalyseurs biologiques', subject: '1ère spécialité SVT',
    questions: [
      { question: 'Quel est le rôle d’une enzyme ?', choices: ['Stocker l’information génétique', 'Accélérer une réaction chimique', 'Transporter le dioxygène', 'Produire de l’énergie lumineuse'], correctIndex: 1, seconds: 20, explanation: 'Une enzyme est un catalyseur biologique : elle accélère une réaction sans être consommée.', imageUrl: '' },
      { question: 'Comment appelle-t-on la région de l’enzyme sur laquelle se fixe le substrat ?', choices: ['La membrane plasmique', 'Le centre de réaction', 'Le site actif', 'Le site de traduction'], correctIndex: 2, seconds: 20, explanation: 'Le site actif comprend les régions de fixation et de catalyse.', imageUrl: '' },
      { question: 'Quel est le nom du complexe formé par une enzyme et son substrat ?', choices: ['Complexe enzyme-substrat', 'Complexe ADN-protéine', 'Complexe enzyme-produit', 'Complexe ribosome-ARN'], correctIndex: 0, seconds: 20, explanation: 'L’association temporaire enzyme-substrat précède la transformation du substrat en produit.', imageUrl: '' },
      { question: 'Pourquoi la vitesse enzymatique atteint-elle Vmax lorsque le substrat est très abondant ?', choices: ['Les enzymes sont détruites', 'Tous les substrats sont transformés instantanément', 'La température devient maximale', 'Les sites actifs des enzymes sont saturés'], correctIndex: 3, seconds: 25, explanation: 'À saturation, augmenter encore la concentration en substrat n’augmente plus la vitesse de réaction.', imageUrl: '' },
      { question: 'Que peut provoquer une température excessivement élevée sur une enzyme ?', choices: ['Une modification de sa conformation', 'Une duplication de son ADN', 'Une synthèse de nouveaux substrats', 'Une augmentation infinie de son activité'], correctIndex: 0, seconds: 20, explanation: 'Une température trop élevée peut dénaturer la protéine et modifier son site actif.', imageUrl: '' },
      { question: 'Pour déterminer la vitesse d’une réaction enzymatique, on peut mesurer…', choices: ['La taille du noyau cellulaire', 'La longueur du gène codant l’enzyme', 'La vitesse d’apparition d’un produit', 'Le nombre total de chromosomes'], correctIndex: 2, seconds: 25, explanation: 'On peut suivre la disparition du substrat ou l’apparition du produit au cours du temps.', imageUrl: '' }
    ]
  },
  {
    id: 'demo-nutrition', title: 'Les besoins vitaux des animaux', subject: '5e · Cycle 4',
    questions: [
      { question: 'Quel gaz est prélevé dans le milieu lors de la respiration ?', choices: ['Le diazote', 'Le dioxyde de carbone', 'Le dioxygène', 'La vapeur d’eau'], correctIndex: 2, seconds: 20, explanation: 'Les animaux prélèvent du dioxygène (O₂) dans leur milieu.', imageUrl: '' },
      { question: 'Quel organe respiratoire permet à de nombreux poissons de prélever du dioxygène dissous dans l’eau ?', choices: ['Les poumons', 'Les branchies', 'Les trachées', 'Les reins'], correctIndex: 1, seconds: 20, explanation: 'Les branchies permettent les échanges gazeux entre l’eau et le sang.', imageUrl: '' },
      { question: 'Comment appelle-t-on un animal qui consomme à la fois des aliments d’origine animale et végétale ?', choices: ['Zoophage', 'Phytophage', 'Omnivore', 'Carnivore strict'], correctIndex: 2, seconds: 20, explanation: 'Un omnivore peut consommer des aliments d’origine animale et végétale.', imageUrl: '' },
      { question: 'À quoi sert principalement la digestion ?', choices: ['À fabriquer du dioxygène', 'À transformer des aliments en nutriments', 'À éliminer le sang', 'À produire de la lumière'], correctIndex: 1, seconds: 25, explanation: 'La digestion mécanique et chimique permet de transformer les aliments en nutriments absorbables.', imageUrl: '' },
      { question: 'Quel liquide transporte le dioxygène et les nutriments vers les organes chez les vertébrés ?', choices: ['La salive', 'L’urine', 'La bile', 'Le sang'], correctIndex: 3, seconds: 20, explanation: 'Le sang distribue notamment le dioxygène et les nutriments aux cellules.', imageUrl: '' }
    ]
  }
  ,{
    id: 'demo-formats-v2', title: 'Découverte des nouveaux formats', subject: 'SVT · Démonstration V2',
    questions: [
      { type:'truefalse', question:'Les cellules animales possèdent une membrane plasmique.', correctBoolean:true, seconds:20, explanation:'Toutes les cellules sont délimitées par une membrane plasmique.' },
      { type:'fill', question:'Les cellules utilisent le [[dioxygène|oxygène]] et les [[nutriments]] pour leur fonctionnement.', seconds:45, explanation:'La respiration cellulaire consomme notamment du dioxygène et des nutriments.' },
      { type:'wordwall', question:'Cite un organe du système digestif.', seconds:40, explanation:'Exemples : bouche, œsophage, estomac, intestin grêle, gros intestin.' },
      { type:'slider', question:'Combien de chromosomes possède habituellement une cellule somatique humaine ?', min:0, max:100, step:1, target:46, tolerance:0, unit:'chromosomes', seconds:35, explanation:'Une cellule somatique humaine diploïde possède généralement 46 chromosomes.' },
      { type:'free', question:'Comment appelle-t-on les structures qui réalisent les échanges gazeux chez les poissons ?', acceptedAnswers:'branchies\nles branchies', seconds:40, explanation:'Chez les poissons, les branchies permettent les échanges de gaz respiratoires.' },
      { type:'free', question:'Écris une question que tu te poses sur le fonctionnement de ton corps.', acceptedAnswers:'', seconds:60, explanation:'Question ouverte : le professeur peut lire les propositions.' }
    ]
  }
];

const KEY = 'classequiz-quiz-v1';
const SESSION_KEY = 'classequiz-session-v1';
const BASE_KEY = 'classequiz-join-base-v1';
const MIGRATION_KEY = 'classequiz-v2-formats-demo-added';
const TYPE_LABELS = { choice: 'QCM (4 choix)', truefalse: 'Vrai / Faux', fill: 'Texte à trous', wordwall: 'Mur de mots', slider: 'Curseur numérique', free: 'Réponse libre' };
const ICONS = ['◆', '●', '▲', '■'];
const LETTERS = ['A', 'B', 'C', 'D'];
const app = document.getElementById('app');
const toastElement = document.getElementById('toast');
const localQuizzes = loadQuizzes();
let quizzes = [];
let classes = [];
let historyItems = [];
let currentReport = null;
let classDraft = null;
let selectedQuizId = null;
let selectedClassId = '';
let joinRoster = null;
let joinCode = '';
let authenticated = null;
let view = routeView();
let draft = null;
let state = null;
let toastTimeout = null;
let busy = false;
const socket = io({ reconnection: true, reconnectionDelayMax: 4000 });

function loadQuizzes() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(stored)) {
      if (!localStorage.getItem(MIGRATION_KEY)) {
        localStorage.setItem(MIGRATION_KEY, '1');
        if (!stored.some(q => q.id === 'demo-formats-v2')) {
          stored.unshift(structuredClone(SAMPLE_QUIZZES.find(q => q.id === 'demo-formats-v2')));
          localStorage.setItem(KEY, JSON.stringify(stored));
        }
      }
      return stored;
    }
  } catch { /* stockages désactivés */ }
  try { localStorage.setItem(MIGRATION_KEY, '1'); } catch { /* ignore */ }
  return structuredClone(SAMPLE_QUIZZES);
}
function saveQuizzes() {
  try { localStorage.setItem(KEY, JSON.stringify(quizzes)); }
  catch { notify('Impossible d’enregistrer dans ce navigateur : stockage bloqué ou saturé.'); }
}
function setSession(value) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(value)); } catch { /* mode de navigation privé */ }
}
function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } }
function routeView() { return location.pathname === '/prof' ? 'library' : location.pathname === '/jouer' ? 'join' : 'home'; }
function escapeHtml(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function cleanUrl(url) { return typeof url === 'string' && /^https:\/\//i.test(url) ? escapeHtml(url) : ''; }
function notify(message) { clearTimeout(toastTimeout); toastElement.textContent = message; toastElement.classList.add('show'); toastTimeout = setTimeout(() => toastElement.classList.remove('show'), 4000); }
function go(path) { history.pushState({}, '', path); view = routeView(); state = null; draft = null; render(); scrollTo(0, 0); }
function actionBtn(label, action, cls = 'btn-primary', extra = '') { return `<button class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`; }
function badge(text, cls = '') { return `<span class="eyebrow ${cls}">${escapeHtml(text)}</span>`; }
function header(dark = false) {
  return `<div class="shell"><header class="site-header"><a class="brand" href="/" data-go="/"><span class="brand-mark">✦</span><span>Classe<span class="brand-dot">Quiz</span></span></a>
  <nav class="nav-actions" aria-label="Navigation principale">${view === 'home' ? '<a href="/prof" data-go="/prof" class="nav-text">Espace professeur</a>' : ''}
  ${view === 'join' ? '<a class="btn btn-soft btn-sm" href="/prof" data-go="/prof">Je suis professeur</a>' : view === 'home' ? '<a class="btn btn-primary btn-sm" href="/jouer" data-go="/jouer">Rejoindre</a>' : ''}
  ${view === 'host' || view === 'player' ? `<span class="pill">Partie ${escapeHtml(state?.code || '······')}</span>` : ''}</nav></header></div>`;
}
function footer() { return '<footer class="footer shell"><span>ClasseQuiz ✦ Un outil pédagogique indépendant</span><span>Aucun compte élève requis · Version V3</span></footer>'; }
function homePage() {
  return `${header()}<main class="shell"><section class="hero"><div>
  ${badge('✦ Faites vibrer votre classe')}
  <h1>Apprendre, c’est <em>encore mieux</em> en jouant.</h1>
  <p>Créez vos quiz, lancez une partie en direct et faites participer toute la classe. Un code, un téléphone ou un ordinateur, et c’est parti !</p>
  <div class="hero-actions"><button class="btn btn-primary btn-lg" data-go="/prof">✦ Créer un quiz <span aria-hidden="true">↗</span></button><button class="btn btn-ghost btn-lg" data-go="/jouer">Rejoindre une partie →</button></div>
  <div class="tiny-proof"><span class="bullet">●</span> Sans installation <span class="bullet">●</span> Sans compte élève <span class="bullet">●</span> En temps réel</div>
  </div><div class="showcase" aria-label="Aperçu du questionnaire"><div class="fake-window"><div class="fake-top"><span>✦ ClasseQuiz <span style="opacity:.5">/</span> SVT</span><span>⏱ 00:20</span></div>
  <div class="fake-question">Quel est le rôle d’une enzyme ?</div><div class="demo-answers">
  <div class="demo-answer"><span>◆</span> Transporter l’O₂</div><div class="demo-answer"><span>●</span> Catalyser une réaction</div>
  <div class="demo-answer"><span>▲</span> Stocker de l’ADN</div><div class="demo-answer"><span>■</span> Fabriquer un organe</div></div>
  <div class="fake-foot"><span>👥 26 élèves connectés</span><span>Question 3 / 10</span></div></div></div></section>
  <section class="features"><div class="text-center">${badge('Tout pour vos cours', 'green')}<h2 class="mt-2">Une activité, plein de possibilités.</h2><p class="muted">Un outil simple, pensé pour les enseignants et leurs élèves.</p></div>
  <div class="grid-3 mt-3"><div class="card feature-card"><div class="feature-icon">🎮</div><h3>Quiz en direct</h3><p>Les élèves répondent en même temps. Points, chrono et classement pour motiver tout le monde.</p></div>
  <div class="card feature-card"><div class="feature-icon">📱</div><h3>Connexion instantanée</h3><p>Un code à six chiffres ou un QR code. Aucun compte à créer, aucune application à installer.</p></div>
  <div class="card feature-card"><div class="feature-icon">📊</div><h3>Retours immédiats</h3><p>Visualisez les réponses, expliquez les erreurs fréquentes et identifiez les notions à revoir.</p></div></div></section></main>${footer()}`;
}
function dashNav(active = 'library') {
  const entries = [['library','🧬 Mes quiz'],['classes','👥 Mes classes'],['history','📈 Résultats']];
  return `<div class="dash-nav">${entries.map(([key,label])=>`<button class="btn ${active === key ? 'btn-primary':'btn-soft'} btn-sm" data-action="nav-${key}">${label}</button>`).join('')}<button class="btn btn-ghost btn-sm" data-action="logout">Déconnexion</button></div>`;
}
function loginPage() {
  return `${header()}<main class="shell join-layout"><div class="card join-card text-center"><div class="join-art">🔒</div><h1 class="mt-2">Espace professeur</h1><p>Entre ton code personnel pour retrouver tes quiz, tes classes et tes résultats.</p>
  <form id="teacher-login-form" class="stack mt-3"><div class="field"><label for="teacher-code">Code d’accès</label><input id="teacher-code" type="password" inputmode="numeric" pattern="[0-9]{6,12}" minlength="6" maxlength="12" autocomplete="off" required placeholder="••••••"></div>
  <button class="btn btn-primary btn-lg btn-wide" type="submit">Déverrouiller →</button></form><p class="tiny muted">Les élèves ne saisissent jamais ce code.</p></div></main>`;
}
function libraryPage() {
  return `${header()}<main class="shell page-section">${dashNav('library')}<div class="page-header"><div>${badge('TABLEAU DE BORD')}<h1 class="mt-2">Mes quiz <span style="color:#7260ed">✦</span></h1><p>Bibliothèque synchronisée et sauvegardée en ligne.</p></div><button class="btn btn-primary" data-action="new-quiz">＋ Nouveau quiz</button></div>
  ${!classes.length?'<div class="tip-banner">👥 Commence par créer une classe dans « Mes classes » pour lancer un quiz nominatif.</div>':''}
  <div class="library-grid">${quizzes.map(quiz => `<article class="card quiz-card"><div class="top"><span class="q-icon">🧬</span><span class="stat-chip">${quiz.questions.length} question${quiz.questions.length>1?'s':''}</span></div>
  <div><h3>${escapeHtml(quiz.title)}</h3><p class="muted small mb-0">${escapeHtml(quiz.subject || 'Mon quiz')}</p></div>
  <div class="actions"><button class="btn btn-primary btn-sm" data-action="launch" data-id="${escapeHtml(quiz.id)}">▶ Lancer</button><button class="btn btn-soft btn-sm" data-action="edit-quiz" data-id="${escapeHtml(quiz.id)}">Modifier</button><button class="btn btn-ghost btn-icon" data-action="duplicate-quiz" data-id="${escapeHtml(quiz.id)}" title="Dupliquer" aria-label="Dupliquer">⧉</button><button class="btn btn-danger btn-icon" data-action="delete-quiz" data-id="${escapeHtml(quiz.id)}" title="Supprimer" aria-label="Supprimer">×</button></div></article>`).join('')}
  <button class="quiz-empty" data-action="new-quiz"><span class="plus">＋</span><b>Créer un nouveau quiz</b></button></div>
  <div class="tip-banner"><div style="font-size:2rem">💾</div><p><strong>Ancien contenu V2 :</strong> ${localQuizzes.length} quiz disponibles dans ce navigateur. <button class="btn btn-soft btn-sm" data-action="import-local">Importer mes quiz locaux</button><br>Importer ne remplace pas les quiz déjà présents en ligne.</p></div></main>${footer()}`;
}
function classesPage() {
 return `${header()}<main class="shell page-section">${dashNav('classes')}<div class="page-header"><div>${badge('CLASSES')}<h1 class="mt-2">Mes classes</h1><p>Les noms et prénoms sont conservés sur le serveur, jamais dans la page des visiteurs.</p></div><button class="btn btn-primary" data-action="new-class">＋ Ajouter une classe</button></div>
 <div class="library-grid">${classes.map(c=>`<article class="card quiz-card"><div><h3>${escapeHtml(c.name)}</h3><p class="muted">${c.students.length} élève${c.students.length>1?'s':''}</p></div><div class="actions"><button class="btn btn-primary btn-sm" data-action="edit-class" data-id="${escapeHtml(c.id)}">Modifier la liste</button><button class="btn btn-danger btn-sm" data-action="archive-class" data-id="${escapeHtml(c.id)}">Archiver</button></div></article>`).join('') || '<div class="card"><h3>Aucune classe</h3><p>Crée une classe pour commencer.</p></div>'}</div></main>${footer()}`;
}
function classEditorPage() {
 return `${header()}<main class="shell page-section">${dashNav('classes')}<div class="page-header"><div>${badge('ÉDITEUR DE CLASSE')}<h1 class="mt-2">${classDraft.id?'Modifier la classe':'Nouvelle classe'}</h1></div><button class="btn btn-ghost" data-action="nav-classes">← Mes classes</button></div>
 <form id="class-form" class="card stack"><div class="field"><label>Nom de la classe</label><input id="class-name" maxlength="80" required value="${escapeHtml(classDraft.name)}" placeholder="Ex. : 4e B"></div>
 <div class="field"><label>Élèves : une personne par ligne</label><textarea id="class-students" rows="13" placeholder="DUPONT; Marie&#10;MARTIN; Lucas" spellcheck="false">${escapeHtml(classDraft.students.map(s=>`${s.lastName}; ${s.firstName}`).join('\n'))}</textarea><p class="tiny-help">Format obligatoire : <strong>Nom; Prénom</strong>. Jusqu’à 45 élèves. Pour protéger l’historique, les élèves retirés ne sont plus proposés à l’entrée mais leurs anciens résultats restent enregistrés.</p></div>
 <button type="submit" class="btn btn-primary">✓ Sauvegarder la classe</button></form></main>${footer()}`;
}
function launchPage() {
 const quiz=quizzes.find(q=>q.id===selectedQuizId);
 return `${header()}<main class="shell page-section">${dashNav('library')}<div class="card stack" style="max-width:650px;margin:32px auto"><h1>Préparer la partie</h1><p><strong>Quiz :</strong> ${escapeHtml(quiz?.title||'')}</p><div class="field"><label for="launch-class">Quelle classe va jouer ?</label><select id="launch-class"><option value="">Choisir une classe…</option>${classes.map(c=>`<option value="${escapeHtml(c.id)}" ${selectedClassId===c.id?'selected':''}>${escapeHtml(c.name)} (${c.students.length} élèves)</option>`).join('')}</select></div>
 <p class="muted small">Les élèves devront sélectionner leur nom et prénom dans la liste de cette classe pour rejoindre la partie.</p>
 <button class="btn btn-primary btn-lg" data-action="confirm-launch" ${!classes.some(c=>c.id===selectedClassId&&c.students.length)?'disabled':''}>▶ Créer la partie</button><button class="btn btn-soft" data-action="nav-classes">Gérer les classes</button></div></main>${footer()}`;
}
function historyPage() {
 return `${header()}<main class="shell page-section">${dashNav('history')}<div class="page-header"><div>${badge('STATISTIQUES')}<h1 class="mt-2">Résultats enregistrés</h1><p>Consulte les scores et les réponses de chaque élève, par classe et par session.</p></div></div>
 <div class="field" style="max-width:420px;margin-bottom:22px"><label>Filtrer par classe</label><select id="history-class"><option value="">Toutes les classes</option>${classes.map(c=>`<option value="${escapeHtml(c.id)}" ${selectedClassId===c.id?'selected':''}>${escapeHtml(c.name)}</option>`).join('')}</select></div>
 <div class="stack">${historyItems.map(h=>`<div class="card"><div class="flex between center"><div><h3>${escapeHtml(h.quizTitle)}</h3><p class="muted small">${new Date(h.createdAt).toLocaleString('fr-FR')} · ${escapeHtml(h.className||'')} · ${h.participants} élève${h.participants>1?'s':''} · ${h.questionCount} questions · ${h.finishedAt?'Terminé':'Partie interrompue ou en cours'}</p></div><button class="btn btn-primary btn-sm" data-action="view-report" data-id="${escapeHtml(h.id)}">Voir le détail</button></div></div>`).join('')||'<div class="card"><p>Aucune partie enregistrée pour cette classe.</p></div>'}</div></main>${footer()}`;
}
function csvSafe(v) {let value=String(v??'');if(/^[=+@\-]/.test(value))value="'"+value;return '"'+value.replace(/"/g,'""')+'"';}
function exportReport() {
 if(!currentReport)return;
 const r=currentReport,lines=[['Classe','Quiz','Date','Nom','Prénom','Numéro question','Type','Question','Réponse','Points','Fraction juste'].join(';')];
 for(const p of r.participants) for(let i=0;i<r.questions.length;i++){
   const q=r.questions[i],a=p.answers.find(x=>x.index===i);
   const value=a?.answer?JSON.stringify(a.answer):'';
   lines.push([r.className,r.quizTitle,new Date(r.createdAt).toLocaleString('fr-FR'),p.lastName,p.firstName,i+1,q.type,q.type==='fill'?q.question.replace(/\[\[.*?\]\]/g,'____'):q.question,value,a?.points??'',a?.fraction??''].map(csvSafe).join(';'));
 }
 const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='ClasseQuiz-resultats-'+r.id.slice(0,8)+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function reportPage(){
 const r=currentReport;if(!r)return `${header()}<main class="shell page-section"><p>Chargement du bilan…</p></main>${footer()}`;
 const max=r.questions.length;
 const successRate=p=>{const graded=p.answers.filter(a=>a.fraction!=null);return graded.length?Math.round(100*graded.reduce((sum,a)=>sum+a.fraction,0)/graded.length)+' %':'—';};
 const average=r.participants.length?Math.round(r.participants.reduce((sum,p)=>sum+p.score,0)/r.participants.length):0;
 const rows=r.participants.map(p=>`<tr><td>${escapeHtml(p.lastName)}</td><td>${escapeHtml(p.firstName)}</td><td><strong>${p.score}</strong></td><td>${p.answered}/${max}</td><td>${successRate(p)}</td>${r.questions.map((q,i)=>{const answer=p.answers.find(a=>a.index===i);return `<td title="${escapeHtml(answer?.answer?JSON.stringify(answer.answer):'Pas de réponse')}">${answer?`${answer.points} pt${answer.points>1?'s':''}${q.graded===false?' (non noté)':''}`:'—'}</td>`;}).join('')}</tr>`).join('');
 return `${header()}<main class="shell page-section">${dashNav('history')}<div class="page-header"><div>${badge('DÉTAIL DE LA PARTIE')}<h1 class="mt-2">${escapeHtml(r.quizTitle)}</h1><p>${escapeHtml(r.className)} · ${new Date(r.createdAt).toLocaleString('fr-FR')} · ${r.participants.length} participants</p></div><button class="btn btn-primary" data-action="export-csv">↓ Télécharger le CSV</button></div>
 <div class="card"><h3>Résultats individuels</h3><p class="muted small">Score moyen de la classe : <strong>${average} points</strong> · Réussite calculée sur les questions notées auxquelles l’élève a répondu.</p><p class="muted small">Les points dépendent de la justesse et de la vitesse. Passe la souris sur une case pour voir la réponse ; le CSV contient le détail complet.</p><div class="report-scroll"><table class="results-table"><thead><tr><th>Nom</th><th>Prénom</th><th>Score</th><th>Réponses</th><th>Réussite</th>${r.questions.map((q,i)=>`<th title="${escapeHtml(q.question)}">Q${i+1}</th>`).join('')}</tr></thead><tbody>${rows||'<tr><td colspan="5">Aucun élève n’a rejoint cette partie.</td></tr>'}</tbody></table></div></div>
 <div class="card mt-3"><h3>Questions posées</h3>${r.questions.map((q,i)=>`<p class="small"><strong>Q${i+1} :</strong> ${escapeHtml(q.question)} <span class="muted">(${escapeHtml(TYPE_LABELS[q.type]||'QCM')})</span></p>`).join('')}</div></main>${footer()}`;
}
function blankQuestion(type = 'choice') {
  const common = { type, question:'', seconds:20, explanation:'', imageUrl:'' };
  if (type === 'choice') return { ...common, choices:['', '', '', ''], correctIndex:0 };
  if (type === 'truefalse') return { ...common, correctBoolean:true };
  if (type === 'slider') return { ...common, min:0, max:100, step:1, target:50, tolerance:0, unit:'' };
  if (type === 'free') return { ...common, acceptedAnswers:'' };
  return common;
}
function newDraft() { draft = { id: 'quiz-' + cryptoRandom(), title: '', subject: 'SVT', questions: [blankQuestion()] }; view = 'editor'; render(); scrollTo(0, 0); }
function cryptoRandom() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function editDraft(id) { const quiz = quizzes.find(q => q.id === id); if (!quiz) return; draft = structuredClone(quiz); view = 'editor'; render(); scrollTo(0, 0); }
function typeEditorFields(q, i) {
  const type = q.type || 'choice';
  if (type === 'choice') return `<div><label class="weight-800 small">Propositions de réponse</label><div class="editor-grid mt-1">${(q.choices || ['', '', '', '']).map((choice, j) => `<div class="answer-edit"><span class="tag">${LETTERS[j]}</span><input data-q="${i}" data-choice="${j}" maxlength="180" value="${escapeHtml(choice)}" placeholder="Réponse ${LETTERS[j]}"></div>`).join('')}</div></div>
  <div class="field"><label>Bonne réponse</label><select data-q="${i}" data-field="correctIndex">${LETTERS.map((letter,j) => `<option value="${j}" ${q.correctIndex === j ? 'selected' : ''}>Réponse ${letter}</option>`).join('')}</select></div>`;
  if (type === 'truefalse') return `<div class="field"><label>Bonne réponse</label><select data-q="${i}" data-field="correctBoolean"><option value="true" ${q.correctBoolean !== false ? 'selected':''}>Vrai</option><option value="false" ${q.correctBoolean === false ? 'selected':''}>Faux</option></select></div>`;
  if (type === 'fill') return `<div class="card-muted"><strong>Insère les réponses directement dans l’énoncé.</strong><p class="small mb-0">Entoure chaque mot attendu par deux crochets : <code>[[dioxygène]]</code>. Pour accepter une autre formulation : <code>[[dioxygène|oxygène]]</code>. Entre 1 et 6 trous ; la comparaison ignore la casse et les accents.</p><p class="small mb-0">Exemple : « Les [[poumons]] permettent de respirer. »</p></div>`;
  if (type === 'wordwall') return `<div class="card-muted"><strong>Mur de mots non noté.</strong><p class="small mb-0">Chaque élève écrit un mot ou une courte expression (65 caractères maximum). Les propositions identiques sont regroupées et s’affichent sur l’écran professeur pendant la question.</p></div>`;
  if (type === 'slider') return `<div class="grid-3 slider-settings">
    ${[['min','Minimum'],['max','Maximum'],['step','Pas'],['target','Valeur attendue'],['tolerance','Marge acceptée (±)']].map(([field,label]) => `<div class="field"><label>${label}</label><input type="number" data-q="${i}" data-field="${field}" value="${escapeHtml(q[field] ?? 0)}" step="any"></div>`).join('')}
    <div class="field"><label>Unité (facultatif)</label><input maxlength="20" data-q="${i}" data-field="unit" value="${escapeHtml(q.unit || '')}" placeholder="ex. : °C"></div></div><p class="tiny-help">Exemple : cible 46, marge ± 2 : les valeurs 44 à 48 sont acceptées.</p>`;
  if (type === 'free') return `<div class="field"><label>Réponses acceptées <span class="muted">(facultatif, une par ligne)</span></label><textarea data-q="${i}" data-field="acceptedAnswers" maxlength="2400" rows="4" placeholder="Ex. : branchies&#10;les branchies">${escapeHtml(Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join('\n') : q.acceptedAnswers || '')}</textarea><span class="tiny-help">Si tu indiques des réponses, la correction est automatique (majuscules et accents ignorés). Sans réponses attendues, les textes sont affichés pour le professeur et la question n’est pas notée.</span></div>`;
  return '';
}
function editorPage() {
  return `${header()}<main class="shell page-section"><div class="page-header"><div>${badge('ÉDITEUR DE QUESTIONS')}<h1 class="mt-2">Préparer mon quiz</h1><p>Créez des activités variées, puis choisissez le temps de réponse.</p></div><button class="btn btn-ghost" data-action="back-library">← Mes quiz</button></div>
  <div class="card stack" style="margin-bottom:22px"><div class="grid-2"><div class="field"><label for="quiz-title">Titre du quiz</label><input id="quiz-title" data-field="title" maxlength="85" value="${escapeHtml(draft.title)}" placeholder="Ex. : Le système nerveux"></div><div class="field"><label for="quiz-subject">Chapitre / niveau</label><input id="quiz-subject" data-field="subject" maxlength="80" value="${escapeHtml(draft.subject || '')}" placeholder="Ex. : 4e · SVT"></div></div></div>
  <div class="stack">${draft.questions.map((q, i) => `<section class="card question-editor" data-question="${i}">
    <div class="q-head"><h3 class="mb-0"><span class="q-number">${i + 1}</span> Question ${i + 1}</h3><div class="flex gap-sm"><button class="btn btn-soft btn-sm btn-icon" data-action="move-up" data-q="${i}" title="Monter" aria-label="Monter">↑</button><button class="btn btn-soft btn-sm btn-icon" data-action="move-down" data-q="${i}" title="Descendre" aria-label="Descendre">↓</button><button class="btn btn-danger btn-sm" data-action="remove-question" data-q="${i}">Supprimer</button></div></div>
    <div class="stack"><div class="field"><label>Type de question</label><select data-q="${i}" data-field="type">${Object.entries(TYPE_LABELS).map(([key, label]) => `<option value="${key}" ${(q.type || 'choice') === key ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div>
    <div class="field"><label>Énoncé</label><textarea data-q="${i}" data-field="question" maxlength="600" placeholder="Saisissez votre question…">${escapeHtml(q.question)}</textarea></div>
    ${typeEditorFields(q, i)}
    <div class="field"><label>Temps de réponse</label><select data-q="${i}" data-field="seconds">${[10, 15, 20, 30, 45, 60, 90, 120, 180].map(sec => `<option value="${sec}" ${Number(q.seconds) === sec ? 'selected' : ''}>${sec} secondes</option>`).join('')}</select></div>
    <div class="field"><label>Explication après la réponse <span class="muted">(facultatif)</span></label><textarea data-q="${i}" data-field="explanation" maxlength="450" placeholder="Expliquez la notion…" style="min-height:66px">${escapeHtml(q.explanation || '')}</textarea></div>
    <div class="field"><label>Adresse HTTPS d’une image <span class="muted">(facultatif)</span></label><input data-q="${i}" data-field="imageUrl" value="${escapeHtml(q.imageUrl || '')}" placeholder="https://exemple.fr/schema.png"><span class="tiny-help">L’image doit être accessible publiquement. Ne partagez pas de données personnelles via cette URL.</span></div>
    </div></section>`).join('')}</div>
  <div class="editor-actions"><button class="btn btn-soft" data-action="add-question" ${draft.questions.length >= 35 ? 'disabled' : ''}>＋ Ajouter une question</button><button class="btn btn-primary" data-action="save-quiz">✓ Enregistrer le quiz</button></div></main>${footer()}`;
}
function joinPage() {
 const prefilled = joinCode || new URLSearchParams(location.search).get('code') || '';
 return `${header()}<main class="shell join-layout"><div class="card join-card text-center"><div class="join-art">🎯</div><h1 class="mt-2">C’est l’heure de jouer !</h1><p>Entre le code affiché par ton professeur, puis sélectionne ton nom et prénom.</p>
 <form id="join-code-form" class="stack mt-3"><div class="field"><label for="join-code">Code de la partie</label><input class="pin-input" id="join-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" placeholder="000000" required value="${escapeHtml(prefilled)}"></div><button class="btn btn-soft btn-wide" type="submit">Voir la liste de ma classe</button></form>
 ${joinRoster ? `<form id="join-form" class="stack mt-3"><div class="pill">Classe : ${escapeHtml(joinRoster.className)}</div><div class="field"><label for="join-student">Mon nom et prénom</label><select id="join-student" required><option value="">Sélectionne ton nom…</option>${joinRoster.students.map(s=>`<option value="${escapeHtml(s.id)}" ${s.joined?'disabled':''}>${escapeHtml(s.name)}${s.joined?' (déjà connecté)':''}</option>`).join('')}</select></div><button class="btn btn-primary btn-lg btn-wide" type="submit" ${busy?'disabled':''}>Rejoindre la partie →</button></form>`:''}
 <p class="tiny mt-3 mb-0">Aucun compte élève à créer. Demande ton code de partie au professeur.</p></div></main>`;
}
function getJoinUrl() {
  let base = '';
  try { base = localStorage.getItem(BASE_KEY) || ''; } catch { /* ignore */ }
  const origin = base.trim().replace(/\/+$/, '') || location.origin;
  return `${origin}/jouer?code=${encodeURIComponent(state.code)}`;
}
function renderFill(q, opts = {}) {
  const text = escapeHtml(q.question || '');
  return text.replace(/\{\{(\d+)\}\}/g, (_m, raw) => {
    const i = Number(raw) - 1;
    if (opts.solutions) return `<strong class="blank-solution">${escapeHtml(q.solutions?.[i] || '')}</strong>`;
    if (opts.player && !opts.locked) return `<input class="inline-blank" data-blank="${i}" required maxlength="80" aria-label="Mot manquant ${i + 1}" autocomplete="off" placeholder="Mot ${i + 1}">`;
    if (opts.player && opts.values) return `<strong class="blank-solution">${escapeHtml(opts.values[i] || '…')}</strong>`;
    return `<span class="blank-underline">____________</span>`;
  });
}
function responseEntries(entries, title = 'Réponses des élèves') {
  if (!entries?.length) return `<p class="muted small">Aucune proposition pour le moment.</p>`;
  return `<div class="response-summary"><div class="small weight-800">${escapeHtml(title)}</div><div class="word-wall">${entries.map(e => `<span class="word-pill">${escapeHtml(e.value)} <small>×${e.count}</small></span>`).join('')}</div></div>`;
}
function hostQuestionContent(g) {
  const q = g.question, revealed = g.phase === 'review';
  if ((q.type || 'choice') === 'choice') return `<div class="host-grid-answers host-answers">${answerOptions(q, { revealed, counts: g.counts })}</div>${revealed ? `<div class="correct-line">✓ Bonne réponse : ${LETTERS[q.correctIndex]} · ${escapeHtml(q.choices[q.correctIndex])}</div>` : ''}`;
  if (q.type === 'truefalse') return `<div class="answer-grid host-answers"><div class="answer-card c1 ${revealed ? q.correctBoolean ? 'correct':'dim' : ''}">✓ Vrai${revealed ? `<span class="count">${g.counts?.[1] ?? 0}</span>`:''}</div><div class="answer-card c0 ${revealed ? !q.correctBoolean ? 'correct':'dim' : ''}">✕ Faux${revealed ? `<span class="count">${g.counts?.[0] ?? 0}</span>`:''}</div></div>${revealed ? `<div class="correct-line">Bonne réponse : ${q.correctBoolean ? 'Vrai' : 'Faux'}</div>`:''}`;
  if (q.type === 'fill') return `<div class="host-fill">${renderFill(q, { solutions: revealed })}</div>${revealed ? responseEntries(g.entries) : '<p class="muted small">Les élèves complètent les blancs sur leur appareil.</p>'}`;
  if (q.type === 'wordwall') return `<div class="card-muted"><strong>💬 Mur de mots · ${g.answeredCount} propositions</strong>${responseEntries(g.entries, 'Mots proposés en direct')}</div>`;
  if (q.type === 'slider') return `<div class="slider-preview"><span>${q.min} ${escapeHtml(q.unit || '')}</span><span>↔</span><span>${q.max} ${escapeHtml(q.unit || '')}</span></div>${revealed ? `<div class="correct-line">✓ Valeur attendue : ${q.target} ${escapeHtml(q.unit || '')} (± ${q.tolerance})</div>${responseEntries(g.entries, 'Valeurs choisies')}` : '<p class="muted small">Les élèves choisissent une valeur en déplaçant le curseur.</p>'}`;
  if (q.type === 'free') return revealed ? `${q.graded ? `<div class="correct-line">Réponses acceptées : ${(q.acceptedAnswers || []).map(escapeHtml).join(' · ')}</div>`:'<p class="muted small">Réponse ouverte, sans notation automatique.</p>'}${responseEntries(g.entries)}` : '<p class="muted small">Les élèves rédigent leurs réponses sur leur appareil. Elles apparaîtront lors de la correction.</p>';
  return '';
}
function playerQuestionContent(g, active) {
  const q = g.question, revealed = g.phase === 'review', answered = !!g.myAnswer;
  if ((q.type || 'choice') === 'choice') return `<div class="answer-grid">${answerOptions(q, { revealed, chosen: g.myAnswer?.index ?? null, active })}</div>`;
  if (q.type === 'truefalse') return `<div class="answer-grid">${[[true,'Vrai','c1','✓'],[false,'Faux','c0','✕']].map(([bool,label,cls,shape]) => `<button class="answer-card ${cls} ${revealed ? q.correctBoolean === bool ? 'correct':'dim' : ''} ${answered && g.myAnswer.bool === bool ? 'chosen' : ''}" ${active ? `data-action="answer-bool" data-bool="${bool}"`:'disabled'}><span class="shape">${shape}</span>${label}</button>`).join('')}</div>`;
  if (q.type === 'fill') return `<form id="fill-answer-form" class="text-entry-form"><div class="fill-sentence">${renderFill(q, { player:true, locked: !active, solutions: revealed && !!q.solutions, values: g.myAnswer?.values })}</div>${active ? '<button class="btn btn-primary btn-lg btn-wide" type="submit">Valider mes réponses ✓</button>' : ''}</form>`;
  if (q.type === 'wordwall' || q.type === 'free') return `<form id="${q.type}-answer-form" class="text-entry-form"><label class="weight-800" for="text-answer">${q.type === 'wordwall' ? 'Ton mot ou expression' : 'Ta réponse'}</label>${q.type === 'wordwall' ? `<input id="text-answer" maxlength="65" placeholder="Écris un mot…" required ${active ? '':'disabled'} value="${escapeHtml(g.myAnswer?.text || '')}">` : `<textarea id="text-answer" maxlength="280" rows="4" placeholder="Écris ta réponse ici…" required ${active ? '':'disabled'}>${escapeHtml(g.myAnswer?.text || '')}</textarea>`}${active ? '<button type="submit" class="btn btn-primary btn-lg btn-wide">Envoyer ma réponse ✓</button>' : ''}</form>`;
  if (q.type === 'slider') return `<form id="slider-answer-form" class="text-entry-form"><div class="slider-choice"><output id="slider-value">${g.myAnswer?.value ?? q.min} ${escapeHtml(q.unit || '')}</output><input id="slider-input" type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${g.myAnswer?.value ?? q.min}" ${active ? '':'disabled'}><div class="flex between"><span>${q.min} ${escapeHtml(q.unit || '')}</span><span>${q.max} ${escapeHtml(q.unit || '')}</span></div></div>${active ? '<button class="btn btn-primary btn-lg btn-wide" type="submit">Valider cette valeur ✓</button>':''}</form>`;
  return '';
}
function correctionText(q, answer) {
  if (q.type === 'choice' || !q.type) return q.choices?.[q.correctIndex] || '';
  if (q.type === 'truefalse') return q.correctBoolean ? 'Vrai' : 'Faux';
  if (q.type === 'fill') return (q.solutions || []).join(' · ');
  if (q.type === 'slider') return `${q.target} ${q.unit || ''} (± ${q.tolerance})`;
  if (q.type === 'free') return q.acceptedAnswers?.length ? q.acceptedAnswers.join(' · ') : 'Réponse ouverte';
  return 'Mur de mots collectif';
}
function playerReview(g) {
  const q = g.question, a = g.myAnswer;
  if (g.phase !== 'review') return a ? '<div class="review-state"><strong>✓ Réponse enregistrée</strong><p class="mb-0">Attends la correction du professeur.</p></div>' : '<p class="text-center stage-subtitle mt-3">Réponds avant la fin du chronomètre !</p>';
  const ungraded = q.graded === false;
  const heading = !a ? 'Temps écoulé !' : ungraded ? '✓ Merci pour ta contribution !' : a.correct ? '✓ Bonne réponse !' : a.points > 0 ? '✓ Réponse partiellement juste !' : 'Tu feras mieux à la prochaine !';
  const result = q.type === 'fill' && a ? `<div>${a.correctBlanks || 0} / ${q.blankCount} trou(s) correct(s)</div>` : '';
  const answer = q.type === 'wordwall' ? '' : `<div>${q.type === 'free' && ungraded ? 'Réponse libre non notée' : 'Réponse attendue : ' + escapeHtml(correctionText(q, a))}</div>`;
  return `<div class="review-state ${ungraded ? '' : a?.correct ? 'review-correct' : 'review-incorrect'}"><strong>${heading}</strong>${answer}${result}<div>${ungraded ? 'Sans points' : `+ ${a?.points || 0} points`}</div></div>${q.explanation ? `<div class="pill" style="white-space:normal;line-height:1.6">💡 ${escapeHtml(q.explanation)}</div>` : ''}<p class="text-center stage-subtitle mt-3">Attends la question suivante…</p>`;
}
function hostPage() {
  const g = state;
  if (!g) return `${header()}<main class="shell"><div class="card">Connexion à la partie…</div></main>`;
  let content;
  if (g.phase === 'lobby') {
    const url = getJoinUrl();
    content = `<div class="page-header"><div>${badge('● SALLE D’ATTENTE', 'green')}<h1 class="mt-2">Prêts à jouer ?</h1><p>${escapeHtml(g.title)} · ${escapeHtml(g.className||'')}</p></div><span class="stat-chip">${g.playerCount} / 45 joueurs</span></div>
    <div class="room-layout"><section class="card text-center"><p class="muted weight-800 mb-0">CODE DE LA PARTIE</p><div class="room-pin">${escapeHtml(g.code)}</div><div class="qr-box"><img src="/api/qr?url=${encodeURIComponent(url)}" alt="QR code permettant de rejoindre la partie"></div>
    <p class="muted small mt-2">Scanne le QR code ou ouvre le lien ci-dessous</p><div class="join-link">${escapeHtml(url)}</div><div class="host-controls" style="justify-content:center"><button class="btn btn-soft btn-sm" data-action="copy-code">Copier le code</button><button class="btn btn-soft btn-sm" data-action="copy-link">Copier le lien</button></div>
    <div class="field text-center mt-3"><label for="base-url">Adresse accessible aux élèves (si besoin)</label><input id="base-url" value="${escapeHtml(url.replace(/\/jouer\?code=.*/, ''))}" placeholder="http://192.168.x.x:3000"><div class="tiny-help">Sur un réseau local, remplace « localhost » par l’adresse IP de ton ordinateur.</div></div></section>
    <aside class="card"><div class="flex between center"><h3 class="mb-0">👥 Participants</h3><span class="stat-chip">${g.playerCount}</span></div><div class="line"></div>${playerChips(g.players)}<div class="line"></div><button class="btn btn-primary btn-lg btn-wide" data-action="advance" ${g.playerCount === 0 ? 'disabled' : ''}>▶ Démarrer la partie</button><p class="tiny muted text-center mt-2 mb-0">Les élèves verront la première question ensemble.</p></aside></div>`;
  } else if (g.phase === 'finished') {
    content = `<div class="page-header"><div>${badge('PARTIE TERMINÉE','green')}<h1 class="mt-2">Bravo à toute la classe ! 🏆</h1><p>${escapeHtml(g.title)}</p></div></div>
    <div class="room-layout"><section class="card"><h2>Classement final</h2>${rankingHtml(g.ranking)}<div class="host-controls"><button class="btn btn-primary" data-action="replay">↻ Rejouer ce quiz</button><button class="btn btn-soft" data-action="leave">← Mes quiz</button></div></section><aside class="card"><h3>🎉 Résumé de la partie</h3><div class="line"></div><p><strong>${g.playerCount}</strong> élèves ont participé.</p><p><strong>${g.total}</strong> questions ont été proposées.</p><p class="muted small">Les réponses et les scores sont enregistrés au fur et à mesure dans la base de données. Consulte l’onglet Résultats.</p></aside></div>`;
  } else {
    const revealed = g.phase === 'review';
    const q = g.question;
    content = `<div class="page-header"><div>${badge(revealed ? '✓ CORRECTION' : '● QUESTION EN COURS', revealed ? 'green' : 'orange')}<h1 class="mt-2">${escapeHtml(g.title)}</h1><p>Question ${g.index + 1} sur ${g.total}</p></div><span class="stat-chip">${g.answeredCount} / ${g.playerCount} réponses</span></div>
    <div class="room-layout"><section class="live-panel"><div class="flex between center"><span class="weight-800 muted">QUESTION ${g.index + 1}</span><span class="stat-chip" ${revealed ? 'hidden' : ''}>⏱ <span class="js-timer">${Math.max(0, Math.ceil((g.deadline - Date.now()) / 1000))}</span> s</span></div>
      <div class="host-question">${q.type === 'fill' ? 'Complète le texte à trous' : escapeHtml(q.question)}</div>${questionImage(q)}
      ${hostQuestionContent(g)}
      ${revealed && q.explanation ? `<p class="muted"><strong>Explication :</strong> ${escapeHtml(q.explanation)}</p>` : ''}
      <div class="host-controls"><button class="btn btn-primary btn-lg" data-action="advance">${revealed ? (g.index + 1 >= g.total ? '🏆 Afficher le classement final' : '→ Question suivante') : '✓ Afficher la correction'}</button></div>
    </section><aside class="card"><h3>${revealed ? '🏆 Classement provisoire' : '📈 Réponses reçues'}</h3><div class="line"></div>${revealed ? rankingHtml(g.ranking) : `<div class="text-center" style="padding:20px 0"><div style="font-size:3rem;font-family:Outfit;font-weight:900;color:#6658e3">${g.answeredCount}<span class="muted" style="font-size:1.5rem"> / ${g.playerCount}</span></div><p class="muted">réponses enregistrées</p></div>${playerChips(g.players)}`}</aside></div>`;
  }
  return `${header()}<main class="shell page-section">${content}</main>${footer()}`;
}
function questionImage(q) { return q.imageUrl && cleanUrl(q.imageUrl) ? `<img class="question-media" loading="lazy" alt="Illustration de la question" src="${cleanUrl(q.imageUrl)}">` : ''; }
function answerOptions(q, { revealed = false, counts = null, chosen = null, active = false } = {}) {
  return q.choices.map((choice, i) => {
    const css = `c${i} ${revealed ? (i === q.correctIndex ? 'correct' : 'dim') : ''} ${chosen === i ? 'chosen' : ''} ${!active && chosen != null && !revealed && i !== chosen ? 'disabled' : ''}`;
    const right = counts ? `<span class="count">${counts[i]} réponse${counts[i] > 1 ? 's' : ''}</span>` : '';
    const attrs = active ? `data-action="answer" data-index="${i}"` : 'disabled';
    return `<button class="answer-card ${css}" ${attrs} aria-label="Réponse ${LETTERS[i]} : ${escapeHtml(choice)}"><span class="shape">${ICONS[i]}</span><span class="ans-text">${escapeHtml(choice)}</span>${right}</button>`;
  }).join('');
}
function rankingHtml(ranking = []) {
  if (!ranking.length) return '<div class="empty-text">Aucun participant pour le moment.</div>';
  return `<div class="score-table">${ranking.map(p => `<div class="score-row"><span class="position">${p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : p.rank + '.'}</span><span>${escapeHtml(p.name)}</span><strong class="score">${p.score} pts</strong></div>`).join('')}</div>`;
}
function playerChips(players = []) {
  if (!players?.length) return '<div class="empty-text">En attente des joueurs…</div>';
  return `<div class="student-list">${players.map(p => `<span class="student-chip ${!p.connected ? 'offline' : ''} ${p.answered ? 'answered' : ''}"><span class="dot"></span>${escapeHtml(p.name)} ${p.answered ? '✓' : ''}</span>`).join('')}</div>`;
}
function playerPage() {
  const g = state;
  if (!g) return `${header(true)}<div class="centered-stage"><p>Connexion à la partie…</p></div>`;
  let body;
  if (g.phase === 'lobby') {
    body = `<div class="centered-stage"><div class="connected-bubble">🙌</div><span class="eyebrow green" style="justify-self:center">✓ Tu es connecté !</span><h1 class="stage-title mt-2">Ça va commencer !</h1><p class="stage-subtitle">Tu as rejoint <b>${escapeHtml(g.title)}</b>. Garde cette page ouverte, ton professeur va lancer la partie.</p><div class="pill-line"><span class="pill">Partie ${escapeHtml(g.code)}</span><span class="pill">👥 ${g.playerCount} joueurs</span></div><div class="wait-animation"><span></span><span></span><span></span></div></div>`;
  } else if (g.phase === 'finished') {
    const selfName = getSession()?.name;
    const selfRank = (g.ranking || []).find(p => p.name === selfName);
    body = `<div class="centered-stage" style="display:block;min-height:auto;padding:50px 0 30px"><div class="giant-emoji">🏆</div><h1 class="stage-title">Partie terminée !</h1><p class="stage-subtitle">Bravo pour ta participation !</p><div class="result-banner"><span>Ton score final</span><strong>${g.myScore ?? selfRank?.score ?? 0} points</strong><span>${selfRank ? `Tu es ${selfRank.rank}${selfRank.rank === 1 ? 'er' : 'e'} du classement` : ''}</span></div><div class="live-panel text-center"><h3>Classement final</h3>${rankingHtml(g.ranking)}</div><button class="btn btn-soft mt-3" data-action="leave">Quitter la partie</button></div>`;
  } else {
    const q = g.question;
    const revealed = g.phase === 'review';
    const answered = !!g.myAnswer;
    body = `<div class="question-counter"><span>Question ${g.index + 1} / ${g.total}</span>${revealed ? '<span class="pill">Correction ✓</span>' : `<span class="timer">⏱ <span class="js-timer">${Math.max(0, Math.ceil((g.deadline - Date.now()) / 1000))}</span> s</span>`}</div>
    ${!revealed ? `<div class="timer-bar"><div class="js-timer-fill" style="width:${Math.max(0, Math.min(100, 100 * (g.deadline - Date.now()) / (q.seconds * 1000)))}%"></div></div>` : ''}
    <h2 class="live-question">${q.type === 'fill' ? 'Complète le texte' : escapeHtml(q.question)}</h2>${questionImage(q)}
    ${playerQuestionContent(g, !revealed && !answered && Date.now() <= g.deadline)}
    ${playerReview(g)}`;
  }
  return `<div class="player-background">${header(true)}<main class="player-wrapper">${body}</main></div>`;
}
function render() {
  if (!app) return;
  if (view !== 'home' && view !== 'join' && view !== 'player' && authenticated !== true) { app.innerHTML = authenticated === null ? `${header()}<main class="shell page-section"><p>Vérification de l’accès professeur…</p></main>` : loginPage(); return; }
  app.innerHTML = view === 'home' ? homePage() : view === 'library' ? libraryPage() : view === 'editor' && draft ? editorPage() : view === 'classes' ? classesPage() : view === 'class-editor' && classDraft ? classEditorPage() : view === 'launch' ? launchPage() : view === 'history' ? historyPage() : view === 'report' ? reportPage() : view === 'join' ? joinPage() : view === 'host' ? hostPage() : view === 'player' ? playerPage() : homePage();
  document.body.style.background = view === 'player' ? '#17244a' : '#f6f8fe';
}

async function onAction(action, target) {
  if (action === 'nav-library') { view='library'; render(); return; }
  if (action === 'nav-classes') { view='classes'; render(); return; }
  if (action === 'nav-history') { view='history'; await loadHistory(); render(); return; }
  if (action === 'logout') { await fetch('/api/auth/logout',{method:'POST'});authenticated=false;clearSession();socket.disconnect();view='library';render();return; }
  if (action === 'new-class') { classDraft={name:'',students:[]};view='class-editor';render();return; }
  if (action === 'edit-class') {const c=classes.find(c=>c.id===target.dataset.id);if(!c)return;classDraft=structuredClone(c);view='class-editor';render();return;}
  if (action === 'archive-class') {if(!confirm('Archiver cette classe ? Les anciens résultats seront conservés.'))return;try{await request('/api/classes/'+encodeURIComponent(target.dataset.id),{method:'DELETE'});await refreshDashboard();view='classes';render();}catch(e){notify(e.message);}return;}
  if (action === 'confirm-launch') { const q=quizzes.find(q=>q.id===selectedQuizId);if(q&&selectedClassId)createRoom(q,selectedClassId);return;}
  if (action === 'view-report') {try{currentReport=await request('/api/history/'+encodeURIComponent(target.dataset.id));view='report';render();}catch(e){notify(e.message);}return;}
  if (action === 'export-csv') return exportReport();
  if (action === 'import-local') return importLocalQuizzes();
  const id = target.dataset.id;
  const qi = Number(target.dataset.q);
  if (action === 'new-quiz') return newDraft();
  if (action === 'edit-quiz') return editDraft(id);
  if (action === 'back-library') { view = 'library'; draft = null; render(); return; }
  if (action === 'add-question') { if (draft.questions.length >= 35) return notify('35 questions au maximum.'); draft.questions.push(blankQuestion()); render(); document.querySelector('.question-editor:last-child')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (action === 'remove-question') { if (draft.questions.length === 1) return notify('Le quiz doit contenir au moins une question.'); draft.questions.splice(qi, 1); render(); return; }
  if (action === 'move-up' || action === 'move-down') { const to = qi + (action === 'move-up' ? -1 : 1); if (to < 0 || to >= draft.questions.length) return; [draft.questions[qi], draft.questions[to]] = [draft.questions[to], draft.questions[qi]]; render(); return; }
  if (action === 'save-quiz') return saveDraft();
  if (action === 'duplicate-quiz') {const original=quizzes.find(q=>q.id===id);if(!original)return;const duplicate=structuredClone(original);duplicate.id='quiz-'+cryptoRandom();duplicate.title+=' (copie)';try{await request('/api/quizzes/'+duplicate.id,{method:'PUT',body:JSON.stringify(duplicate)});await refreshDashboard();render();notify('Quiz dupliqué ✓');}catch(e){notify(e.message);}return;}
  if (action === 'delete-quiz') {if(!confirm('Supprimer ce quiz de la bibliothèque en ligne ?'))return;try{await request('/api/quizzes/'+encodeURIComponent(id),{method:'DELETE'});await refreshDashboard();render();}catch(e){notify(e.message);}return;}
  if (action === 'launch') {selectedQuizId=id;selectedClassId=classes[0]?.id||'';view='launch';render();return;}
  if (action === 'advance') return socket.emit('host:advance', getSession(), handleAck);
  if (action === 'answer') return sendAnswer({ index: Number(target.dataset.index) });
  if (action === 'answer-bool') return sendAnswer({ bool: target.dataset.bool === 'true' });
  if (action === 'copy-code') return copy(state?.code || '');
  if (action === 'copy-link') return copy(getJoinUrl());
  if (action === 'replay') {const quiz=quizzes.find(q=>q.title===state.title);if(quiz){selectedQuizId=quiz.id;view='launch';render();}else notify('Quiz introuvable.');return;}
  if (action === 'leave') { clearSession(); location.href = view === 'host' ? '/prof' : '/jouer'; }
}
function validateLocalQuestion(q, i) {
  const prefix = `Question ${i + 1} : `;
  const type = q.type || 'choice';
  if (!q.question?.trim()) return prefix + 'écris un énoncé.';
  if (type === 'choice' && (!Array.isArray(q.choices) || q.choices.some(c => !c.trim()))) return prefix + 'complète les 4 réponses.';
  if (type === 'fill') {
    const matches = [...q.question.matchAll(/\[\[([^\[\]\r\n]{1,90})\]\]/g)];
    if (!matches.length || matches.length > 6 || matches.some(m => !m[1].split('|').every(x => x.trim()))) return prefix + 'ajoute 1 à 6 trous au format [[réponse]].';
  }
  if (type === 'slider') {
    const { min,max,step,target,tolerance } = q;
    if (![min,max,step,target,tolerance].every(Number.isFinite) || max <= min || step <= 0 || tolerance < 0 || target < min || target > max || Math.abs((target-min)/step-Math.round((target-min)/step))>1e-6 || (max-min)/step>10000) return prefix + 'vérifie le minimum, maximum, pas, cible et marge.';
  }
  if (q.imageUrl && !/^https:\/\//i.test(q.imageUrl)) return prefix + 'l’image doit utiliser HTTPS.';
  return '';
}
async function saveDraft() {
  if (!draft.title.trim()) return notify('Il manque le titre du quiz.');
  for (let i = 0; i < draft.questions.length; i++) {
    const error = validateLocalQuestion(draft.questions[i], i);
    if (error) return notify(error);
  }
  try {await request('/api/quizzes/'+encodeURIComponent(draft.id),{method:'PUT',body:JSON.stringify(draft)});await refreshDashboard();view='library';draft=null;render();scrollTo(0,0);notify('Quiz enregistré en ligne ✓');}catch(e){notify(e.message);}
}
function sendAnswer(payload) {
  if (busy) return;
  if (!socket.connected) return notify('Connexion au serveur interrompue.');
  busy = true;
  socket.emit('player:answer', payload, res => { busy = false; handleAck(res); });
}
function handleAck(res) { if (!res?.ok) notify(res?.error || 'Une erreur est survenue.'); }
function createRoom(quiz, classId) {
  if (!socket.connected) return notify('Connexion au serveur impossible. Vérifie ta connexion internet.');
  if (busy) return;
  busy = true;
  socket.emit('host:create', { quizId:quiz.id, classId }, res => {
    busy = false;
    if (!res?.ok) return handleAck(res);
    setSession({ role: 'host', code: res.code, token: res.token });
    history.replaceState({}, '', '/prof');
    view = 'host';
    if (state?.code !== res.code) render();
  });
}
async function copy(value) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
    else {
      const el = document.createElement('textarea'); el.value = value; el.style.position = 'fixed'; el.style.opacity = '0'; document.body.appendChild(el); el.select();
      if (!document.execCommand('copy')) throw new Error('Copie indisponible'); el.remove();
    }
    notify('Copié dans le presse-papiers ✓');
  } catch { notify('La copie automatique est indisponible. Sélectionne le texte pour le copier.'); }
}
async function request(url,options={}) {
 const res=await fetch(url,{credentials:'same-origin',...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});
 let data;try{data=await res.json();}catch{throw new Error('Réponse du serveur invalide.');}
 if(!res.ok) {if(res.status===401&&authenticated){authenticated=false;render();}throw new Error(data.error||'Erreur de connexion.');}
 return data;
}
async function refreshDashboard() {
 const [q,c]=await Promise.all([request('/api/quizzes'),request('/api/classes')]);quizzes=q;classes=c;
}
async function loadHistory(){historyItems=await request('/api/history'+(selectedClassId?'?classId='+encodeURIComponent(selectedClassId):''));}
async function importLocalQuizzes(){
 if(!localQuizzes.length)return notify('Aucun quiz local trouvé.');
 if(!confirm(`Importer ${localQuizzes.length} quiz locaux dans la bibliothèque en ligne ?`))return;
 let added=0;for(const q of localQuizzes){if(quizzes.some(remote=>remote.id===q.id))continue;try{await request('/api/quizzes/'+encodeURIComponent(q.id),{method:'PUT',body:JSON.stringify(q)});added++;}catch(e){notify(`Import interrompu : ${e.message}`);break;}}
 await refreshDashboard();render();notify(`${added} quiz importé(s).`);
}
function loadRoster(code){
 if(!/^\d{6}$/.test(code))return notify('Le code doit contenir exactement 6 chiffres.');
 if(!socket.connected)return notify('Connexion au serveur interrompue.');
 socket.emit('player:list',{code},res=>{
   if(!res?.ok)return notify(res?.error||'Partie introuvable.');
   joinCode=code;joinRoster=res;render();
 });
}
async function handleForm(ev) {
  if (['fill-answer-form','wordwall-answer-form','free-answer-form','slider-answer-form'].includes(ev.target.id)) {
    ev.preventDefault();
    if (ev.target.id === 'fill-answer-form') return sendAnswer({ values: [...ev.target.querySelectorAll('[data-blank]')].map(el => el.value.trim()) });
    if (ev.target.id === 'slider-answer-form') return sendAnswer({ value: Number(ev.target.querySelector('#slider-input')?.value) });
    return sendAnswer({ text: ev.target.querySelector('#text-answer')?.value.trim() || '' });
  }
  if(ev.target.id==='teacher-login-form') {ev.preventDefault();try{await request('/api/auth/login',{method:'POST',body:JSON.stringify({code:document.getElementById('teacher-code')?.value})});authenticated=true;socket.disconnect().connect();await refreshDashboard();view='library';render();notify('Espace professeur déverrouillé ✓');}catch(e){notify(e.message);}return;}
  if(ev.target.id==='class-form') {ev.preventDefault();const name=document.getElementById('class-name')?.value.trim(),text=document.getElementById('class-students')?.value||'';
    const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),students=[];
    for(let i=0;i<lines.length;i++){const parts=lines[i].split(';');if(parts.length!==2||!parts[0].trim()||!parts[1].trim())return notify(`Ligne ${i+1} : utilise Nom; Prénom.`);students.push({lastName:parts[0].trim(),firstName:parts[1].trim()});}
    try{await request('/api/classes',{method:'PUT',body:JSON.stringify({id:classDraft.id,name,students})});await refreshDashboard();view='classes';classDraft=null;render();notify('Classe enregistrée en ligne ✓');}catch(e){notify(e.message);}return;
  }
  if(ev.target.id==='join-code-form') {ev.preventDefault();return loadRoster(document.getElementById('join-code')?.value.trim());}
  if (ev.target.id !== 'join-form') return;
  ev.preventDefault();
  const code = joinCode;
  const studentId = document.getElementById('join-student')?.value;
  if (!/^\d{6}$/.test(code)) return notify('Code invalide.');
  if (!studentId) return notify('Sélectionne ton nom et prénom.');
  if (!socket.connected) return notify('Le serveur est injoignable. Réessaie dans un instant.');
  if (busy) return;
  busy = true;
  const submit = ev.target.querySelector('button[type=submit]');
  if (submit) { submit.disabled = true; submit.textContent = 'Connexion…'; }
  socket.emit('player:join', { code, studentId }, res => {
    busy = false;
    if (!res?.ok) { if (submit) { submit.disabled = false; submit.textContent = 'Rejoindre la partie →'; } loadRoster(code); return handleAck(res); }
    setSession({ role: 'player', code: res.code, token: res.token, name: res.name });
    history.replaceState({}, '', '/jouer?code=' + encodeURIComponent(code));
    view = 'player';
    render();
  });
}
function handleEditorInput(target) {
  if (!draft || !target.dataset.field && target.dataset.choice == null) return;
  if (target.dataset.q != null) {
    const q = draft.questions[Number(target.dataset.q)]; if (!q) return;
    if (target.dataset.choice != null) q.choices[Number(target.dataset.choice)] = target.value;
    else if (target.dataset.field === 'correctBoolean') q.correctBoolean = target.value === 'true';
    else if (['correctIndex','seconds','min','max','step','target','tolerance'].includes(target.dataset.field)) q[target.dataset.field] = Number(target.value);
    else if (target.dataset.field !== 'type') q[target.dataset.field] = target.value;
  } else if (target.dataset.field) draft[target.dataset.field] = target.value;
}
app.addEventListener('click', ev => {
  const goTarget = ev.target.closest('[data-go]');
  if (goTarget) { ev.preventDefault(); clearSession(); go(goTarget.dataset.go); return; }
  const target = ev.target.closest('[data-action]');
  if (!target || target.disabled) return;
  onAction(target.dataset.action, target);
});
app.addEventListener('submit', handleForm);
app.addEventListener('input', ev => {
  if (ev.target.id === 'slider-input') {
    const output = document.getElementById('slider-value');
    if (output) output.textContent = `${ev.target.value} ${state?.question?.unit || ''}`;
  }
  handleEditorInput(ev.target);
});
app.addEventListener('change', ev => {
  if (ev.target.id === 'launch-class') {selectedClassId=ev.target.value;render();return;}
  if (ev.target.id === 'history-class') {selectedClassId=ev.target.value;loadHistory().then(render).catch(e=>notify(e.message));return;}
  if (ev.target.dataset.field === 'type' && draft) {
    const qi = Number(ev.target.dataset.q), old = draft.questions[qi];
    const fresh = blankQuestion(ev.target.value);
    draft.questions[qi] = { ...fresh, question: old.question, seconds: old.seconds, explanation: old.explanation, imageUrl: old.imageUrl };
    render(); return;
  }
  if (ev.target.id === 'base-url') {
    const value = ev.target.value.trim().replace(/\/+$/, '');
    try { if (value) { const url = new URL(value); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); localStorage.setItem(BASE_KEY, value); } else localStorage.removeItem(BASE_KEY); }
    catch { return notify('Saisis une adresse valide, par exemple http://192.168.1.20:3000'); }
    render();
  }
});
window.addEventListener('popstate', () => { clearSession(); location.reload(); });
socket.on('game:state', next => {
  state = next;
  view = next.role === 'host' ? 'host' : 'player';
  render();
});
socket.on('game:expired', () => { clearSession(); notify('La partie a expiré. Relance une nouvelle partie.'); setTimeout(() => location.href = '/prof', 1500); });
socket.on('connect', () => {
  if(location.pathname==='/jouer'&&!getSession()?.token){const code=new URLSearchParams(location.search).get('code');if(code&&!joinRoster)loadRoster(code);}
  const stored = getSession();
  if (!stored || (stored.role === 'host' && location.pathname !== '/prof') || (stored.role === 'player' && location.pathname !== '/jouer')) return;
  if (stored.role === 'host') socket.emit('host:resume', stored, res => { if (!res?.ok) { clearSession(); view = 'library'; state = null; render(); } });
  else socket.emit('player:join', stored, res => { if (!res?.ok) { clearSession(); view = 'join'; state = null; render(); } });
});
socket.on('disconnect', () => { if (view === 'player' || view === 'host') notify('Connexion interrompue. Reconnexion automatique…'); });
setInterval(() => {
  if (!state || state.phase !== 'question') return;
  const ms = Math.max(0, state.deadline - Date.now());
  const countdown = app.querySelector('.js-timer');
  const fill = app.querySelector('.js-timer-fill');
  if (countdown) countdown.textContent = String(Math.ceil(ms / 1000));
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, 100 * ms / (state.question.seconds * 1000)))}%`;
}, 170);

(async()=>{
 try {const result=await request('/api/auth/me');authenticated=result.authenticated;if(authenticated)await refreshDashboard();}
 catch(e){authenticated=false;notify('Accès aux données indisponible : '+e.message);}
 render();
})();
