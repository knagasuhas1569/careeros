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

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}.`,
    );
  }
  return data as T;
}

export async function fetchHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { ok: false, aiConfigured: false };
  }
  return res.json();
}

export async function fetchOpportunities(): Promise<OpportunityItem[]> {
  const res = await fetch('/api/opportunities');
  if (!res.ok) {
    throw new Error('Unable to load opportunities directory.');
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
