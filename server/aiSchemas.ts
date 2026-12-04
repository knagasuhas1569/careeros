import { z } from 'zod';

const difficultyEnum = z
  .string()
  .optional()
  .transform((val): 'Beginner' | 'Intermediate' | 'Advanced' => {
    if (val === 'Intermediate' || val === 'Advanced') return val;
    return 'Beginner';
  });

const phaseEnum = z
  .string()
  .optional()
  .transform((val): '30-Day Sprint' | '3-Month Foundation' | '6-Month Mastery' => {
    if (val === '3-Month Foundation' || val === '6-Month Mastery') return val;
    return '30-Day Sprint';
  });

const nonEmptyString = z.string().trim().min(1);
const stringArray = z.array(z.string().trim().min(1)).default([]);

export const careerRecommendationSchema = z.object({
  title: nonEmptyString,
  description: nonEmptyString,
  whyItMatches: nonEmptyString,
  technicalSkills: z.array(nonEmptyString).min(1),
  softSkills: stringArray,
  learningResources: stringArray,
  beginnerProjects: stringArray,
  nextSteps: stringArray,
  progressionPath: stringArray,
});

export const roadmapTaskSchema = z.object({
  id: z.string().trim().optional().default(''),
  title: nonEmptyString,
  description: nonEmptyString,
  estimatedTime: nonEmptyString,
  difficulty: difficultyEnum,
  phase: phaseEnum,
  weekLabel: nonEmptyString,
  skillTag: nonEmptyString,
});

export const careerRoadmapResponseSchema = z.object({
  careerTitle: nonEmptyString,
  summary: nonEmptyString,
  plan30Day: z.array(nonEmptyString).min(1),
  plan3Month: z.array(nonEmptyString).min(1),
  plan6Month: z.array(nonEmptyString).min(1),
  weeklyMilestones: z
    .array(
      z.object({
        week: nonEmptyString,
        milestone: nonEmptyString,
        focusSkills: stringArray,
      }),
    )
    .min(1),
  dailyTasks: z.array(roadmapTaskSchema).min(1),
  skillsToLearn: stringArray,
  recommendedProjects: stringArray,
});

export const skillGapReportResponseSchema = z.object({
  targetCareer: nonEmptyString,
  strongSkills: stringArray,
  missingSkills: stringArray,
  recommendedLanguages: z
    .array(
      z.object({
        language: nonEmptyString,
        reason: nonEmptyString,
      }),
    )
    .default([]),
  learningPaths: z
    .array(
      z.object({
        title: nonEmptyString,
        steps: z.array(nonEmptyString).min(1),
      }),
    )
    .default([]),
});

export const careerPlanResponseSchema = z.object({
  recommendations: z.array(careerRecommendationSchema).min(1),
  roadmap: careerRoadmapResponseSchema,
  skillGapReport: skillGapReportResponseSchema,
});

export const conceptExplanationResponseSchema = z.object({
  topic: nonEmptyString,
  summary: nonEmptyString,
  simpleExplanation: nonEmptyString,
  keyTakeaways: z.array(nonEmptyString).min(1),
  codeExample: z.string().default(''),
  practiceQuestion: nonEmptyString,
  nextStep: nonEmptyString,
});

export const codingChallengeResponseSchema = z.object({
  id: z.string().trim().optional().default(''),
  title: nonEmptyString,
  language: nonEmptyString,
  difficulty: difficultyEnum,
  prompt: nonEmptyString,
  hints: stringArray,
  sampleInput: z.string().default(''),
  sampleOutput: z.string().default(''),
  starterCode: z.string().default(''),
  solutionOutline: nonEmptyString,
});

export const projectBlueprintResponseSchema = z.object({
  title: nonEmptyString,
  problemStatement: nonEmptyString,
  aim: nonEmptyString,
  technologies: z.array(nonEmptyString).min(1),
  features: z.array(nonEmptyString).min(1),
  developmentSteps: z.array(nonEmptyString).min(1),
  expectedOutcome: nonEmptyString,
  difficulty: difficultyEnum,
});

export const projectsListResponseSchema = z.array(projectBlueprintResponseSchema).min(1);

export const opportunityMatchesResponseSchema = z.array(
  z.object({
    id: nonEmptyString,
    matchExplanation: nonEmptyString,
  }),
);

export const resumeDraftResponseSchema = z.object({
  targetRole: nonEmptyString,
  professionalSummary: nonEmptyString,
  skillsSummary: nonEmptyString,
  projectBullets: stringArray,
  resumeImprovements: stringArray,
  linkedinHeadline: nonEmptyString,
  professionalBio: nonEmptyString,
  linkedinSuggestions: stringArray,
  interviewQuestions: z
    .array(
      z.object({
        question: nonEmptyString,
        whyAsked: nonEmptyString,
        answerFramework: nonEmptyString,
        practiceTip: nonEmptyString,
      }),
    )
    .default([]),
});

export const agentTurnResponseSchema = z.object({
  reply: nonEmptyString,
  suggestedActions: z
    .array(
      z.object({
        id: z.string().trim().optional().default(''),
        title: nonEmptyString,
        description: nonEmptyString,
        estimatedTime: nonEmptyString,
        difficulty: difficultyEnum,
        phase: phaseEnum,
        skillTag: nonEmptyString,
      }),
    )
    .default([]),
});
