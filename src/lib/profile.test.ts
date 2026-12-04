import { describe, expect, it } from 'vitest';
import { computeProfileCompletion, createEmptyResumeDraft } from './profile';
import { moduleFromPathname } from './routes';
import type { StudentProfile } from '../types/career';

const sampleProfile: StudentProfile = {
  consentAccepted: true,
  onboardingCompleted: true,
  fullName: 'Priya Nair',
  ageRange: '17–19',
  email: 'priya@example.edu',
  country: 'India',
  state: 'Kerala',
  preferredLanguage: 'English',
  educationLevel: 'Undergraduate',
  institutionName: 'CET Trivandrum',
  branchOrDepartment: 'Computer Science',
  currentYear: '2nd Year',
  academicInterests: 'Systems Programming',
  favoriteSubjects: 'Algorithms, Operating Systems',
  careerInterests: ['Software Development', 'Artificial Intelligence'],
  skills: [
    { name: 'C Programming', level: 'Intermediate' },
    { name: 'Python', level: 'Not Started' },
  ],
  dreamCareer: 'Backend Systems Engineer',
  sixMonthGoal: 'Build two backend APIs and contribute to open source.',
  mainGoal: 'Get an internship',
  dailyLearningTime: '1–2 hours',
  learningMethod: 'Hands-on projects & interactive coding',
  learningPace: 'Balanced',
  difficultyLevel: 'Beginner-friendly',
};

describe('Profile & Route Helpers', () => {
  it('computes 100% profile completion when all optional and required fields are filled', () => {
    expect(computeProfileCompletion(sampleProfile)).toBe(100);
  });

  it('reduces completion percentage when optional fields and active skills are missing', () => {
    const minimal: StudentProfile = {
      ...sampleProfile,
      ageRange: '',
      email: '',
      institutionName: '',
      skills: [{ name: 'Python', level: 'Not Started' }],
    };
    const pct = computeProfileCompletion(minimal);
    expect(pct).toBeLessThan(100);
    expect(pct).toBeGreaterThan(60);
  });

  it('creates an honest empty resume draft grounded in active skills', () => {
    const draft = createEmptyResumeDraft(sampleProfile, 'Systems Engineer');
    expect(draft.targetRole).toBe('Systems Engineer');
    expect(draft.skillsSummary).toContain('C Programming (Intermediate)');
    expect(draft.skillsSummary).not.toContain('Python');
    expect(draft.projectBullets).toEqual([]);
  });

  it('resolves known workspace routes cleanly and falls back to dashboard', () => {
    expect(moduleFromPathname('/roadmap')).toBe('roadmap');
    expect(moduleFromPathname('/Opportunities/')).toBe('opportunities');
    expect(moduleFromPathname('/agent')).toBe('agent');
    expect(moduleFromPathname('/')).toBe('dashboard');
    expect(moduleFromPathname('/unknown-route')).toBe('dashboard');
  });
});
