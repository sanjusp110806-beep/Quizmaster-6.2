export type Role = 'student' | 'teacher';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  usn: string;
  department: string;
  semester: number;
  createdAt: string;
}

export interface SetupStatus {
  teacherClaimed: boolean;
  envTeacherConfigured: boolean;
  demoStudentPasswordConfigured: boolean;
}

export interface SubjectItem {
  id: number;
  code: string;
  name: string;
  department: string;
  description: string;
  accentHex: string;
  quizCount: number;
  questionCount: number;
}

export interface QuizSummary {
  id: number;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  accentHex: string;
  title: string;
  description: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  totalMarks: number;
  passingPercentage: number;
  isPublished: boolean;
  questionCount: number;
  attemptCount: number;
  avgScorePct: number | null;
}

export interface PlayOption {
  id: number;
  text: string;
}

export interface PlayQuestion {
  id: number;
  text: string;
  marks: number;
  options: PlayOption[];
}

export interface PlayQuiz {
  id: number;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  title: string;
  description: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  totalMarks: number;
  passingPercentage: number;
  isPublished: boolean;
  questions: PlayQuestion[];
}

export interface ManagedOption {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface ManagedQuestion {
  id: number;
  text: string;
  marks: number;
  explanation: string;
  sortOrder: number;
  options: ManagedOption[];
}

export interface ManagedQuiz extends Omit<PlayQuiz, 'questions'> {
  questions: ManagedQuestion[];
}

export interface AttemptSummary {
  id: number;
  quizId: number;
  quizTitle: string;
  difficulty: string;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  accentHex: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  timeTakenSeconds: number;
  mode: 'exam' | 'practice';
  passed: boolean;
  autoSubmitted: boolean;
  certificateCode: string | null;
  submittedAt: string;
}

export interface SubjectStat {
  id: number;
  code: string;
  name: string;
  accentHex: string;
  attempts: number;
  avgPercentage: number;
  bestPercentage: number;
}

export interface ResultDetail {
  id: number;
  userId: number;
  studentName: string;
  studentUsn: string;
  studentDepartment: string;
  studentSemester: number;
  quizId: number;
  quizTitle: string;
  difficulty: string;
  durationMinutes: number;
  passingPercentage: number;
  subjectCode: string;
  subjectName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  timeTakenSeconds: number;
  mode: 'exam' | 'practice';
  passed: boolean;
  autoSubmitted: boolean;
  certificateCode: string | null;
  submittedAt: string;
}

export interface ReviewItem {
  questionId: number;
  text: string;
  marks: number;
  explanation: string;
  selectedOptionId: number | null;
  isCorrect: boolean;
  flagged: boolean;
  options: ManagedOption[];
}

export interface LeaderEntry {
  rank: number;
  id: number;
  fullName: string;
  usn: string;
  department: string;
  semester: number;
  attempts: number;
  totalScore: number;
  totalPossible: number;
  avgPercentage: number;
  bestPercentage: number;
  avgTimeSeconds: number;
}

export interface TeacherAnalytics {
  totals: {
    studentsCount: number;
    subjectsCount: number;
    quizzesCount: number;
    questionsCount: number;
    attemptsCount: number;
    avgPercentage: number;
    passRate: number;
  };
  subjectPerformance: { code: string; name: string; accentHex: string; attempts: number; avgPercentage: number; passRate: number }[];
  departmentPerformance: { department: string; students: number; attempts: number; avgPercentage: number }[];
  distribution: { bucket: string; count: number }[];
  recentAttempts: {
    id: number;
    studentName: string;
    usn: string;
    quizTitle: string;
    subjectCode: string;
    score: number;
    totalMarks: number;
    percentage: number;
    passed: boolean;
    mode: string;
    submittedAt: string;
  }[];
}

export interface TeacherStudent {
  id: number;
  fullName: string;
  email: string;
  usn: string;
  department: string;
  semester: number;
  createdAt: string;
  attempts: number;
  totalScore: number;
  avgPercentage: number;
  lastAttemptAt: string | null;
}

export interface TeacherResultRow {
  id: number;
  studentName: string;
  usn: string;
  department: string;
  semester: number;
  subjectCode: string;
  subjectName: string;
  quizTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  timeTakenSeconds: number;
  mode: string;
  passed: boolean;
  autoSubmitted: boolean;
  submittedAt: string;
}

export type AppView =
  | 'landing'
  | 'auth'
  | 'student'
  | 'quiz'
  | 'result'
  | 'teacher'
  | 'leaderboard'
  | 'blueprint';

export interface ToastNotice {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}
