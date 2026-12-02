export interface User {
  id: string;
  name: string;
  email: string | null;
  telegramId?: string | null;
  telegramUsername?: string | null;
  authProvider?: "GOOGLE" | "TELEGRAM" | string;
  avatar: string | null;
  bio?: string | null;
  city?: string | null;
  xp?: number;
  coins?: number;
  examDate?: string | null;
  equippedFrame?: string | null;
  equippedTitle?: string | null;
  duelRating?: number;
  duelsPlayed?: number;
  duelsWon?: number;
  role: "USER" | "INSTRUCTOR" | "ADMIN";
  targetCategory?: "B" | "A1" | "C";
  dailyGoal?: number;
  streakDays?: number;
  lastActivityDate?: string | null;
  premiumUntil?: string | null;
  isPremium?: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  questionCount: number;
}

export interface QuestionOption {
  id: "A" | "B" | "C" | "D";
  text: string;
}

export interface TestQuestionItem {
  order: number;
  id: number;
  categoryId: number;
  category?: { id: number; name: string; slug: string };
  question: string;
  options: QuestionOption[];
  image: string | null;
  selectedAnswer: "A" | "B" | "C" | "D" | null;
  isCorrect?: boolean;
  correctOption?: "A" | "B" | "C" | "D";
  explanation?: string;
}

export interface TestSession {
  id: string;
  type: "EXAM" | "A1_EXAM" | "TICKET" | "CATEGORY" | "RANDOM" | "ALL" | "WRONG_ANSWERS" | "BLITZ" | "MARATHON";
  ticketNumber?: number | null;
  strictMode?: boolean;
  status: "IN_PROGRESS" | "FINISHED";
  totalQuestions: number;
  passScore: number | null;
  startedAt: string;
  expiresAt: string | null;
  remainingSeconds: number | null;
  questions: TestQuestionItem[];
}

export interface TestResultBreakdown {
  order: number;
  questionId: number;
  category: { id: number; name: string; slug: string };
  question: string;
  options: QuestionOption[];
  image: string | null;
  selectedAnswer: "A" | "B" | "C" | "D" | null;
  correctOption: "A" | "B" | "C" | "D";
  isCorrect: boolean;
  explanation: string;
  sourceReference: string | null;
}

export interface TestResult {
  id: string;
  type: string;
  status: string;
  totalQuestions: number;
  passScore: number | null;
  correctAnswers: number;
  wrongAnswers: number;
  unanswered: number;
  percentage: number;
  passed: boolean | null;
  duration: number | null;
  startedAt: string;
  finishedAt: string | null;
  breakdown: TestResultBreakdown[];
}

export interface RoadSign {
  id: number;
  code: string;
  name: string;
  groupKey: string;
  groupName: string;
  description: string;
  usage: string;
  image: string | null;
}

export interface RoadSignGroup {
  key: string;
  name: string;
  count: number;
}

export interface PlatformStats {
  totalQuestions: number;
  totalCategories: number;
  totalUsers: number;
  completedTests: number;
}

export interface UserStatistics {
  statistics: {
    testsCompleted: number;
    totalCorrect: number;
    totalWrong: number;
    averageScore: number;
    bestScore: number;
    unresolvedWrongCount: number;
    bookmarksCount?: number;
    streakDays?: number;
    dailyGoal?: number;
    targetCategory?: string;
    readinessIndex?: number;
  };
  recentScores?: Array<{
    id: string;
    type: string;
    percentage: number;
    finishedAt: string;
  }>;
  latestTest: {
    id: string;
    type: string;
    correctAnswers: number;
    totalQuestions: number;
    passed: boolean | null;
    finishedAt: string;
  } | null;
  categoryProgress: Array<{
    categoryId: number;
    name: string;
    totalQuestions: number;
    answered: number;
    correct: number;
    accuracy: number;
  }>;
}

export interface TestHistoryItem {
  id: string;
  type: string;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  unanswered: number;
  percentage: number;
  passed: boolean | null;
  duration: number | null;
  startedAt: string;
  finishedAt: string;
}
