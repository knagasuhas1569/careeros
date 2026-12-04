export type EducationLevel =
  | 'Class 10'
  | 'Intermediate'
  | 'Diploma'
  | 'Undergraduate'
  | 'Postgraduate'
  | 'Graduate';

export type SkillLevel = 'Not Started' | 'Beginner' | 'Intermediate' | 'Advanced';

export type MainGoal =
  | 'Get an internship'
  | 'Get a placement'
  | 'Build projects'
  | 'Learn programming'
  | 'Prepare for competitive exams'
  | 'Start a business'
  | 'Explore career options'
  | 'Pursue higher education';

export interface SkillEntry {
  name: string;
  level: SkillLevel;
}

export interface StudentProfile {
  consentAccepted: boolean;
  onboardingCompleted: boolean;
  fullName: string;
  ageRange?: string;
  email?: string;
  country: string;
  state: string;
  preferredLanguage: string;
  educationLevel: EducationLevel;
  institutionName?: string;
  branchOrDepartment: string;
  currentYear: string;
  academicInterests: string;
  favoriteSubjects: string;
  careerInterests: string[];
  skills: SkillEntry[];
  dreamCareer: string;
  sixMonthGoal: string;
  mainGoal: MainGoal;
  dailyLearningTime: string;
  learningMethod: string;
  learningPace: string;
  difficultyLevel: string;
}

export interface CareerRecommendation {
  title: string;
  description: string;
  whyItMatches: string;
  technicalSkills: string[];
  softSkills: string[];
  learningResources: string[];
  beginnerProjects: string[];
  nextSteps: string[];
  progressionPath: string[];
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  estimatedTime: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  phase: '30-Day Sprint' | '3-Month Foundation' | '6-Month Mastery';
  weekLabel: string;
  skillTag: string;
}

export interface CareerRoadmap {
  careerTitle: string;
  summary: string;
  plan30Day: string[];
  plan3Month: string[];
  plan6Month: string[];
  weeklyMilestones: { week: string; milestone: string; focusSkills: string[] }[];
  dailyTasks: RoadmapTask[];
  skillsToLearn: string[];
  recommendedProjects: string[];
}

export interface CodingChallenge {
  id: string;
  title: string;
  language: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  prompt: string;
  hints: string[];
  sampleInput: string;
  sampleOutput: string;
  starterCode: string;
  solutionOutline: string;
}

export interface ConceptExplanation {
  topic: string;
  summary: string;
  simpleExplanation: string;
  keyTakeaways: string[];
  codeExample: string;
  practiceQuestion: string;
  nextStep: string;
}

export interface SkillGapReport {
  targetCareer: string;
  strongSkills: string[];
  missingSkills: string[];
  recommendedLanguages: { language: string; reason: string }[];
  learningPaths: { title: string; steps: string[] }[];
}

export interface LearningProgress {
  completedChallengeIds: string[];
  completedTopics: string[];
  completedMilestones?: string[];
  skillGapReport?: SkillGapReport;
  lastChallenge?: CodingChallenge;
}

export interface PortfolioProject {
  id: string;
  title: string;
  problemStatement: string;
  aim: string;
  technologies: string[];
  features: string[];
  developmentSteps: string[];
  expectedOutcome: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'Planned' | 'In Progress' | 'Completed';
  githubUrl?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  category:
    | 'Hackathon'
    | 'Internship'
    | 'Competition'
    | 'Scholarship'
    | 'Workshop'
    | 'Fellowship'
    | 'Developer Event';
  eligibility: string;
  requiredSkills: string[];
  deadlineNote: string;
  officialUrl: string;
  dataStatus: 'Verified Program' | 'Sample Demonstration';
  description: string;
  matchExplanation?: string;
}

export interface InterviewQuestion {
  question: string;
  whyAsked: string;
  answerFramework: string;
  practiceTip: string;
}

export interface ResumeDraft {
  targetRole: string;
  professionalSummary: string;
  skillsSummary: string;
  projectBullets: string[];
  resumeImprovements: string[];
  linkedinHeadline: string;
  professionalBio: string;
  linkedinSuggestions: string[];
  interviewQuestions: InterviewQuestion[];
}

export interface AgentActionProposal {
  id: string;
  title: string;
  description: string;
  estimatedTime: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  phase: '30-Day Sprint' | '3-Month Foundation' | '6-Month Mastery';
  skillTag: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedActions?: AgentActionProposal[];
  createdAt: string;
}

export interface CareerWorkspace {
  selectedCareerTitle: string;
  careerRecommendations: CareerRecommendation[];
  roadmap: CareerRoadmap;
  completedTaskIds: string[];
  learningProgress: LearningProgress;
  resumeDraft: ResumeDraft;
}
