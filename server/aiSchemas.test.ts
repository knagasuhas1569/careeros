import { describe, expect, it } from 'vitest';
import {
  agentTurnResponseSchema,
  careerPlanResponseSchema,
  careerRoadmapResponseSchema,
  resumeDraftResponseSchema,
} from './aiSchemas';
import { buildAgentPrompt, buildCareerPlanPrompt, buildIdentityPrompt } from './prompts';
import type { StudentProfile } from '../src/types/career';

const testProfile: StudentProfile = {
  consentAccepted: true,
  onboardingCompleted: true,
  fullName: 'Rohan Verma',
  ageRange: '20–22',
  email: 'rohan@example.edu',
  country: 'India',
  state: 'Maharashtra',
  preferredLanguage: 'English',
  educationLevel: 'Undergraduate',
  institutionName: 'COEP',
  branchOrDepartment: 'Information Technology',
  currentYear: '3rd Year',
  academicInterests: 'Distributed Systems',
  favoriteSubjects: 'Databases, Networks',
  careerInterests: ['Software Development'],
  skills: [{ name: 'Python', level: 'Intermediate' }],
  dreamCareer: 'Cloud Backend Engineer',
  sixMonthGoal: 'Build a production REST service and practice DSA daily.',
  mainGoal: 'Get a placement',
  dailyLearningTime: '2–4 hours',
  learningMethod: 'Hands-on projects & interactive coding',
  learningPace: 'Balanced',
  difficultyLevel: 'Intermediate',
};

describe('AI Response Schemas & Prompt Builders', () => {
  it('validates and normalizes roadmap task difficulty and phase enums', () => {
    const parsed = careerRoadmapResponseSchema.safeParse({
      careerTitle: 'Cloud Backend Engineer',
      summary: 'Focused 6-month plan',
      plan30Day: ['Learn HTTP and REST fundamentals'],
      plan3Month: ['Build API service with PostgreSQL'],
      plan6Month: ['Deploy containerized service'],
      weeklyMilestones: [
        { week: 'Week 1', milestone: 'REST API core', focusSkills: ['Python', 'SQL'] },
      ],
      dailyTasks: [
        {
          id: '',
          title: 'Build first FastAPI endpoint',
          description: 'Create health and user endpoints',
          estimatedTime: '60 mins',
          difficulty: 'UnexpectedValue',
          phase: 'UnknownPhase',
          weekLabel: 'Week 1',
          skillTag: 'Python',
        },
      ],
      skillsToLearn: ['Docker', 'SQL'],
      recommendedProjects: ['Task Queue Service'],
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.dailyTasks[0].difficulty).toBe('Beginner');
      expect(parsed.data.dailyTasks[0].phase).toBe('30-Day Sprint');
    }
  });

  it('rejects incomplete AI career plan responses missing required sections', () => {
    const invalid = careerPlanResponseSchema.safeParse({
      recommendations: [],
      roadmap: {},
    });
    expect(invalid.success).toBe(false);
  });

  it('validates agent turn responses and normalizes suggested task phases', () => {
    const parsed = agentTurnResponseSchema.safeParse({
      reply: 'Focus on SQL indexing and REST error handling this week.',
      suggestedActions: [
        {
          id: '1',
          title: 'Practice SQL Joins',
          description: 'Solve 5 join exercises',
          estimatedTime: '45 mins',
          difficulty: 'Intermediate',
          phase: '3-Month Foundation',
          skillTag: 'SQL',
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('validates resume draft responses and rejects empty summaries', () => {
    const invalid = resumeDraftResponseSchema.safeParse({
      targetRole: 'Backend Engineer',
      professionalSummary: '',
    });
    expect(invalid.success).toBe(false);
  });

  it('builds grounded prompts without losing profile context', () => {
    const planPrompt = buildCareerPlanPrompt(testProfile);
    expect(planPrompt).toContain('Rohan Verma');
    expect(planPrompt).toContain('2–4 hours');

    const identityPrompt = buildIdentityPrompt({
      profile: testProfile,
      role: 'Backend Engineer',
      projects: [],
      completedTasksCount: 4,
    });
    expect(identityPrompt).toContain('NEVER invent companies');
    expect(identityPrompt).toContain('completed roadmap tasks (4)');

    const agentPrompt = buildAgentPrompt({
      profile: testProfile,
      selectedCareerTitle: 'Cloud Backend Engineer',
      completedTasksCount: 2,
      totalTasksCount: 8,
      projectTitles: ['URL Shortener'],
      roadmapSummary: 'Foundations',
      history: [{ role: 'user', content: 'Hello' }],
      message: 'What next?',
    });
    expect(agentPrompt).toContain('URL Shortener');
    expect(agentPrompt).toContain('2 of 8 tasks completed');
  });
});
