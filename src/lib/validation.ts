import { z } from 'zod';

export const EDUCATION_LEVELS = [
  'Class 10',
  'Intermediate',
  'Diploma',
  'Undergraduate',
  'Postgraduate',
  'Graduate',
] as const;

export const SKILL_LEVELS = ['Not Started', 'Beginner', 'Intermediate', 'Advanced'] as const;

export const MAIN_GOALS = [
  'Get an internship',
  'Get a placement',
  'Build projects',
  'Learn programming',
  'Prepare for competitive exams',
  'Start a business',
  'Explore career options',
  'Pursue higher education',
] as const;

export const safeHttpsUrlSchema = z
  .string()
  .trim()
  .max(300, 'URL must be at most 300 characters.')
  .refine(
    (val) => val === '' || /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(val),
    'URL must start with https:// and point to a valid domain.',
  );

export const skillEntrySchema = z.object({
  name: z.string().trim().min(1).max(60),
  level: z.enum(SKILL_LEVELS),
});

export const studentProfileSchema = z.object({
  consentAccepted: z.literal(true, {
    error: 'Please accept data storage consent to save your profile.',
  }),
  onboardingCompleted: z.boolean(),
  fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(120),
  ageRange: z.string().trim().max(40).optional().default(''),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Please enter a valid email address.')
    .optional()
    .default(''),
  country: z.string().trim().min(2, 'Please enter your country.').max(80),
  state: z.string().trim().min(2, 'Please enter your state or region.').max(80),
  preferredLanguage: z.string().trim().min(2, 'Please select a preferred language.').max(50),
  educationLevel: z.enum(EDUCATION_LEVELS),
  institutionName: z.string().trim().max(140).optional().default(''),
  branchOrDepartment: z.string().trim().min(2, 'Please specify your branch, stream, or department.').max(100),
  currentYear: z.string().trim().min(1, 'Please specify your current year or grade.').max(50),
  academicInterests: z.string().trim().min(2, 'Please share your academic interests.').max(300),
  favoriteSubjects: z.string().trim().min(2, 'Please list your favorite subjects.').max(300),
  careerInterests: z
    .array(z.string().trim().min(1).max(60))
    .min(1, 'Select at least one career interest.')
    .max(15),
  skills: z.array(skillEntrySchema).min(1, 'Select at least one skill level.').max(30),
  dreamCareer: z.string().trim().min(2, 'Please enter your dream career or exploration target.').max(120),
  sixMonthGoal: z.string().trim().min(5, 'Describe what you want to achieve in the next 6 months.').max(300),
  mainGoal: z.enum(MAIN_GOALS),
  dailyLearningTime: z.string().trim().min(2).max(50),
  learningMethod: z.string().trim().min(2).max(80),
  learningPace: z.string().trim().min(2).max(40),
  difficultyLevel: z.string().trim().min(2).max(40),
});

export const portfolioProjectInputSchema = z.object({
  title: z.string().trim().min(2).max(140),
  problemStatement: z.string().trim().min(5).max(600),
  aim: z.string().trim().min(5).max(400),
  technologies: z.array(z.string().trim().min(1).max(50)).min(1).max(20),
  features: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
  developmentSteps: z.array(z.string().trim().min(1).max(250)).min(1).max(25),
  expectedOutcome: z.string().trim().min(5).max(400),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  status: z.enum(['Planned', 'In Progress', 'Completed']),
  githubUrl: safeHttpsUrlSchema.optional().default(''),
});

export const agentRequestSchema = z.object({
  profile: studentProfileSchema,
  selectedCareerTitle: z.string().trim().max(120),
  completedTasksCount: z.number().int().min(0).max(500),
  totalTasksCount: z.number().int().min(0).max(500),
  projectTitles: z.array(z.string().trim().max(140)).max(30),
  roadmapSummary: z.string().trim().max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .max(12),
  message: z.string().trim().min(1, 'Please enter a message.').max(1500),
});

export const learnRequestSchema = z.object({
  profile: studentProfileSchema,
  mode: z.enum(['explain', 'challenge', 'skill-gap']),
  topic: z.string().trim().max(200).optional().default(''),
  targetCareer: z.string().trim().max(120).optional().default(''),
  preferredLanguage: z.string().trim().max(50).optional().default('Python'),
});

export const projectsRecommendSchema = z.object({
  profile: studentProfileSchema,
  selectedCareer: z.string().trim().max(120),
  focusSkill: z.string().trim().max(80).optional().default(''),
});

export const identityRequestSchema = z.object({
  profile: studentProfileSchema,
  selectedCareer: z.string().trim().max(120),
  projects: z
    .array(
      z.object({
        title: z.string().trim().max(140),
        technologies: z.array(z.string().trim().max(50)).max(15),
        expectedOutcome: z.string().trim().max(400),
        status: z.enum(['Planned', 'In Progress', 'Completed']),
        githubUrl: safeHttpsUrlSchema.optional().default(''),
      }),
    )
    .max(20),
  completedTasksCount: z.number().int().min(0).max(500),
  mode: z.enum(['all', 'resume', 'linkedin', 'interview']).optional().default('all'),
  targetRole: z.string().trim().max(120).optional().default(''),
});

export const roadmapRegenerateSchema = z.object({
  profile: studentProfileSchema,
  targetCareer: z.string().trim().min(2).max(120),
  completedTaskIds: z.array(z.string().trim().max(80)).max(200),
});

export function sanitizeText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}

export function isSafeHttpsUrl(input: string): boolean {
  const trimmed = input.trim();
  return /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed);
}

