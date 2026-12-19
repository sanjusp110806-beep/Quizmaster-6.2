import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, hashToken, initializeDatabase, recalcQuizTotalMarks, verifyPassword } from './server/db.ts';

interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: 'student' | 'teacher';
  usn: string;
  department: string;
  semester: number;
  createdAt: string;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
  tokenHash?: string;
}

initializeDatabase();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers for iframe-safe modern web apps
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function toPublicUser(row: Record<string, unknown>): AuthUser {
  return {
    id: Number(row.id),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    role: row.role === 'teacher' ? 'teacher' : 'student',
    usn: String(row.usn ?? ''),
    department: String(row.department ?? 'CSE'),
    semester: Number(row.semester ?? 1),
    createdAt: String(row.created_at ?? ''),
  };
}

function issueSession(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt);
  return token;
}

function getBearerUser(req: Request): { user: AuthUser; tokenHash: string } | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const rawToken = header.slice(7).trim();
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.usn, u.department, u.semester, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);
  if (!row) return null;
  if (Date.parse(String(row.expires_at)) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { user: toPublicUser(row), tokenHash };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getBearerUser(req);
  if (!session) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.user = session.user;
  req.tokenHash = session.tokenHash;
  next();
}

function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'teacher') {
      res.status(403).json({ error: 'Only faculty/admin accounts can perform this action.' });
      return;
    }
    next();
  });
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function parsePositiveInt(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// ---------- Auth & First-Run Teacher Setup ----------

app.get('/api/auth/setup-status', (_req, res) => {
  const teacherRow = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'teacher'").get();
  const hasTeacher = Number(teacherRow?.cnt ?? 0) > 0;
  res.json({
    teacherClaimed: hasTeacher,
    envTeacherConfigured: Boolean(process.env.TEACHER_ACCESS_CODE?.trim()),
    demoStudentPasswordConfigured: Boolean(process.env.DEMO_STUDENT_PASSWORD?.trim()),
  });
});

app.post('/api/auth/claim-teacher', (req, res) => {
  if (process.env.TEACHER_ACCESS_CODE?.trim()) {
    res.status(409).json({ error: 'Teacher account is managed by server environment settings.' });
    return;
  }
  const existing = db.prepare("SELECT id FROM users WHERE role = 'teacher' LIMIT 1").get();
  if (existing) {
    res.status(409).json({ error: 'A faculty admin account has already been configured. Please sign in.' });
    return;
  }
  const fullName = String(req.body?.fullName ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const department = String(req.body?.department ?? 'CSE').trim() || 'CSE';
  const facultyId = String(req.body?.usn ?? 'FAC-AMC-01').trim() || 'FAC-AMC-01';

  if (fullName.length < 2 || !email.includes('@') || password.length < 6) {
    res.status(400).json({ error: 'Enter a valid name, email address, and password (minimum 6 characters).' });
    return;
  }

  try {
    const info = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role, usn, department, semester)
         VALUES (?, ?, ?, 'teacher', ?, ?, 0)`
      )
      .run(fullName, email, hashPassword(password), facultyId, department);
    const userId = Number(info.lastInsertRowid);
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = issueSession(userId);
    res.status(201).json({ token, user: userRow ? toPublicUser(userRow) : null });
  } catch {
    res.status(409).json({ error: 'That email address is already registered.' });
  }
});

app.post('/api/auth/register', (req, res) => {
  const fullName = String(req.body?.fullName ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const usn = String(req.body?.usn ?? '').trim().toUpperCase();
  const department = String(req.body?.department ?? 'CSE').trim() || 'CSE';
  const semesterRaw = Number(req.body?.semester ?? 1);
  const semester = Number.isInteger(semesterRaw) && semesterRaw >= 1 && semesterRaw <= 8 ? semesterRaw : 1;

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }
  if (!usn) {
    res.status(400).json({ error: 'Please enter your AMC Engineering College USN (e.g., 1AM24CS001).' });
    return;
  }

  try {
    const info = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role, usn, department, semester)
         VALUES (?, ?, ?, 'student', ?, ?, ?)`
      )
      .run(fullName, email, hashPassword(password), usn, department, semester);
    const userId = Number(info.lastInsertRowid);
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = issueSession(userId);
    res.status(201).json({ token, user: userRow ? toPublicUser(userRow) : null });
  } catch {
    res.status(409).json({ error: 'An account with this email address already exists.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const expectedRole = req.body?.expectedRole === 'teacher' ? 'teacher' : req.body?.expectedRole === 'student' ? 'student' : null;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  const actualRole = userRow.role === 'teacher' ? 'teacher' : 'student';
  const envTeacherCode = process.env.TEACHER_ACCESS_CODE?.trim();
  const matchesHash = verifyPassword(password, String(userRow.password_hash ?? ''));
  const matchesEnvOverride = actualRole === 'teacher' && Boolean(envTeacherCode) && password === envTeacherCode;

  if (!matchesHash && !matchesEnvOverride) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  if (expectedRole && actualRole !== expectedRole) {
    res.status(403).json({
      error: expectedRole === 'teacher' ? 'This account is registered as a student. Use the Student login.' : 'This account is a faculty account. Use the Teacher Portal.',
    });
    return;
  }

  const token = issueSession(Number(userRow.id));
  res.json({ token, user: toPublicUser(userRow) });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.tokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.tokenHash);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const fullName = String(req.body?.fullName ?? req.user!.fullName).trim();
  const department = String(req.body?.department ?? req.user!.department).trim() || req.user!.department;
  const usn = String(req.body?.usn ?? req.user!.usn).trim().toUpperCase();
  const semesterRaw = Number(req.body?.semester ?? req.user!.semester);
  const semester = req.user!.role === 'teacher' ? 0 : Number.isInteger(semesterRaw) && semesterRaw >= 1 && semesterRaw <= 8 ? semesterRaw : req.user!.semester;

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }

  db.prepare('UPDATE users SET full_name = ?, department = ?, usn = ?, semester = ? WHERE id = ?').run(
    fullName,
    department,
    usn,
    semester,
    userId
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.json({ user: updated ? toPublicUser(updated) : req.user });
});

// ---------- Public Overview & Catalog ----------

app.get('/api/overview', (_req, res) => {
  const subjectsCount = Number(db.prepare('SELECT COUNT(*) as c FROM subjects').get()?.c ?? 0);
  const quizzesCount = Number(db.prepare('SELECT COUNT(*) as c FROM quizzes WHERE is_published = 1').get()?.c ?? 0);
  const questionsCount = Number(db.prepare('SELECT COUNT(*) as c FROM questions').get()?.c ?? 0);
  const studentsCount = Number(db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get()?.c ?? 0);
  const attemptsCount = Number(db.prepare('SELECT COUNT(*) as c FROM results').get()?.c ?? 0);

  const subjects = db
    .prepare(
      `SELECT s.id, s.code, s.name, s.department, s.description, s.accent_hex as accentHex,
              COUNT(DISTINCT q.id) as quizCount,
              COUNT(qs.id) as questionCount
       FROM subjects s
       LEFT JOIN quizzes q ON q.subject_id = s.id AND q.is_published = 1
       LEFT JOIN questions qs ON qs.quiz_id = q.id
       GROUP BY s.id
       ORDER BY s.id ASC`
    )
    .all();

  const topScholars = db
    .prepare(
      `SELECT u.id, u.full_name as fullName, u.usn, u.department, u.semester,
              COUNT(r.id) as attempts,
              SUM(r.score) as totalScore,
              ROUND(AVG(r.percentage), 1) as avgPercentage,
              MIN(r.time_taken_seconds) as bestTimeSeconds
       FROM results r
       JOIN users u ON u.id = r.user_id
       WHERE u.role = 'student' AND r.mode = 'exam'
       GROUP BY u.id
       ORDER BY totalScore DESC, avgPercentage DESC, bestTimeSeconds ASC
       LIMIT 5`
    )
    .all();

  res.json({
    stats: { subjectsCount, quizzesCount, questionsCount, studentsCount, attemptsCount },
    subjects,
    topScholars,
  });
});

app.get('/api/subjects', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT s.id, s.code, s.name, s.department, s.description, s.accent_hex as accentHex,
              COUNT(DISTINCT q.id) as quizCount,
              COUNT(DISTINCT qs.id) as questionCount
       FROM subjects s
       LEFT JOIN quizzes q ON q.subject_id = s.id
       LEFT JOIN questions qs ON qs.quiz_id = q.id
       GROUP BY s.id
       ORDER BY s.name ASC`
    )
    .all();
  res.json({ subjects: rows });
});

app.post('/api/subjects', requireTeacher, (req, res) => {
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const name = String(req.body?.name ?? '').trim();
  const department = String(req.body?.department ?? 'Computer Science').trim() || 'Computer Science';
  const description = String(req.body?.description ?? '').trim();
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(String(req.body?.accentHex ?? '')) ? String(req.body.accentHex) : '#2563EB';

  if (!code || !name) {
    res.status(400).json({ error: 'Subject code and name are required.' });
    return;
  }

  try {
    const info = db
      .prepare('INSERT INTO subjects (code, name, department, description, accent_hex) VALUES (?, ?, ?, ?, ?)')
      .run(code, name, department, description, accentHex);
    res.status(201).json({
      subject: { id: Number(info.lastInsertRowid), code, name, department, description, accentHex, quizCount: 0, questionCount: 0 },
    });
  } catch {
    res.status(409).json({ error: 'A subject with that course code already exists.' });
  }
});

app.put('/api/subjects/:id', requireTeacher, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid subject ID.' });
    return;
  }
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const name = String(req.body?.name ?? '').trim();
  const department = String(req.body?.department ?? 'Computer Science').trim();
  const description = String(req.body?.description ?? '').trim();
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(String(req.body?.accentHex ?? '')) ? String(req.body.accentHex) : '#2563EB';

  if (!code || !name) {
    res.status(400).json({ error: 'Subject code and name are required.' });
    return;
  }

  try {
    const result = db
      .prepare('UPDATE subjects SET code = ?, name = ?, department = ?, description = ?, accent_hex = ? WHERE id = ?')
      .run(code, name, department, description, accentHex, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    res.json({ subject: { id, code, name, department, description, accentHex } });
  } catch {
    res.status(409).json({ error: 'Another subject already uses that course code.' });
  }
});

app.delete('/api/subjects/:id', requireTeacher, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid subject ID.' });
    return;
  }
  const result = db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Subject not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Quizzes ----------

app.get('/api/quizzes', (req, res) => {
  const session = getBearerUser(req);
  const isTeacher = session?.user.role === 'teacher';
  const subjectId = req.query.subjectId ? parsePositiveInt(req.query.subjectId) : null;
  const difficulty = typeof req.query.difficulty === 'string' && ['Foundation', 'Intermediate', 'Advanced'].includes(req.query.difficulty)
    ? req.query.difficulty
    : null;

  const clauses: string[] = [];
  const params: unknown[] = [];

  if (!isTeacher) {
    clauses.push('q.is_published = 1');
  }
  if (subjectId) {
    clauses.push('q.subject_id = ?');
    params.push(subjectId);
  }
  if (difficulty) {
    clauses.push('q.difficulty = ?');
    params.push(difficulty);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const quizzes = db
    .prepare(
      `SELECT q.id, q.subject_id as subjectId, s.code as subjectCode, s.name as subjectName, s.accent_hex as accentHex,
              q.title, q.description, q.difficulty, q.duration_minutes as durationMinutes,
              q.total_marks as totalMarks, q.passing_percentage as passingPercentage,
              q.is_published as isPublished, q.created_at as createdAt,
              (SELECT COUNT(*) FROM questions qs WHERE qs.quiz_id = q.id) as questionCount,
              (SELECT COUNT(*) FROM results r WHERE r.quiz_id = q.id) as attemptCount,
              (SELECT ROUND(AVG(r.percentage), 1) FROM results r WHERE r.quiz_id = q.id) as avgScorePct
       FROM quizzes q
       JOIN subjects s ON s.id = q.subject_id
       ${whereSql}
       ORDER BY q.id ASC`
    )
    .all(...params);

  res.json({
    quizzes: quizzes.map((q) => ({
      ...q,
      isPublished: Number(q.isPublished) === 1,
      avgScorePct: q.avgScorePct === null ? null : Number(q.avgScorePct),
    })),
  });
});

app.get('/api/quizzes/:id/start', requireAuth, (req: AuthedRequest, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    res.status(400).json({ error: 'Invalid quiz ID.' });
    return;
  }

  const quizRow = db
    .prepare(
      `SELECT q.id, q.subject_id as subjectId, s.code as subjectCode, s.name as subjectName,
              q.title, q.description, q.difficulty, q.duration_minutes as durationMinutes,
              q.total_marks as totalMarks, q.passing_percentage as passingPercentage, q.is_published as isPublished
       FROM quizzes q
       JOIN subjects s ON s.id = q.subject_id
       WHERE q.id = ?`
    )
    .get(quizId);

  if (!quizRow || (Number(quizRow.isPublished) !== 1 && req.user!.role !== 'teacher')) {
    res.status(404).json({ error: 'Quiz not found or not currently published.' });
    return;
  }

  const questionsRaw = db
    .prepare('SELECT id, question_text as text, marks, sort_order as sortOrder FROM questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC')
    .all(quizId);

  if (questionsRaw.length === 0) {
    res.status(400).json({ error: 'This quiz does not have any questions yet.' });
    return;
  }

  const questions = questionsRaw.map((q) => {
    const options = db
      .prepare('SELECT id, option_text as text FROM options WHERE question_id = ? ORDER BY id ASC')
      .all(Number(q.id));
    return { id: Number(q.id), text: String(q.text), marks: Number(q.marks), options };
  });

  res.json({
    quiz: {
      ...quizRow,
      isPublished: Number(quizRow.isPublished) === 1,
      questions,
    },
  });
});

app.post('/api/quizzes/:id/submit', requireAuth, (req: AuthedRequest, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    res.status(400).json({ error: 'Invalid quiz ID.' });
    return;
  }
  const quizRow = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quizId);
  if (!quizRow) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }

  const rawAnswers = req.body?.answers && typeof req.body.answers === 'object' ? (req.body.answers as Record<string, unknown>) : {};
  const rawFlags = Array.isArray(req.body?.flaggedQuestionIds) ? (req.body.flaggedQuestionIds as unknown[]).map((v) => Number(v)) : [];
  const flagSet = new Set(rawFlags.filter((n) => Number.isInteger(n)));
  const mode = req.body?.mode === 'practice' ? 'practice' : 'exam';
  const autoSubmitted = Boolean(req.body?.autoSubmitted) ? 1 : 0;
  const maxDuration = Number(quizRow.duration_minutes) * 60;
  const timeTakenSeconds = Math.max(1, Math.min(maxDuration + 10, Math.round(Number(req.body?.timeTakenSeconds ?? 0))));

  const questions = db
    .prepare('SELECT id, marks FROM questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC')
    .all(quizId);

  if (questions.length === 0) {
    res.status(400).json({ error: 'Quiz contains no gradable questions.' });
    return;
  }

  let totalMarks = 0;
  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const historyRows: { questionId: number; selectedOptionId: number | null; isCorrect: number; flagged: number }[] = [];

  for (const q of questions) {
    const qId = Number(q.id);
    const marks = Number(q.marks);
    totalMarks += marks;
    const rawPick = rawAnswers[String(qId)];
    const selectedOptionId = rawPick !== undefined && rawPick !== null ? parsePositiveInt(rawPick) : null;

    if (!selectedOptionId) {
      unansweredCount += 1;
      historyRows.push({ questionId: qId, selectedOptionId: null, isCorrect: 0, flagged: flagSet.has(qId) ? 1 : 0 });
      continue;
    }

    const optRow = db
      .prepare('SELECT id, is_correct FROM options WHERE id = ? AND question_id = ?')
      .get(selectedOptionId, qId);

    if (!optRow) {
      unansweredCount += 1;
      historyRows.push({ questionId: qId, selectedOptionId: null, isCorrect: 0, flagged: flagSet.has(qId) ? 1 : 0 });
      continue;
    }

    const isCorrect = Number(optRow.is_correct) === 1 ? 1 : 0;
    if (isCorrect) {
      score += marks;
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
    historyRows.push({ questionId: qId, selectedOptionId, isCorrect, flagged: flagSet.has(qId) ? 1 : 0 });
  }

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 1000) / 10 : 0;
  const passed = percentage >= Number(quizRow.passing_percentage) ? 1 : 0;
  const certCode = passed ? `AMC-QM-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : null;

  const info = db
    .prepare(
      `INSERT INTO results (user_id, quiz_id, score, total_marks, percentage, correct_count, wrong_count, unanswered_count, time_taken_seconds, mode, passed, auto_submitted, certificate_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      quizId,
      score,
      totalMarks,
      percentage,
      correctCount,
      wrongCount,
      unansweredCount,
      timeTakenSeconds,
      mode,
      passed,
      autoSubmitted,
      certCode
    );

  const resultId = Number(info.lastInsertRowid);
  const insertHist = db.prepare(
    `INSERT INTO quiz_history (result_id, user_id, quiz_id, question_id, selected_option_id, is_correct, flagged)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const h of historyRows) {
    insertHist.run(resultId, req.user!.id, quizId, h.questionId, h.selectedOptionId, h.isCorrect, h.flagged);
  }

  res.status(201).json({ resultId, score, totalMarks, percentage, passed: passed === 1, certificateCode: certCode });
});

app.get('/api/quizzes/:id/manage', requireTeacher, (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    res.status(400).json({ error: 'Invalid quiz ID.' });
    return;
  }
  const quizRow = db
    .prepare(
      `SELECT q.id, q.subject_id as subjectId, s.code as subjectCode, s.name as subjectName,
              q.title, q.description, q.difficulty, q.duration_minutes as durationMinutes,
              q.total_marks as totalMarks, q.passing_percentage as passingPercentage, q.is_published as isPublished
       FROM quizzes q
       JOIN subjects s ON s.id = q.subject_id
       WHERE q.id = ?`
    )
    .get(quizId);

  if (!quizRow) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }

  const qRows = db
    .prepare('SELECT id, question_text as text, marks, explanation, sort_order as sortOrder FROM questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC')
    .all(quizId);

  const questions = qRows.map((q) => {
    const opts = db
      .prepare('SELECT id, option_text as text, is_correct as isCorrect FROM options WHERE question_id = ? ORDER BY id ASC')
      .all(Number(q.id));
    return {
      id: Number(q.id),
      text: String(q.text),
      marks: Number(q.marks),
      explanation: String(q.explanation ?? ''),
      sortOrder: Number(q.sortOrder),
      options: opts.map((o) => ({ id: Number(o.id), text: String(o.text), isCorrect: Number(o.isCorrect) === 1 })),
    };
  });

  res.json({ quiz: { ...quizRow, isPublished: Number(quizRow.isPublished) === 1, questions } });
});

app.post('/api/quizzes', requireTeacher, (req: AuthedRequest, res) => {
  const subjectId = parsePositiveInt(req.body?.subjectId);
  const title = String(req.body?.title ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const difficulty = ['Foundation', 'Intermediate', 'Advanced'].includes(req.body?.difficulty) ? req.body.difficulty : 'Foundation';
  const durationMinutes = Math.max(1, Math.min(180, Math.round(Number(req.body?.durationMinutes ?? 10))));
  const passingPercentage = Math.max(10, Math.min(100, Math.round(Number(req.body?.passingPercentage ?? 50))));
  const isPublished = req.body?.isPublished === false ? 0 : 1;

  if (!subjectId || title.length < 3) {
    res.status(400).json({ error: 'Select a subject and enter a quiz title (at least 3 characters).' });
    return;
  }

  const subjectExists = db.prepare('SELECT id FROM subjects WHERE id = ?').get(subjectId);
  if (!subjectExists) {
    res.status(404).json({ error: 'Selected subject does not exist.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO quizzes (subject_id, title, description, difficulty, duration_minutes, total_marks, passing_percentage, is_published, created_by)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .run(subjectId, title, description, difficulty, durationMinutes, passingPercentage, isPublished, req.user!.id);

  res.status(201).json({ quizId: Number(info.lastInsertRowid) });
});

app.put('/api/quizzes/:id', requireTeacher, (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  const subjectId = parsePositiveInt(req.body?.subjectId);
  const title = String(req.body?.title ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const difficulty = ['Foundation', 'Intermediate', 'Advanced'].includes(req.body?.difficulty) ? req.body.difficulty : 'Foundation';
  const durationMinutes = Math.max(1, Math.min(180, Math.round(Number(req.body?.durationMinutes ?? 10))));
  const passingPercentage = Math.max(10, Math.min(100, Math.round(Number(req.body?.passingPercentage ?? 50))));
  const isPublished = req.body?.isPublished === false ? 0 : 1;

  if (!quizId || !subjectId || title.length < 3) {
    res.status(400).json({ error: 'Valid quiz details are required.' });
    return;
  }

  const result = db
    .prepare(
      `UPDATE quizzes SET subject_id = ?, title = ?, description = ?, difficulty = ?, duration_minutes = ?, passing_percentage = ?, is_published = ?
       WHERE id = ?`
    )
    .run(subjectId, title, description, difficulty, durationMinutes, passingPercentage, isPublished, quizId);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/quizzes/:id', requireTeacher, (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  if (!quizId) {
    res.status(400).json({ error: 'Invalid quiz ID.' });
    return;
  }
  const result = db.prepare('DELETE FROM quizzes WHERE id = ?').run(quizId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/quizzes/:id/questions', requireTeacher, (req, res) => {
  const quizId = parsePositiveInt(req.params.id);
  const text = String(req.body?.text ?? '').trim();
  const marks = Math.max(1, Math.min(20, Math.round(Number(req.body?.marks ?? 2))));
  const explanation = String(req.body?.explanation ?? '').trim();
  const options = Array.isArray(req.body?.options) ? req.body.options : [];
  const correctIndex = Number(req.body?.correctIndex);

  if (!quizId || text.length < 5 || options.length !== 4 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    res.status(400).json({ error: 'Provide the question text, exactly 4 options, and select the correct answer.' });
    return;
  }

  const cleanOptions = options.map((opt: unknown) => String(opt ?? '').trim());
  if (cleanOptions.some((o: string) => o.length === 0)) {
    res.status(400).json({ error: 'All four answer options must be non-empty.' });
    return;
  }

  const quizRow = db.prepare('SELECT id FROM quizzes WHERE id = ?').get(quizId);
  if (!quizRow) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }

  const maxSortRow = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM questions WHERE quiz_id = ?').get(quizId);
  const nextSort = Number(maxSortRow?.m ?? 0) + 1;

  const qInfo = db
    .prepare('INSERT INTO questions (quiz_id, question_text, marks, explanation, sort_order) VALUES (?, ?, ?, ?, ?)')
    .run(quizId, text, marks, explanation, nextSort);
  const questionId = Number(qInfo.lastInsertRowid);

  const insertOpt = db.prepare('INSERT INTO options (question_id, option_text, is_correct) VALUES (?, ?, ?)');
  cleanOptions.forEach((optText: string, idx: number) => {
    insertOpt.run(questionId, optText, idx === correctIndex ? 1 : 0);
  });

  recalcQuizTotalMarks(quizId);
  res.status(201).json({ questionId });
});

app.put('/api/questions/:questionId', requireTeacher, (req, res) => {
  const questionId = parsePositiveInt(req.params.questionId);
  const text = String(req.body?.text ?? '').trim();
  const marks = Math.max(1, Math.min(20, Math.round(Number(req.body?.marks ?? 2))));
  const explanation = String(req.body?.explanation ?? '').trim();
  const options = Array.isArray(req.body?.options) ? req.body.options : [];
  const correctIndex = Number(req.body?.correctIndex);

  if (!questionId || text.length < 5 || options.length !== 4 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    res.status(400).json({ error: 'Provide the question text, exactly 4 options, and select the correct answer.' });
    return;
  }
  const cleanOptions = options.map((opt: unknown) => String(opt ?? '').trim());
  if (cleanOptions.some((o: string) => o.length === 0)) {
    res.status(400).json({ error: 'All four answer options must be non-empty.' });
    return;
  }

  const qRow = db.prepare('SELECT quiz_id FROM questions WHERE id = ?').get(questionId);
  if (!qRow) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  const quizId = Number(qRow.quiz_id);

  db.prepare('UPDATE questions SET question_text = ?, marks = ?, explanation = ? WHERE id = ?').run(text, marks, explanation, questionId);
  db.prepare('DELETE FROM options WHERE question_id = ?').run(questionId);

  const insertOpt = db.prepare('INSERT INTO options (question_id, option_text, is_correct) VALUES (?, ?, ?)');
  cleanOptions.forEach((optText: string, idx: number) => {
    insertOpt.run(questionId, optText, idx === correctIndex ? 1 : 0);
  });

  recalcQuizTotalMarks(quizId);
  res.json({ ok: true });
});

app.delete('/api/questions/:questionId', requireTeacher, (req, res) => {
  const questionId = parsePositiveInt(req.params.questionId);
  if (!questionId) {
    res.status(400).json({ error: 'Invalid question ID.' });
    return;
  }
  const qRow = db.prepare('SELECT quiz_id FROM questions WHERE id = ?').get(questionId);
  if (!qRow) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  db.prepare('DELETE FROM questions WHERE id = ?').run(questionId);
  recalcQuizTotalMarks(Number(qRow.quiz_id));
  res.json({ ok: true });
});

// ---------- Results & History (Ownership Enforced) ----------

app.get('/api/results/my', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const attempts = db
    .prepare(
      `SELECT r.id, r.quiz_id as quizId, q.title as quizTitle, q.difficulty,
              s.id as subjectId, s.code as subjectCode, s.name as subjectName, s.accent_hex as accentHex,
              r.score, r.total_marks as totalMarks, r.percentage,
              r.correct_count as correctCount, r.wrong_count as wrongCount, r.unanswered_count as unansweredCount,
              r.time_taken_seconds as timeTakenSeconds, r.mode, r.passed, r.auto_submitted as autoSubmitted,
              r.certificate_code as certificateCode, r.submitted_at as submittedAt
       FROM results r
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       WHERE r.user_id = ?
       ORDER BY r.submitted_at DESC, r.id DESC`
    )
    .all(userId);

  const subjectStats = db
    .prepare(
      `SELECT s.id, s.code, s.name, s.accent_hex as accentHex,
              COUNT(r.id) as attempts,
              ROUND(AVG(r.percentage), 1) as avgPercentage,
              MAX(r.percentage) as bestPercentage
       FROM results r
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       WHERE r.user_id = ?
       GROUP BY s.id
       ORDER BY avgPercentage DESC`
    )
    .all(userId);

  const rankRows = db
    .prepare(
      `SELECT user_id as userId, SUM(score) as totalScore, AVG(percentage) as avgPct
       FROM results
       WHERE mode = 'exam'
       GROUP BY user_id
       ORDER BY totalScore DESC, avgPct DESC`
    )
    .all();

  const myRankIndex = rankRows.findIndex((r) => Number(r.userId) === userId);
  const rank = myRankIndex >= 0 ? myRankIndex + 1 : null;

  res.json({
    attempts: attempts.map((a) => ({
      ...a,
      passed: Number(a.passed) === 1,
      autoSubmitted: Number(a.autoSubmitted) === 1,
    })),
    subjectStats,
    rank,
    totalRankedStudents: rankRows.length,
  });
});

app.get('/api/results/:resultId', requireAuth, (req: AuthedRequest, res) => {
  const resultId = parsePositiveInt(req.params.resultId);
  if (!resultId) {
    res.status(400).json({ error: 'Invalid result ID.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT r.id, r.user_id as userId, u.full_name as studentName, u.usn as studentUsn, u.department as studentDepartment, u.semester as studentSemester,
              r.quiz_id as quizId, q.title as quizTitle, q.difficulty, q.duration_minutes as durationMinutes, q.passing_percentage as passingPercentage,
              s.code as subjectCode, s.name as subjectName,
              r.score, r.total_marks as totalMarks, r.percentage,
              r.correct_count as correctCount, r.wrong_count as wrongCount, r.unanswered_count as unansweredCount,
              r.time_taken_seconds as timeTakenSeconds, r.mode, r.passed, r.auto_submitted as autoSubmitted,
              r.certificate_code as certificateCode, r.submitted_at as submittedAt
       FROM results r
       JOIN users u ON u.id = r.user_id
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       WHERE r.id = ?`
    )
    .get(resultId);

  if (!row) {
    res.status(404).json({ error: 'Result not found.' });
    return;
  }

  if (Number(row.userId) !== req.user!.id && req.user!.role !== 'teacher') {
    res.status(403).json({ error: 'You may only view your own quiz results.' });
    return;
  }

  const history = db
    .prepare(
      `SELECT q.id as questionId, q.question_text as text, q.marks, q.explanation,
              qh.selected_option_id as selectedOptionId, qh.is_correct as isCorrect, qh.flagged
       FROM quiz_history qh
       JOIN questions q ON q.id = qh.question_id
       WHERE qh.result_id = ?
       ORDER BY q.sort_order ASC, q.id ASC`
    )
    .all(resultId);

  const review = history.map((h) => {
    const opts = db
      .prepare('SELECT id, option_text as text, is_correct as isCorrect FROM options WHERE question_id = ? ORDER BY id ASC')
      .all(Number(h.questionId));
    return {
      questionId: Number(h.questionId),
      text: String(h.text),
      marks: Number(h.marks),
      explanation: String(h.explanation ?? ''),
      selectedOptionId: h.selectedOptionId === null ? null : Number(h.selectedOptionId),
      isCorrect: Number(h.isCorrect) === 1,
      flagged: Number(h.flagged) === 1,
      options: opts.map((o) => ({ id: Number(o.id), text: String(o.text), isCorrect: Number(o.isCorrect) === 1 })),
    };
  });

  res.json({
    result: {
      ...row,
      passed: Number(row.passed) === 1,
      autoSubmitted: Number(row.autoSubmitted) === 1,
    },
    review,
  });
});

// ---------- Leaderboard ----------

app.get('/api/leaderboard', (req, res) => {
  const subjectId = req.query.subjectId ? parsePositiveInt(req.query.subjectId) : null;
  const params: unknown[] = [];
  const subjectFilter = subjectId ? 'AND q.subject_id = ?' : '';
  if (subjectId) params.push(subjectId);

  const leaders = db
    .prepare(
      `SELECT u.id, u.full_name as fullName, u.usn, u.department, u.semester,
              COUNT(r.id) as attempts,
              SUM(r.score) as totalScore,
              SUM(r.total_marks) as totalPossible,
              ROUND(AVG(r.percentage), 1) as avgPercentage,
              MAX(r.percentage) as bestPercentage,
              ROUND(AVG(r.time_taken_seconds), 0) as avgTimeSeconds
       FROM results r
       JOIN users u ON u.id = r.user_id
       JOIN quizzes q ON q.id = r.quiz_id
       WHERE u.role = 'student' AND r.mode = 'exam' ${subjectFilter}
       GROUP BY u.id
       ORDER BY totalScore DESC, avgPercentage DESC, avgTimeSeconds ASC
       LIMIT 50`
    )
    .all(...params);

  res.json({
    leaders: leaders.map((l, idx) => ({ ...l, rank: idx + 1 })),
  });
});

// ---------- Teacher / Admin Reports ----------

app.get('/api/teacher/analytics', requireTeacher, (_req, res) => {
  const totals = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'student') as studentsCount,
         (SELECT COUNT(*) FROM subjects) as subjectsCount,
         (SELECT COUNT(*) FROM quizzes) as quizzesCount,
         (SELECT COUNT(*) FROM questions) as questionsCount,
         (SELECT COUNT(*) FROM results) as attemptsCount,
         (SELECT ROUND(AVG(percentage), 1) FROM results) as avgPercentage,
         (SELECT ROUND(SUM(passed) * 100.0 / NULLIF(COUNT(*), 0), 1) FROM results) as passRate`
    )
    .get();

  const subjectPerformance = db
    .prepare(
      `SELECT s.code, s.name, s.accent_hex as accentHex,
              COUNT(r.id) as attempts,
              ROUND(COALESCE(AVG(r.percentage), 0), 1) as avgPercentage,
              ROUND(COALESCE(SUM(r.passed) * 100.0 / NULLIF(COUNT(r.id), 0), 0), 1) as passRate
       FROM subjects s
       LEFT JOIN quizzes q ON q.subject_id = s.id
       LEFT JOIN results r ON r.quiz_id = q.id
       GROUP BY s.id
       ORDER BY s.id ASC`
    )
    .all();

  const departmentPerformance = db
    .prepare(
      `SELECT u.department, COUNT(DISTINCT u.id) as students, COUNT(r.id) as attempts,
              ROUND(COALESCE(AVG(r.percentage), 0), 1) as avgPercentage
       FROM users u
       LEFT JOIN results r ON r.user_id = u.id
       WHERE u.role = 'student'
       GROUP BY u.department
       ORDER BY avgPercentage DESC`
    )
    .all();

  const distribution = db
    .prepare(
      `SELECT
         CASE
           WHEN percentage >= 90 THEN '90-100%'
           WHEN percentage >= 75 THEN '75-89%'
           WHEN percentage >= 60 THEN '60-74%'
           WHEN percentage >= 40 THEN '40-59%'
           ELSE '0-39%'
         END as bucket,
         COUNT(*) as count
       FROM results
       GROUP BY bucket`
    )
    .all();

  const recentAttempts = db
    .prepare(
      `SELECT r.id, u.full_name as studentName, u.usn, q.title as quizTitle, s.code as subjectCode,
              r.score, r.total_marks as totalMarks, r.percentage, r.passed, r.mode, r.submitted_at as submittedAt
       FROM results r
       JOIN users u ON u.id = r.user_id
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       ORDER BY r.submitted_at DESC, r.id DESC
       LIMIT 10`
    )
    .all();

  res.json({
    totals: {
      studentsCount: Number(totals?.studentsCount ?? 0),
      subjectsCount: Number(totals?.subjectsCount ?? 0),
      quizzesCount: Number(totals?.quizzesCount ?? 0),
      questionsCount: Number(totals?.questionsCount ?? 0),
      attemptsCount: Number(totals?.attemptsCount ?? 0),
      avgPercentage: Number(totals?.avgPercentage ?? 0),
      passRate: Number(totals?.passRate ?? 0),
    },
    subjectPerformance,
    departmentPerformance,
    distribution,
    recentAttempts: recentAttempts.map((a) => ({ ...a, passed: Number(a.passed) === 1 })),
  });
});

app.get('/api/teacher/students', requireTeacher, (_req, res) => {
  const students = db
    .prepare(
      `SELECT u.id, u.full_name as fullName, u.email, u.usn, u.department, u.semester, u.created_at as createdAt,
              COUNT(r.id) as attempts,
              COALESCE(SUM(r.score), 0) as totalScore,
              ROUND(COALESCE(AVG(r.percentage), 0), 1) as avgPercentage,
              MAX(r.submitted_at) as lastAttemptAt
       FROM users u
       LEFT JOIN results r ON r.user_id = u.id
       WHERE u.role = 'student'
       GROUP BY u.id
       ORDER BY u.full_name ASC`
    )
    .all();
  res.json({ students });
});

app.get('/api/teacher/results', requireTeacher, (req, res) => {
  const subjectId = req.query.subjectId ? parsePositiveInt(req.query.subjectId) : null;
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (subjectId) {
    clauses.push('q.subject_id = ?');
    params.push(subjectId);
  }
  if (search) {
    clauses.push('(LOWER(u.full_name) LIKE ? OR LOWER(u.usn) LIKE ? OR LOWER(q.title) LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const results = db
    .prepare(
      `SELECT r.id, u.full_name as studentName, u.usn, u.department, u.semester,
              s.code as subjectCode, s.name as subjectName, q.title as quizTitle,
              r.score, r.total_marks as totalMarks, r.percentage, r.correct_count as correctCount,
              r.wrong_count as wrongCount, r.time_taken_seconds as timeTakenSeconds,
              r.mode, r.passed, r.auto_submitted as autoSubmitted, r.submitted_at as submittedAt
       FROM results r
       JOIN users u ON u.id = r.user_id
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       ${whereSql}
       ORDER BY r.submitted_at DESC, r.id DESC`
    )
    .all(...params);

  res.json({
    results: results.map((r) => ({
      ...r,
      passed: Number(r.passed) === 1,
      autoSubmitted: Number(r.autoSubmitted) === 1,
    })),
  });
});

app.get('/api/teacher/results/export.csv', requireTeacher, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.usn, u.full_name as studentName, u.department, u.semester,
              s.code as subjectCode, s.name as subjectName, q.title as quizTitle,
              r.score, r.total_marks as totalMarks, r.percentage, r.passed,
              r.time_taken_seconds as timeTakenSeconds, r.mode, r.submitted_at as submittedAt
       FROM results r
       JOIN users u ON u.id = r.user_id
       JOIN quizzes q ON q.id = r.quiz_id
       JOIN subjects s ON s.id = q.subject_id
       ORDER BY r.submitted_at DESC`
    )
    .all();

  const header = ['USN', 'Student Name', 'Department', 'Semester', 'Subject Code', 'Subject', 'Quiz Title', 'Score', 'Total Marks', 'Percentage', 'Status', 'Duration (s)', 'Mode', 'Submitted At'];
  const lines = [header.map(csvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.usn,
        r.studentName,
        r.department,
        r.semester,
        r.subjectCode,
        r.subjectName,
        r.quizTitle,
        r.score,
        r.totalMarks,
        `${r.percentage}%`,
        Number(r.passed) === 1 ? 'Passed' : 'Needs Review',
        r.timeTakenSeconds,
        r.mode,
        r.submittedAt,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="amc-quizmaster-results.csv"');
  res.send(lines.join('\n'));
});

// Unknown API route handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT ?? 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Quiz Master server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Quiz Master server:', err);
  process.exit(1);
});
