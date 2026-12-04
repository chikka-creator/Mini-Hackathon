import type {
  ChallengeDetail,
  ChallengeSummary,
  LeaderboardEntry,
  SandboxTestResult,
  User,
  UserStats,
} from '../types';

let inMemoryCsrfToken = '';

export function setCsrfToken(token: string) {
  inMemoryCsrfToken = token;
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (method !== 'GET' && method !== 'HEAD') {
    headers.set('Content-Type', 'application/json');
    if (inMemoryCsrfToken) {
      headers.set('X-CSRF-Token', inMemoryCsrfToken);
    }
  }

  const res = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : 'Terjadi kesalahan saat menghubungi server.';
    throw new Error(message);
  }

  return data as T;
}

export async function fetchSession(): Promise<{ user: User | null; csrfToken: string }> {
  const data = await requestJson<{ user: User | null; csrfToken: string }>('/api/auth/me');
  setCsrfToken(data.csrfToken || '');
  return data;
}

export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: User; csrfToken: string }> {
  const data = await requestJson<{ user: User; csrfToken: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setCsrfToken(data.csrfToken || '');
  return data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ user: User; csrfToken: string }> {
  const data = await requestJson<{ user: User; csrfToken: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setCsrfToken(data.csrfToken || '');
  return data;
}

export async function logoutUser(): Promise<{ ok: boolean; csrfToken: string }> {
  const data = await requestJson<{ ok: boolean; csrfToken: string }>('/api/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  setCsrfToken(data.csrfToken || '');
  return data;
}

export async function fetchChallenges(): Promise<{
  challenges: ChallengeSummary[];
  userStats: UserStats;
}> {
  return requestJson('/api/challenges');
}

export async function fetchChallengeDetail(
  id: string
): Promise<{ challenge: ChallengeDetail }> {
  return requestJson(`/api/challenges/${encodeURIComponent(id)}`);
}

export async function saveDraft(
  id: string,
  payload: { htmlCode: string; cssCode: string; jsCode: string }
): Promise<{ ok: boolean; message: string }> {
  return requestJson(`/api/challenges/${encodeURIComponent(id)}/draft`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function checkChallenge(
  id: string,
  payload: {
    htmlCode: string;
    cssCode: string;
    jsCode: string;
    testResults: SandboxTestResult[];
  }
): Promise<{
  ok: boolean;
  structureError: string | null;
  passedCount: number;
  totalTests: number;
  message: string;
}> {
  return requestJson(`/api/challenges/${encodeURIComponent(id)}/check`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitChallenge(
  id: string,
  payload: {
    htmlCode: string;
    cssCode: string;
    jsCode: string;
    testResults: SandboxTestResult[];
  }
): Promise<{
  ok: boolean;
  alreadySolved: boolean;
  pointsAwarded: number;
  totalScore: number;
  solvedCount: number;
  message: string;
}> {
  return requestJson(`/api/challenges/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchLeaderboard(): Promise<{ entries: LeaderboardEntry[] }> {
  return requestJson('/api/leaderboard');
}
