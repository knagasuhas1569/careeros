import { describe, expect, it } from 'vitest';
import { CURATED_OPPORTUNITIES } from '../../server/opportunities';
import {
  agentRequestSchema,
  identityRequestSchema,
  isSafeHttpsUrl,
  learnRequestSchema,
  portfolioProjectInputSchema,
  roadmapRegenerateSchema,
  safeHttpsUrlSchema,
  sanitizeText,
  studentProfileSchema,
} from './validation';

const validProfile = {
  consentAccepted: true as const,
  onboardingCompleted: true,
  fullName: 'Aarav Sharma',
  ageRange: '17–19',
  email: 'aarav@example.edu',
  country: 'India',
  state: 'Telangana',
  preferredLanguage: 'English',
  educationLevel: 'Undergraduate' as const,
  institutionName: 'JNTU Hyderabad',
  branchOrDepartment: 'Computer Science',
  currentYear: '2nd Year',
  academicInterests: 'Algorithms and Distributed Systems',
  favoriteSubjects: 'Mathematics, Data Structures',
  careerInterests: ['Software Development', 'Artificial Intelligence'],
  skills: [
    { name: 'C Programming', level: 'Intermediate' as const },
    { name: 'Python', level: 'Beginner' as const },
  ],
  dreamCareer: 'Full-Stack Software Engineer',
  sixMonthGoal: 'Build two full-stack web apps and prepare for summer internships.',
  mainGoal: 'Get an internship' as const,
  dailyLearningTime: '1–2 hours',
  learningMethod: 'Hands-on projects & interactive coding',
  learningPace: 'Balanced',
  difficultyLevel: 'Beginner-friendly',
};

describe('CareerNova AI Validation & Security Schemas', () => {
  it('accepts a valid complete student onboarding profile', () => {
    const result = studentProfileSchema.safeParse(validProfile);
    expect(result.success).toBe(true);
  });

  it('rejects profile saving without explicit data storage consent', () => {
    const result = studentProfileSchema.safeParse({
      ...validProfile,
      consentAccepted: false,
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email formats when optional email is provided', () => {
    const result = studentProfileSchema.safeParse({
      ...validProfile,
      email: 'not-an-email',
    });
    expect(result.success).toBe(false);
  });

  it('allows valid https GitHub URLs and empty optional URLs', () => {
    expect(safeHttpsUrlSchema.safeParse('').success).toBe(true);
    expect(safeHttpsUrlSchema.safeParse('https://github.com/student/careernova').success).toBe(true);
  });

  it('blocks XSS and non-HTTPS URL schemes in portfolio links', () => {
    expect(safeHttpsUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(safeHttpsUrlSchema.safeParse('data:text/html,<script>alert(1)</script>').success).toBe(false);
    expect(safeHttpsUrlSchema.safeParse('http://insecure-site.com/repo').success).toBe(false);
  });

  it('validates portfolio projects and blocks invalid URLs', () => {
    const valid = portfolioProjectInputSchema.safeParse({
      title: 'Student Expense Tracker',
      problemStatement: 'Students struggle to budget monthly hostel expenses.',
      aim: 'Build a CLI and web ledger in C and Python.',
      technologies: ['C', 'SQLite'],
      features: ['Monthly summary', 'CSV export'],
      developmentSteps: ['Design data struct', 'Implement file persistence'],
      expectedOutcome: 'Working CLI ledger with automated unit tests.',
      difficulty: 'Beginner',
      status: 'In Progress',
      githubUrl: 'https://github.com/aarav/expense-tracker',
    });
    expect(valid.success).toBe(true);

    const malicious = portfolioProjectInputSchema.safeParse({
      title: 'Evil Project',
      problemStatement: 'Testing URL injection',
      aim: 'Should fail validation',
      technologies: ['JS'],
      features: ['Test'],
      developmentSteps: ['Step 1'],
      expectedOutcome: 'Rejected',
      difficulty: 'Beginner',
      status: 'Planned',
      githubUrl: 'javascript:alert(document.cookie)',
    });
    expect(malicious.success).toBe(false);
  });

  it('validates AI Career Agent chat requests and rejects oversized payloads', () => {
    const validAgent = agentRequestSchema.safeParse({
      profile: validProfile,
      selectedCareerTitle: 'Software Engineer',
      completedTasksCount: 3,
      totalTasksCount: 8,
      projectTitles: ['CLI Tracker'],
      roadmapSummary: '30-day DSA & Web foundations',
      history: [{ role: 'user', content: 'Hi' }],
      message: 'What should I learn today?',
    });
    expect(validAgent.success).toBe(true);

    const oversized = agentRequestSchema.safeParse({
      profile: validProfile,
      selectedCareerTitle: 'Software Engineer',
      completedTasksCount: 0,
      totalTasksCount: 8,
      projectTitles: [],
      roadmapSummary: 'Summary',
      history: [],
      message: 'x'.repeat(2000),
    });
    expect(oversized.success).toBe(false);
  });

  it('ensures curated opportunities never omit status labels or use unsafe URLs', () => {
    expect(CURATED_OPPORTUNITIES.length).toBeGreaterThan(0);
    for (const opp of CURATED_OPPORTUNITIES) {
      expect(['Verified Program', 'Sample Demonstration']).toContain(opp.dataStatus);
      expect(opp.officialUrl.startsWith('https://')).toBe(true);
      expect(opp.deadlineNote.length).toBeGreaterThan(5);
    }
  });

  it('sanitizes angle brackets and checks safe HTTPS URLs strictly', () => {
    expect(sanitizeText('  <script>hello</script>  ')).toBe('scripthello/script');
    expect(isSafeHttpsUrl('https://mlh.io/seasons/2026/events')).toBe(true);
    expect(isSafeHttpsUrl('http://example.com')).toBe(false);
    expect(isSafeHttpsUrl('javascript:void(0)')).toBe(false);
    expect(isSafeHttpsUrl('')).toBe(false);
  });

  it('validates learn, identity, and roadmap regeneration request payloads', () => {
    expect(
      learnRequestSchema.safeParse({
        profile: validProfile,
        mode: 'explain',
        topic: 'Binary Search',
      }).success,
    ).toBe(true);

    expect(
      roadmapRegenerateSchema.safeParse({
        profile: validProfile,
        targetCareer: 'Data Engineer',
        completedTaskIds: ['task-1'],
      }).success,
    ).toBe(true);

    expect(
      identityRequestSchema.safeParse({
        profile: validProfile,
        selectedCareer: 'Software Engineer',
        projects: [
          {
            title: 'CLI Ledger',
            technologies: ['C'],
            expectedOutcome: 'Tracks expenses',
            status: 'Completed',
            githubUrl: 'https://github.com/student/ledger',
          },
        ],
        completedTasksCount: 2,
      }).success,
    ).toBe(true);
  });
});
