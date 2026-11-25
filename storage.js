'use strict';
// Les données de production résident dans PostgreSQL (ex. Neon).
// Le fichier JSON local est réservé au développement sur ordinateur.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const dbUrl = process.env.DATABASE_URL;
const localPath = path.join(__dirname, 'data', 'classequiz-local.json');
let pool;
let local = { quizzes: [], classes: [], sessions: [], participants: [], responses: [] };
let localWrite = Promise.resolve();
const id = () => crypto.randomUUID();
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
const cleanRoster = (items) => {
  if (!Array.isArray(items) || items.length > 45) throw new Error('Limite : 45 élèves par classe.');
  const result = items.map(s => ({ firstName: clean(s.firstName, 70), lastName: clean(s.lastName, 70) }));
  if (result.some(s => !s.firstName || !s.lastName)) throw new Error('Chaque élève doit avoir un prénom et un nom.');
  const keys = result.map(s => `${s.firstName} ${s.lastName}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());
  if (new Set(keys).size !== keys.length) throw new Error('Deux élèves portent le même nom et prénom dans cette liste.');
  return result;
};
const clone = value => JSON.parse(JSON.stringify(value));
function saveLocal() {
  // Sérialise les écritures locales pour éviter les collisions de fichiers temporaires.
  localWrite = localWrite.catch(() => {}).then(async () => {
    await fs.mkdir(path.dirname(localPath), { recursive: true });
    const temp = `${localPath}.tmp`;
    await fs.writeFile(temp, JSON.stringify(local, null, 2), { mode: 0o600 });
    await fs.rename(temp, localPath);
  });
  return localWrite;
}
async function init() {
  if (!dbUrl) {
    if (process.env.RENDER || process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL est obligatoire sur Render : aucun stockage temporaire de noms et résultats n’est autorisé.');
    try { local = { ...local, ...JSON.parse(await fs.readFile(localPath, 'utf8')) }; } catch (err) { if (err.code !== 'ENOENT') throw err; }
    return;
  }
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: dbUrl, max: 5, connectionTimeoutMillis: 15000, idleTimeoutMillis: 20000 });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cq_quizzes (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS cq_classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, archived BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS cq_students (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES cq_classes(id), first_name TEXT NOT NULL, last_name TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE);
    CREATE INDEX IF NOT EXISTS cq_students_class ON cq_students(class_id);
    CREATE TABLE IF NOT EXISTS cq_sessions (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES cq_classes(id), quiz_id TEXT, quiz_title TEXT NOT NULL, questions JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), finished_at TIMESTAMPTZ);
    CREATE TABLE IF NOT EXISTS cq_participants (session_id TEXT NOT NULL REFERENCES cq_sessions(id), student_id TEXT NOT NULL REFERENCES cq_students(id), PRIMARY KEY(session_id, student_id));
    CREATE TABLE IF NOT EXISTS cq_responses (session_id TEXT NOT NULL REFERENCES cq_sessions(id), student_id TEXT NOT NULL REFERENCES cq_students(id), question_index INTEGER NOT NULL, answer JSONB NOT NULL, points INTEGER NOT NULL DEFAULT 0, fraction REAL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(session_id, student_id, question_index));
    CREATE INDEX IF NOT EXISTS cq_sessions_class ON cq_sessions(class_id, created_at DESC);
  `);
}
async function listQuizzes() {
  if (!pool) return clone(local.quizzes);
  const { rows } = await pool.query('SELECT data FROM cq_quizzes ORDER BY updated_at DESC');
  return rows.map(r => r.data);
}
async function saveQuiz(quiz) {
  if (!pool) { local.quizzes = [quiz, ...local.quizzes.filter(q => q.id !== quiz.id)]; await saveLocal(); return quiz; }
  await pool.query('INSERT INTO cq_quizzes(id, data, updated_at) VALUES($1,$2,NOW()) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data, updated_at=NOW()', [quiz.id, JSON.stringify(quiz)]);
  return quiz;
}
async function deleteQuiz(quizId) {
  if (!pool) { local.quizzes = local.quizzes.filter(q => q.id !== quizId); await saveLocal(); return; }
  await pool.query('DELETE FROM cq_quizzes WHERE id=$1', [quizId]);
}
async function listClasses() {
  if (!pool) return clone(local.classes.filter(c => !c.archived).map(c => ({...c, students:c.students.filter(s => s.active)})));
  const { rows } = await pool.query(`SELECT c.id, c.name, COALESCE(json_agg(json_build_object('id',s.id,'firstName',s.first_name,'lastName',s.last_name) ORDER BY s.last_name,s.first_name) FILTER (WHERE s.id IS NOT NULL), '[]') AS students
    FROM cq_classes c LEFT JOIN cq_students s ON s.class_id=c.id AND s.active=TRUE WHERE c.archived=FALSE GROUP BY c.id,c.name ORDER BY c.name`);
  return rows;
}
async function saveClass(body) {
  const name = clean(body?.name, 80);
  if (!name) throw new Error('Donne un nom à la classe.');
  const roster = cleanRoster(body?.students || []);
  const classId = typeof body?.id === 'string' && /^[a-f0-9-]{36}$/.test(body.id) ? body.id : id();
  if (!pool) {
    let c = local.classes.find(c => c.id === classId);
    if (!c) { c = { id:classId, name, archived:false, students:[] }; local.classes.push(c); }
    c.name = name;
    const wanted = new Set();
    for (const entry of roster) {
      const key = `${entry.firstName.toLowerCase()}|${entry.lastName.toLowerCase()}`;
      let s = c.students.find(e => `${e.firstName.toLowerCase()}|${e.lastName.toLowerCase()}` === key);
      if (!s) { s = { ...entry, id:id() }; c.students.push(s); }
      s.active = true; wanted.add(s.id);
    }
    c.students.forEach(s => { if (!wanted.has(s.id)) s.active = false; });
    await saveLocal(); return classId;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (body?.id) {
      const old = await client.query('SELECT id FROM cq_classes WHERE id=$1 AND archived=FALSE', [classId]);
      if (!old.rowCount) throw new Error('Classe introuvable.');
      await client.query('UPDATE cq_classes SET name=$1 WHERE id=$2', [name,classId]);
    } else await client.query('INSERT INTO cq_classes(id,name) VALUES($1,$2)', [classId,name]);
    const existing = (await client.query('SELECT id,first_name,last_name FROM cq_students WHERE class_id=$1', [classId])).rows;
    const retained = [];
    for (const entry of roster) {
      const found = existing.find(s => s.first_name.toLowerCase() === entry.firstName.toLowerCase() && s.last_name.toLowerCase() === entry.lastName.toLowerCase());
      const studentId = found?.id || id(); retained.push(studentId);
      if (found) await client.query('UPDATE cq_students SET active=TRUE WHERE id=$1', [studentId]);
      else await client.query('INSERT INTO cq_students(id,class_id,first_name,last_name) VALUES($1,$2,$3,$4)', [studentId,classId,entry.firstName,entry.lastName]);
    }
    await client.query('UPDATE cq_students SET active=FALSE WHERE class_id=$1 AND NOT (id=ANY($2::text[]))', [classId,retained]);
    await client.query('COMMIT'); return classId;
  } catch(err) { await client.query('ROLLBACK'); throw err; } finally { client.release(); }
}
async function archiveClass(classId) {
  if (!pool) { const c=local.classes.find(c=>c.id===classId); if(c)c.archived=true;await saveLocal();return; }
  await pool.query('UPDATE cq_classes SET archived=TRUE WHERE id=$1', [classId]);
}
async function createSession({ classId, quizId, quizTitle, questions }) {
  const sessionId = id();
  if (!pool) { local.sessions.push({ id:sessionId, classId, quizId, quizTitle, questions, createdAt:new Date().toISOString(), finishedAt:null }); await saveLocal(); return sessionId; }
  await pool.query('INSERT INTO cq_sessions(id,class_id,quiz_id,quiz_title,questions) VALUES($1,$2,$3,$4,$5)', [sessionId,classId,quizId,quizTitle,JSON.stringify(questions)]);
  return sessionId;
}
async function joinSession(sessionId,studentId) {
  if (!pool) { if (!local.participants.some(p=>p.sessionId===sessionId&&p.studentId===studentId)) local.participants.push({sessionId,studentId});await saveLocal();return; }
  await pool.query('INSERT INTO cq_participants(session_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [sessionId,studentId]);
}
async function recordAnswer({sessionId,studentId,index,answer,points,fraction}) {
  if (!pool) { local.responses = local.responses.filter(r => !(r.sessionId===sessionId&&r.studentId===studentId&&r.index===index));local.responses.push({sessionId,studentId,index,answer,points,fraction,createdAt:new Date().toISOString()});await saveLocal();return; }
  await pool.query('INSERT INTO cq_responses(session_id,student_id,question_index,answer,points,fraction) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING', [sessionId,studentId,index,JSON.stringify(answer),points,fraction]);
}
async function finishSession(sessionId) {
  if (!pool) { const s=local.sessions.find(s=>s.id===sessionId); if(s)s.finishedAt=new Date().toISOString();await saveLocal();return; }
  await pool.query('UPDATE cq_sessions SET finished_at=COALESCE(finished_at,NOW()) WHERE id=$1', [sessionId]);
}
async function listHistory(classId) {
  if (!pool) {
    const sessions = local.sessions.filter(s=>!classId||s.classId===classId).slice(-100).reverse();
    return sessions.map(s => { const ps=local.participants.filter(p=>p.sessionId===s.id);return {id:s.id,classId:s.classId,className:local.classes.find(c=>c.id===s.classId)?.name||'',quizTitle:s.quizTitle,createdAt:s.createdAt,finishedAt:s.finishedAt,participants:ps.length,questionCount:s.questions.length}; });
  }
  const { rows } = await pool.query(`SELECT s.id, s.class_id AS "classId", c.name AS "className", s.quiz_title AS "quizTitle", s.created_at AS "createdAt", s.finished_at AS "finishedAt", jsonb_array_length(s.questions) AS "questionCount", COUNT(p.student_id)::int AS participants
  FROM cq_sessions s JOIN cq_classes c ON c.id=s.class_id LEFT JOIN cq_participants p ON p.session_id=s.id WHERE ($1::text IS NULL OR s.class_id=$1) GROUP BY s.id,c.name ORDER BY s.created_at DESC LIMIT 100`, [classId || null]);
  return rows;
}
async function report(sessionId) {
  if (!pool) {
    const session=local.sessions.find(s=>s.id===sessionId); if(!session)return null;
    const c=local.classes.find(c=>c.id===session.classId);
    const participants=local.participants.filter(p=>p.sessionId===sessionId).map(p=>{
      const student=c?.students.find(s=>s.id===p.studentId);
      const answers=local.responses.filter(r=>r.sessionId===sessionId&&r.studentId===p.studentId);
      return {studentId:p.studentId,firstName:student?.firstName||'',lastName:student?.lastName||'',score:answers.reduce((a,r)=>a+r.points,0),answered:answers.length,answers:answers.map(a=>({index:a.index,answer:a.answer,points:a.points,fraction:a.fraction}))};
    });
    return {...clone(session),className:c?.name||'',participants};
  }
  const session=(await pool.query(`SELECT s.id,s.class_id AS "classId",c.name AS "className",s.quiz_title AS "quizTitle",s.questions,s.created_at AS "createdAt",s.finished_at AS "finishedAt" FROM cq_sessions s JOIN cq_classes c ON c.id=s.class_id WHERE s.id=$1`,[sessionId])).rows[0];
  if(!session)return null;
  const {rows}=await pool.query(`SELECT p.student_id AS "studentId",st.first_name AS "firstName",st.last_name AS "lastName",COALESCE(SUM(r.points),0)::int AS score,COUNT(r.question_index)::int AS answered,
    COALESCE(jsonb_agg(jsonb_build_object('index',r.question_index,'answer',r.answer,'points',r.points,'fraction',r.fraction) ORDER BY r.question_index) FILTER (WHERE r.question_index IS NOT NULL),'[]') AS answers
    FROM cq_participants p JOIN cq_students st ON st.id=p.student_id LEFT JOIN cq_responses r ON r.session_id=p.session_id AND r.student_id=p.student_id WHERE p.session_id=$1 GROUP BY p.student_id,st.first_name,st.last_name ORDER BY st.last_name,st.first_name`,[sessionId]);
  return {...session,participants:rows};
}
module.exports={ init, listQuizzes, saveQuiz, deleteQuiz, listClasses, saveClass, archiveClass, createSession, joinSession, recordAnswer, finishSession, listHistory, report, cleanRoster, isPostgres:()=>!!pool };
