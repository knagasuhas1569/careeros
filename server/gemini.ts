import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { z } from 'zod';
import {
  agentTurnResponseSchema,
  careerPlanResponseSchema,
  careerRoadmapResponseSchema,
  codingChallengeResponseSchema,
  conceptExplanationResponseSchema,
  opportunityMatchesResponseSchema,
  projectsListResponseSchema,
  resumeDraftResponseSchema,
} from './aiSchemas.ts';
import {
  buildAgentPrompt,
  buildCareerPlanPrompt,
  buildChallengePrompt,
  buildConceptPrompt,
  buildIdentityPrompt,
  buildOpportunityMatchPrompt,
  buildProjectsPrompt,
  buildRoadmapRegeneratePrompt,
  SYSTEM_PROMPTS,
} from './prompts.ts';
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
} from '../src/types/career.ts';

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const AI_TIMEOUT_MS = 45_000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientAiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg === 'MISSING_GEMINI_KEY' ||
    msg.includes('400') ||
    msg.includes('403') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  ) {
    return false;
  }
  return msg.includes('503') || msg.includes('500') || msg.includes('fetch') || msg.includes('ECONNRESET');
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateStructuredJson<T>(params: {
  contents: string;
  systemInstruction: string;
  responseSchema: Schema;
  validator: z.ZodType<T>;
  errorLabel: string;
}): Promise<T> {
  const ai = getAiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        }),
        AI_TIMEOUT_MS,
      );

      if (!response.text) {
        throw new Error(`INVALID_AI_RESPONSE: ${params.errorLabel}`);
      }

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(response.text.trim());
      } catch {
        throw new Error(`INVALID_AI_RESPONSE: ${params.errorLabel}`);
      }

      const validated = params.validator.safeParse(rawJson);
      if (!validated.success) {
        throw new Error(`INVALID_AI_RESPONSE: ${params.errorLabel}`);
      }

      return validated.data;
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientAiError(err)) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

const ROADMAP_GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    careerTitle: { type: Type.STRING },
    summary: { type: Type.STRING },
    plan30Day: { type: Type.ARRAY, items: { type: Type.STRING } },
    plan3Month: { type: Type.ARRAY, items: { type: Type.STRING } },
    plan6Month: { type: Type.ARRAY, items: { type: Type.STRING } },
    weeklyMilestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          week: { type: Type.STRING },
          milestone: { type: Type.STRING },
          focusSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['week', 'milestone', 'focusSkills'],
      },
    },
    dailyTasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          estimatedTime: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          phase: { type: Type.STRING },
          weekLabel: { type: Type.STRING },
          skillTag: { type: Type.STRING },
        },
        required: [
          'id',
          'title',
          'description',
          'estimatedTime',
          'difficulty',
          'phase',
          'weekLabel',
          'skillTag',
        ],
      },
    },
    skillsToLearn: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'careerTitle',
    'summary',
    'plan30Day',
    'plan3Month',
    'plan6Month',
    'weeklyMilestones',
    'dailyTasks',
    'skillsToLearn',
    'recommendedProjects',
  ],
};

function normalizeRoadmapTasks(roadmap: CareerRoadmap, forceNewIds = false): CareerRoadmap {
  const stamp = Date.now();
  return {
    ...roadmap,
    dailyTasks: roadmap.dailyTasks.map((t, idx) => ({
      ...t,
      id: forceNewIds || !t.id ? `task-${stamp}-${idx}` : t.id,
    })),
  };
}

export async function generateInitialCareerPlan(profile: StudentProfile): Promise<{
  recommendations: CareerRecommendation[];
  roadmap: CareerRoadmap;
  skillGapReport: SkillGapReport;
}> {
  const parsed = await generateStructuredJson({
    contents: buildCareerPlanPrompt(profile),
    systemInstruction: SYSTEM_PROMPTS.careerArchitect,
    validator: careerPlanResponseSchema,
    errorLabel: 'Failed to parse AI career plan response.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        recommendations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              whyItMatches: { type: Type.STRING },
              technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningResources: { type: Type.ARRAY, items: { type: Type.STRING } },
              beginnerProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              progressionPath: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'title',
              'description',
              'whyItMatches',
              'technicalSkills',
              'softSkills',
              'learningResources',
              'beginnerProjects',
              'nextSteps',
              'progressionPath',
            ],
          },
        },
        roadmap: ROADMAP_GEMINI_SCHEMA,
        skillGapReport: {
          type: Type.OBJECT,
          properties: {
            targetCareer: { type: Type.STRING },
            strongSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedLanguages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  language: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['language', 'reason'],
              },
            },
            learningPaths: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['title', 'steps'],
              },
            },
          },
          required: ['targetCareer', 'strongSkills', 'missingSkills', 'recommendedLanguages', 'learningPaths'],
        },
      },
      required: ['recommendations', 'roadmap', 'skillGapReport'],
    },
  });

  return {
    recommendations: parsed.recommendations,
    roadmap: normalizeRoadmapTasks(parsed.roadmap),
    skillGapReport: parsed.skillGapReport,
  };
}

export async function regenerateRoadmapForCareer(
  profile: StudentProfile,
  targetCareer: string,
  completedTaskIds: string[],
): Promise<CareerRoadmap> {
  const roadmap = await generateStructuredJson({
    contents: buildRoadmapRegeneratePrompt(profile, targetCareer, completedTaskIds.length),
    systemInstruction: SYSTEM_PROMPTS.roadmapBuilder,
    validator: careerRoadmapResponseSchema,
    errorLabel: 'Failed to regenerate roadmap.',
    responseSchema: ROADMAP_GEMINI_SCHEMA,
  });

  return normalizeRoadmapTasks(roadmap, true);
}

export async function generateConceptExplanation(
  profile: StudentProfile,
  topic: string,
): Promise<ConceptExplanation> {
  return generateStructuredJson({
    contents: buildConceptPrompt(profile, topic),
    systemInstruction: SYSTEM_PROMPTS.technicalTutor,
    validator: conceptExplanationResponseSchema,
    errorLabel: 'Failed to generate concept explanation.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
        summary: { type: Type.STRING },
        simpleExplanation: { type: Type.STRING },
        keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
        codeExample: { type: Type.STRING },
        practiceQuestion: { type: Type.STRING },
        nextStep: { type: Type.STRING },
      },
      required: [
        'topic',
        'summary',
        'simpleExplanation',
        'keyTakeaways',
        'codeExample',
        'practiceQuestion',
        'nextStep',
      ],
    },
  });
}

export async function generateCodingChallenge(
  profile: StudentProfile,
  preferredLanguage: string,
): Promise<CodingChallenge> {
  const challenge = await generateStructuredJson({
    contents: buildChallengePrompt(profile, preferredLanguage),
    systemInstruction: SYSTEM_PROMPTS.codingMentor,
    validator: codingChallengeResponseSchema,
    errorLabel: 'Failed to generate coding challenge.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        title: { type: Type.STRING },
        language: { type: Type.STRING },
        difficulty: { type: Type.STRING },
        prompt: { type: Type.STRING },
        hints: { type: Type.ARRAY, items: { type: Type.STRING } },
        sampleInput: { type: Type.STRING },
        sampleOutput: { type: Type.STRING },
        starterCode: { type: Type.STRING },
        solutionOutline: { type: Type.STRING },
      },
      required: [
        'id',
        'title',
        'language',
        'difficulty',
        'prompt',
        'hints',
        'sampleInput',
        'sampleOutput',
        'starterCode',
        'solutionOutline',
      ],
    },
  });

  return {
    ...challenge,
    id: challenge.id || `challenge-${Date.now()}`,
  };
}

export async function generateProjectRecommendations(
  profile: StudentProfile,
  selectedCareer: string,
  focusSkill?: string,
): Promise<Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>[]> {
  const items = await generateStructuredJson({
    contents: buildProjectsPrompt(profile, selectedCareer, focusSkill),
    systemInstruction: SYSTEM_PROMPTS.projectMentor,
    validator: projectsListResponseSchema,
    errorLabel: 'Failed to generate project recommendations.',
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          problemStatement: { type: Type.STRING },
          aim: { type: Type.STRING },
          technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
          features: { type: Type.ARRAY, items: { type: Type.STRING } },
          developmentSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedOutcome: { type: Type.STRING },
          difficulty: { type: Type.STRING },
        },
        required: [
          'title',
          'problemStatement',
          'aim',
          'technologies',
          'features',
          'developmentSteps',
          'expectedOutcome',
          'difficulty',
        ],
      },
    },
  });

  return items.slice(0, 3);
}

export async function generateOpportunityMatchReasons(
  profile: StudentProfile,
  opportunities: OpportunityItem[],
): Promise<Record<string, string>> {
  const matches = await generateStructuredJson({
    contents: buildOpportunityMatchPrompt(profile, opportunities),
    systemInstruction: SYSTEM_PROMPTS.opportunityMatcher,
    validator: opportunityMatchesResponseSchema,
    errorLabel: 'Failed to match opportunities.',
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          matchExplanation: { type: Type.STRING },
        },
        required: ['id', 'matchExplanation'],
      },
    },
  });

  const map: Record<string, string> = {};
  for (const m of matches) {
    map[m.id] = m.matchExplanation;
  }
  return map;
}

export async function generateProfessionalIdentity(
  profile: StudentProfile,
  selectedCareer: string,
  projects: {
    title: string;
    technologies: string[];
    expectedOutcome: string;
    status: string;
  }[],
  completedTasksCount: number,
  targetRole?: string,
): Promise<ResumeDraft> {
  const role = targetRole || selectedCareer || profile.dreamCareer;
  return generateStructuredJson({
    contents: buildIdentityPrompt({ profile, role, projects, completedTasksCount }),
    systemInstruction: SYSTEM_PROMPTS.identityCoach,
    validator: resumeDraftResponseSchema,
    errorLabel: 'Failed to generate professional identity assets.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        targetRole: { type: Type.STRING },
        professionalSummary: { type: Type.STRING },
        skillsSummary: { type: Type.STRING },
        projectBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
        resumeImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
        linkedinHeadline: { type: Type.STRING },
        professionalBio: { type: Type.STRING },
        linkedinSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        interviewQuestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              whyAsked: { type: Type.STRING },
              answerFramework: { type: Type.STRING },
              practiceTip: { type: Type.STRING },
            },
            required: ['question', 'whyAsked', 'answerFramework', 'practiceTip'],
          },
        },
      },
      required: [
        'targetRole',
        'professionalSummary',
        'skillsSummary',
        'projectBullets',
        'resumeImprovements',
        'linkedinHeadline',
        'professionalBio',
        'linkedinSuggestions',
        'interviewQuestions',
      ],
    },
  });
}

export async function runCareerAgentTurn(params: {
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
  const parsed = await generateStructuredJson({
    contents: buildAgentPrompt(params),
    systemInstruction: SYSTEM_PROMPTS.careerAgent,
    validator: agentTurnResponseSchema,
    errorLabel: 'Failed to generate AI career agent response.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        reply: { type: Type.STRING },
        suggestedActions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              estimatedTime: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              phase: { type: Type.STRING },
              skillTag: { type: Type.STRING },
            },
            required: [
              'id',
              'title',
              'description',
              'estimatedTime',
              'difficulty',
              'phase',
              'skillTag',
            ],
          },
        },
      },
      required: ['reply', 'suggestedActions'],
    },
  });

  const stamp = Date.now();
  return {
    reply: parsed.reply,
    suggestedActions: parsed.suggestedActions.slice(0, 3).map((a, idx) => ({
      ...a,
      id: `agent-task-${stamp}-${idx}`,
    })),
  };
}
