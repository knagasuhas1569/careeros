import { auth } from './firebase';
import type {
  AgentActionProposal,
  CareerRecommendation,
  CareerRoadmap,
  CodingChallenge,
  ConceptExplanation,
  OpportunityItem,
  PortfolioProject,
  ResumeDraft,
  SkillGapReport,
  StudentProfile,
} from '../types/career';

const DEFAULT_AI_TIMEOUT_MS = 50_000;
const SHORT_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Tracks identical in-flight POST requests to prevent duplicate API/Gemini calls on rapid clicks. */
const inFlightRequests = new Map<string, Promise<unknown>>();

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Fall back without token if token retrieval fails
    }
  }
  return headers;
}

export function normalizeNetworkError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new ApiError('Request timed out. Please check your connection and try again.', 504);
  }
  if (err instanceof Error) {
    if (err.name === 'AbortError') {
      return new ApiError('Request timed out. Please check your connection and try again.', 504);
    }
    if (
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      err.message.toLowerCase().includes('failed to fetch') ||
      err.message.toLowerCase().includes('networkerror')
    ) {
      return new ApiError('Network connection unavailable. Please check your internet and try again.');
    }
    return new ApiError(err.message);
  }
  return new ApiError('An unexpected network error occurred.');
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    throw normalizeNetworkError(err);
  } finally {
    globalThis.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function postJson<T>(
  url: string,
  body: unknown,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<T> {
  const serializedBody = JSON.stringify(body);
  const requestKey = `${url}:${serializedBody}`;

  const existing = inFlightRequests.get(requestKey) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const run = (async (): Promise<T> => {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: await authHeaders(),
        body: serializedBody,
        signal: options?.signal,
      },
      options?.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS,
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorMessage =
        typeof data.error === 'string'
          ? data.error
          : res.status === 429
            ? 'Rate limit reached. Please wait a moment and try again.'
            : `Request failed with status ${res.status}.`;
      throw new ApiError(errorMessage, res.status);
    }
    return data as T;
  })();

  inFlightRequests.set(requestKey, run);
  try {
    return await run;
  } finally {
    inFlightRequests.delete(requestKey);
  }
}

export async function fetchHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  try {
    const res = await fetchWithTimeout('/api/health', { method: 'GET' }, SHORT_TIMEOUT_MS);
    if (!res.ok) {
      return { ok: false, aiConfigured: false };
    }
    return res.json();
  } catch {
    return { ok: false, aiConfigured: false };
  }
}

export async function fetchOpportunities(): Promise<OpportunityItem[]> {
  const res = await fetchWithTimeout('/api/opportunities', { method: 'GET' }, SHORT_TIMEOUT_MS);
  if (!res.ok) {
    throw new ApiError('Unable to load opportunities directory.', res.status);
  }
  const data = (await res.json()) as { opportunities: OpportunityItem[] };
  return data.opportunities;
}

export async function generateCareerPlanApi(profile: StudentProfile): Promise<{
  recommendations: CareerRecommendation[];
  roadmap: CareerRoadmap;
  skillGapReport: SkillGapReport;
}> {
  return postJson('/api/ai/career-plan', { profile });
}

export async function regenerateRoadmapApi(params: {
  profile: StudentProfile;
  targetCareer: string;
  completedTaskIds: string[];
}): Promise<{ roadmap: CareerRoadmap }> {
  return postJson('/api/ai/roadmap-regenerate', params);
}

export async function explainConceptApi(
  profile: StudentProfile,
  topic: string,
): Promise<{ explanation: ConceptExplanation }> {
  return postJson('/api/ai/learn', { profile, mode: 'explain', topic });
}

export async function generateChallengeApi(
  profile: StudentProfile,
  preferredLanguage: string,
): Promise<{ challenge: CodingChallenge }> {
  return postJson('/api/ai/learn', { profile, mode: 'challenge', preferredLanguage });
}

export async function refreshSkillGapApi(
  profile: StudentProfile,
): Promise<{ skillGapReport: SkillGapReport }> {
  return postJson('/api/ai/learn', { profile, mode: 'skill-gap' });
}

export async function recommendProjectsApi(params: {
  profile: StudentProfile;
  selectedCareer: string;
  focusSkill?: string;
}): Promise<{
  projects: Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>[];
}> {
  return postJson('/api/ai/projects', params);
}

export async function matchOpportunitiesApi(
  profile: StudentProfile,
): Promise<{ matches: Record<string, string> }> {
  return postJson('/api/ai/opportunities-match', { profile });
}

export async function generateIdentityApi(params: {
  profile: StudentProfile;
  selectedCareer: string;
  projects: Pick<
    PortfolioProject,
    'title' | 'technologies' | 'expectedOutcome' | 'status' | 'githubUrl'
  >[];
  completedTasksCount: number;
  mode?: 'all' | 'resume' | 'linkedin' | 'interview';
  targetRole?: string;
}): Promise<{ identity: ResumeDraft }> {
  return postJson('/api/ai/identity', params);
}

export async function sendAgentMessageApi(params: {
  profile: StudentProfile;
  selectedCareerTitle: string;
  completedTasksCount: number;
  totalTasksCount: number;
  projectTitles: string[];
  roadmapSummary: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  message: string;
}): Promise<{
  reply: string;
  suggestedActions: AgentActionProposal[];
}> {
  return postJson('/api/ai/agent', params);
}
