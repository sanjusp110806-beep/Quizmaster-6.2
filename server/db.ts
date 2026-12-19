import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { SEED_QUIZZES, SEED_STUDENTS, SEED_SUBJECTS } from './seedData.ts';

interface SqlStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

interface SqlDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqlStatement;
}

const require = createRequire(import.meta.url);
const sqliteModule = require('node:sqlite') as { DatabaseSync: new (filePath: string) => SqlDatabase };

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const db: SqlDatabase = new sqliteModule.DatabaseSync(path.join(dataDir, 'quizmaster.db'));

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(plain, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function initializeDatabase(): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
      usn TEXT,
      department TEXT NOT NULL DEFAULT 'CSE',
      semester INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      department TEXT NOT NULL DEFAULT 'Computer Science',
      description TEXT NOT NULL DEFAULT '',
      accent_hex TEXT NOT NULL DEFAULT '#2563EB',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      difficulty TEXT NOT NULL DEFAULT 'Foundation' CHECK(difficulty IN ('Foundation', 'Intermediate', 'Advanced')),
      duration_minutes INTEGER NOT NULL DEFAULT 10,
      total_marks INTEGER NOT NULL DEFAULT 0,
      passing_percentage INTEGER NOT NULL DEFAULT 50,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL,
      question_text TEXT NOT NULL,
      marks INTEGER NOT NULL DEFAULT 2,
      explanation TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL,
      option_text TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      quiz_id INTEGER NOT NULL,
      score INTEGER NOT NULL,
      total_marks INTEGER NOT NULL,
      percentage REAL NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      unanswered_count INTEGER NOT NULL,
      time_taken_seconds INTEGER NOT NULL DEFAULT 0,
      mode TEXT NOT NULL DEFAULT 'exam' CHECK(mode IN ('exam', 'practice')),
      passed INTEGER NOT NULL DEFAULT 0,
      auto_submitted INTEGER NOT NULL DEFAULT 0,
      certificate_code TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      result_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      quiz_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      selected_option_id INTEGER,
      is_correct INTEGER NOT NULL DEFAULT 0,
      flagged INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
      FOREIGN KEY (selected_option_id) REFERENCES options(id) ON DELETE SET NULL
    );
  `);

  // Ensure configured teacher and student accounts exist with scrypt-hashed credentials
  const envTeacherCode = process.env.TEACHER_ACCESS_CODE?.trim();
  const teacherPasscode = envTeacherCode || '123456';
  const teacherEmail = 'haaha291107@gmail.com';
  const existingReqTeacher = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(teacherEmail);
  if (!existingReqTeacher) {
    db.prepare(
      `INSERT INTO users (full_name, email, password_hash, role, usn, department, semester)
       VALUES (?, ?, ?, 'teacher', ?, ?, ?)`
    ).run('AMC Faculty Admin', teacherEmail, hashPassword(teacherPasscode), 'FAC-AMC-01', 'CSE', 0);
  } else {
    db.prepare("UPDATE users SET role = 'teacher', password_hash = ? WHERE id = ?").run(
      hashPassword(teacherPasscode),
      Number(existingReqTeacher.id)
    );
  }

  const envStudentCode = process.env.DEMO_STUDENT_PASSWORD?.trim();
  const studentPasscode = envStudentCode || '123456';
  const studentEmail = 'sanju.sp110806@gmail.com';
  const existingReqStudent = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(studentEmail);
  if (!existingReqStudent) {
    db.prepare(
      `INSERT INTO users (full_name, email, password_hash, role, usn, department, semester)
       VALUES (?, ?, ?, 'student', ?, ?, ?)`
    ).run('Sanju', studentEmail, hashPassword(studentPasscode), '1AM24CS099', 'CSE', 5);
  } else {
    db.prepare("UPDATE users SET role = 'student', password_hash = ? WHERE id = ?").run(
      hashPassword(studentPasscode),
      Number(existingReqStudent.id)
    );
  }

  // Seed subjects/quizzes/sample students only when subjects table is empty
  const subjectCountRow = db.prepare('SELECT COUNT(*) as cnt FROM subjects').get();
  if (Number(subjectCountRow?.cnt ?? 0) === 0) {
    seedInitialCatalog();
  }
}

function seedInitialCatalog(): void {
  const insertSubject = db.prepare(
    `INSERT INTO subjects (code, name, department, description, accent_hex)
     VALUES (?, ?, ?, ?, ?)`
  );
  const subjectIds = new Map<string, number>();

  for (const subj of SEED_SUBJECTS) {
    const info = insertSubject.run(subj.code, subj.name, subj.department, subj.description, subj.accentHex);
    subjectIds.set(subj.code, Number(info.lastInsertRowid));
  }

  const insertQuiz = db.prepare(
    `INSERT INTO quizzes (subject_id, title, description, difficulty, duration_minutes, total_marks, passing_percentage, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertQuestion = db.prepare(
    `INSERT INTO questions (quiz_id, question_text, marks, explanation, sort_order)
     VALUES (?, ?, ?, ?, ?)`
  );
  const insertOption = db.prepare(
    `INSERT INTO options (question_id, option_text, is_correct)
     VALUES (?, ?, ?)`
  );

  const quizMeta: { id: number; totalMarks: number; passingPct: number; questionCount: number; durationSec: number }[] = [];

  for (const qz of SEED_QUIZZES) {
    const subjectId = subjectIds.get(qz.subjectCode);
    if (!subjectId) continue;
    const totalMarks = qz.questions.reduce((acc, q) => acc + q.marks, 0);
    const quizInfo = insertQuiz.run(
      subjectId,
      qz.title,
      qz.description,
      qz.difficulty,
      qz.durationMinutes,
      totalMarks,
      qz.passingPercentage,
      qz.isPublished ? 1 : 0
    );
    const quizId = Number(quizInfo.lastInsertRowid);
    quizMeta.push({
      id: quizId,
      totalMarks,
      passingPct: qz.passingPercentage,
      questionCount: qz.questions.length,
      durationSec: qz.durationMinutes * 60,
    });

    qz.questions.forEach((question, index) => {
      const qInfo = insertQuestion.run(quizId, question.text, question.marks, question.explanation, index + 1);
      const questionId = Number(qInfo.lastInsertRowid);
      for (const opt of question.options) {
        insertOption.run(questionId, opt.text, opt.isCorrect ? 1 : 0);
      }
    });
  }

  // Seed sample students so Leaderboard & Teacher Analytics show real relational rows
  const envStudentPassword = process.env.DEMO_STUDENT_PASSWORD?.trim();
  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (full_name, email, password_hash, role, usn, department, semester)
     VALUES (?, ?, ?, 'student', ?, ?, ?)`
  );
  const insertResult = db.prepare(
    `INSERT INTO results (user_id, quiz_id, score, total_marks, percentage, correct_count, wrong_count, unanswered_count, time_taken_seconds, mode, passed, auto_submitted, certificate_code, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'exam', ?, 0, ?, datetime('now', ?))`
  );
  const insertHistory = db.prepare(
    `INSERT INTO quiz_history (result_id, user_id, quiz_id, question_id, selected_option_id, is_correct, flagged)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  );

  const accuracyProfiles = [0.95, 0.88, 0.82, 0.76, 0.68, 0.91];

  SEED_STUDENTS.forEach((student, idx) => {
    const pw = envStudentPassword || crypto.randomBytes(24).toString('base64url');
    insertUser.run(student.fullName, student.email, hashPassword(pw), student.usn, student.department, student.semester);
    const row = db.prepare('SELECT id FROM users WHERE email = ?').get(student.email);
    const userId = Number(row?.id ?? 0);
    if (!userId) return;

    const targetRatio = accuracyProfiles[idx % accuracyProfiles.length];
    const quizzesToTake = quizMeta.filter((_, qIdx) => (qIdx + idx) % 2 === 0 || qIdx < 2);

    quizzesToTake.forEach((qm, attemptIdx) => {
      const questions = db
        .prepare('SELECT id, marks FROM questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC')
        .all(qm.id);
      let score = 0;
      let correctCount = 0;
      let wrongCount = 0;
      const picks: { questionId: number; optionId: number; isCorrect: number }[] = [];

      questions.forEach((qRow, qPos) => {
        const questionId = Number(qRow.id);
        const marks = Number(qRow.marks);
        const shouldGetRight = ((qPos + 0.5) / questions.length) <= Math.min(1, Math.max(0.4, targetRatio - (attemptIdx % 3) * 0.06));
        const optRow = shouldGetRight
          ? db.prepare('SELECT id FROM options WHERE question_id = ? AND is_correct = 1 LIMIT 1').get(questionId)
          : db.prepare('SELECT id FROM options WHERE question_id = ? AND is_correct = 0 LIMIT 1').get(questionId);
        if (optRow) {
          if (shouldGetRight) {
            score += marks;
            correctCount += 1;
          } else {
            wrongCount += 1;
          }
          picks.push({ questionId, optionId: Number(optRow.id), isCorrect: shouldGetRight ? 1 : 0 });
        }
      });

      const pct = qm.totalMarks > 0 ? Math.round((score / qm.totalMarks) * 1000) / 10 : 0;
      const passed = pct >= qm.passingPct ? 1 : 0;
      const certCode = passed ? `AMC-QM-${2026}-${String(userId).padStart(2, '0')}${String(qm.id).padStart(2, '0')}${idx}` : null;
      const daysAgo = `-${(idx * 2 + attemptIdx + 1)} days`;
      const timeTaken = Math.max(95, Math.round(qm.durationSec * (0.48 + ((idx + attemptIdx) % 4) * 0.09)));

      const resInfo = insertResult.run(
        userId,
        qm.id,
        score,
        qm.totalMarks,
        pct,
        correctCount,
        wrongCount,
        questions.length - correctCount - wrongCount,
        timeTaken,
        passed,
        certCode,
        daysAgo
      );
      const resultId = Number(resInfo.lastInsertRowid);
      for (const p of picks) {
        insertHistory.run(resultId, userId, qm.id, p.questionId, p.optionId, p.isCorrect);
      }
    });
  });
}

export function recalcQuizTotalMarks(quizId: number): void {
  const row = db.prepare('SELECT COALESCE(SUM(marks), 0) as total FROM questions WHERE quiz_id = ?').get(quizId);
  db.prepare('UPDATE quizzes SET total_marks = ? WHERE id = ?').run(Number(row?.total ?? 0), quizId);
}
