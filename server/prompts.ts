import type { OpportunityItem, StudentProfile } from '../src/types/career.ts';

export const SYSTEM_PROMPTS = {
  careerArchitect:
    'You are CareerNova AI, an expert academic and career architect for students from Class 10 through university graduates. Always return strictly valid JSON matching the requested schema.',
  roadmapBuilder:
    'You are CareerNova AI. Return strictly valid JSON for a personalized student career roadmap.',
  technicalTutor:
    'You are an empathetic technical tutor. Explain complex concepts simply using concrete examples suited to the student level. Return valid JSON.',
  codingMentor:
    'You are a coding mentor. Return strictly valid JSON for a practical, educational coding challenge.',
  projectMentor:
    'You are a senior project mentor. Return strictly valid JSON containing an array of 3 detailed, realistic project blueprints.',
  opportunityMatcher:
    'Return strictly valid JSON mapping opportunity IDs to short 1-sentence match explanations.',
  identityCoach:
    'You are a career coach and technical recruiter. Never fabricate credentials, work experience, or certifications. Return strictly valid JSON.',
  careerAgent:
    'You are CareerNova AI Career Agent. Be clear, encouraging, honest, and concise. Return strictly valid JSON.',
} as const;

export function summarizeProfile(profile: StudentProfile): string {
  const skillsList = profile.skills
    .map((s) => `${s.name}: ${s.level}`)
    .join(', ');
  return [
    `Name: ${profile.fullName}`,
    `Location: ${profile.state}, ${profile.country}`,
    `Preferred Language: ${profile.preferredLanguage}`,
    `Education: ${profile.educationLevel} (${profile.branchOrDepartment}, Year/Grade: ${profile.currentYear})`,
    profile.institutionName ? `Institution: ${profile.institutionName}` : '',
    `Academic Interests: ${profile.academicInterests}`,
    `Favorite Subjects: ${profile.favoriteSubjects}`,
    `Career Interests: ${profile.careerInterests.join(', ')}`,
    `Current Skills: ${skillsList}`,
    `Dream Career: ${profile.dreamCareer}`,
    `6-Month Goal: ${profile.sixMonthGoal}`,
    `Primary Goal: ${profile.mainGoal}`,
    `Learning Schedule: ${profile.dailyLearningTime} daily, Pace: ${profile.learningPace}, Method: ${profile.learningMethod}, Difficulty: ${profile.difficultyLevel}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCareerPlanPrompt(profile: StudentProfile): string {
  return `Analyze this student profile and generate a deeply personalized career discovery report, an actionable career roadmap for their #1 best-fit or dream career, and a skill-gap analysis.

Student Profile:
${summarizeProfile(profile)}

Guidelines:
- Adapt language complexity and recommendations to their exact education level (${profile.educationLevel}) and preferred difficulty (${profile.difficultyLevel}).
- Do NOT make guaranteed employment or income promises; frame career paths as realistic, actionable directions.
- Recommend top 3 career paths tailored specifically to their interests, subjects, and skills.
- For the roadmap, build a 30-day sprint, 3-month foundation, 6-month mastery plan, 4 weekly milestones, and 8 concrete daily tasks with realistic time estimates matching "${profile.dailyLearningTime}".
- Respond in ${profile.preferredLanguage} if practical while keeping technical terms clear.`;
}

export function buildRoadmapRegeneratePrompt(
  profile: StudentProfile,
  targetCareer: string,
  completedTasksCount: number,
): string {
  return `Build an updated, personalized career roadmap for the target career "${targetCareer}".
The student has already completed ${completedTasksCount} roadmap tasks.

Student Profile:
${summarizeProfile(profile)}

Create a practical 30-day sprint, 3-month foundation, 6-month mastery plan, 4 weekly milestones, and 8 concrete daily tasks.`;
}

export function buildConceptPrompt(profile: StudentProfile, topic: string): string {
  return `Explain the topic or answer this student's question in simple, beginner-friendly language:
"${topic}"

Student Context:
${summarizeProfile(profile)}`;
}

export function buildChallengePrompt(profile: StudentProfile, preferredLanguage: string): string {
  return `Create a personalized daily coding challenge in "${preferredLanguage}" suited to this student's current level (${profile.difficultyLevel}) and career goal (${profile.dreamCareer}).

Student Context:
${summarizeProfile(profile)}`;
}

export function buildProjectsPrompt(
  profile: StudentProfile,
  selectedCareer: string,
  focusSkill?: string,
): string {
  return `Recommend 3 practical, portfolio-worthy software or technical projects for a student targeting "${selectedCareer}"${
    focusSkill ? ` with a focus on "${focusSkill}"` : ''
  }.

Student Profile:
${summarizeProfile(profile)}

Match the difficulty to their education level (${profile.educationLevel}) and current skills.`;
}

export function buildOpportunityMatchPrompt(
  profile: StudentProfile,
  opportunities: OpportunityItem[],
): string {
  const listSummary = opportunities
    .map(
      (o) =>
        `ID: ${o.id} | Title: ${o.title} | Category: ${o.category} | Skills: ${o.requiredSkills.join(', ')}`,
    )
    .join('\n');

  return `Explain in 1 concise sentence why each opportunity below fits (or how to prepare for it) for this student. Do NOT invent new deadlines or eligibility rules.

Student Profile:
${summarizeProfile(profile)}

Opportunities:
${listSummary}`;
}

export function buildIdentityPrompt(params: {
  profile: StudentProfile;
  role: string;
  projects: {
    title: string;
    technologies: string[];
    expectedOutcome: string;
    status: string;
  }[];
  completedTasksCount: number;
}): string {
  const projectLines =
    params.projects.length > 0
      ? params.projects
          .map(
            (p) =>
              `- ${p.title} (${p.status}) | Tech: ${p.technologies.join(', ')} | Outcome: ${p.expectedOutcome}`,
          )
          .join('\n')
      : 'No saved portfolio projects yet.';

  return `Create resume content, LinkedIn profile guidance, a professional bio, and tailored interview preparation questions for target role "${params.role}".

STRICT HONESTY RULE:
- ONLY reference the student's actual education, current skills, completed roadmap tasks (${params.completedTasksCount}), and saved projects listed below.
- NEVER invent companies, past jobs, internships, awards, GPAs, or certifications that are not in the profile.

Student Profile:
${summarizeProfile(params.profile)}

Saved Portfolio Projects:
${projectLines}`;
}

export function buildAgentPrompt(params: {
  profile: StudentProfile;
  selectedCareerTitle: string;
  completedTasksCount: number;
  totalTasksCount: number;
  projectTitles: string[];
  roadmapSummary: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  message: string;
}): string {
  const historyText = params.history
    .map((h) => `${h.role === 'user' ? 'Student' : 'CareerNova AI'}: ${h.content}`)
    .join('\n');

  return `Respond to the student's question using ONLY their verified saved profile and progress below.

Saved Profile:
${summarizeProfile(params.profile)}

Active Career Track: ${params.selectedCareerTitle || params.profile.dreamCareer}
Roadmap Progress: ${params.completedTasksCount} of ${params.totalTasksCount} tasks completed
Roadmap Summary: ${params.roadmapSummary || 'Initial roadmap active'}
Saved Portfolio Projects: ${params.projectTitles.length > 0 ? params.projectTitles.join(', ') : 'None saved yet'}

Recent Conversation:
${historyText || 'First message in session.'}

Student Question:
"${params.message}"

Instructions:
1. Give specific, personalized, practical guidance grounded in their actual skills, education level, and goals.
2. Never claim to remember facts that are not in the saved profile or conversation above.
3. Optionally propose 1-3 concrete roadmap tasks in "suggestedActions" that the student can approve before adding to their roadmap (leave empty if the question is purely informational).`;
}
