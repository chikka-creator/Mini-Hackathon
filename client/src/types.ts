export type ChallengeCategory = 'HTML' | 'CSS' | 'JavaScript' | 'Mini Project';
export type ChallengeDifficulty = 'Pemula' | 'Menengah';
export type ChallengeStatus = 'unstarted' | 'draft' | 'solved';

export interface User {
  id: number;
  username: string;
}

export interface UserStats {
  totalScore: number;
  solvedCount: number;
  totalChallenges: number;
}

export interface ChallengeSummary {
  id: string;
  order: number;
  title: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  points: number;
  estimatedMinutes: number;
  summary: string;
  status: ChallengeStatus;
  earnedScore: number;
  totalTests: number;
  passedTests: number;
}

export interface ChallengeTest {
  id: string;
  label: string;
  checkFnSource: string;
}

export interface ChallengeSubmission {
  status: 'draft' | 'solved';
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  passedTests: number;
  totalTests: number;
  score: number;
  updatedAt: string;
  solvedAt: string | null;
}

export interface ChallengeDetail {
  id: string;
  order: number;
  title: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  points: number;
  estimatedMinutes: number;
  summary: string;
  instructions: string[];
  hints: string[];
  starterCode: {
    html: string;
    css: string;
    js: string;
  };
  tests: ChallengeTest[];
  submission: ChallengeSubmission | null;
}

export interface SandboxTestResult {
  id: string;
  label: string;
  passed: boolean;
  error: string | null;
}

export interface SandboxLog {
  level: 'log' | 'warn' | 'error';
  text: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  solvedCount: number;
  totalScore: number;
  lastSolvedAt: string | null;
}
