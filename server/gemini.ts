import { GoogleGenAI, Type } from '@google/genai';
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

function summarizeProfile(profile: StudentProfile): string {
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

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    throw new Error(fallbackMsg);
  }
}

export async function generateInitialCareerPlan(profile: StudentProfile): Promise<{
  recommendations: CareerRecommendation[];
  roadmap: CareerRoadmap;
  skillGapReport: SkillGapReport;
}> {
  const ai = getAiClient();
  const profileSummary = summarizeProfile(profile);

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Analyze this student profile and generate a deeply personalized career discovery report, an actionable career roadmap for their #1 best-fit or dream career, and a skill-gap analysis.

Student Profile:
${profileSummary}

Guidelines:
- Adapt language complexity and recommendations to their exact education level (${profile.educationLevel}) and preferred difficulty (${profile.difficultyLevel}).
- Do NOT make guaranteed employment or income promises; frame career paths as realistic, actionable directions.
- Recommend top 3 career paths tailored specifically to their interests, subjects, and skills.
- For the roadmap, build a 30-day sprint, 3-month foundation, 6-month mastery plan, 4 weekly milestones, and 8 concrete daily tasks with realistic time estimates matching "${profile.dailyLearningTime}".
- Respond in ${profile.preferredLanguage} if practical while keeping technical terms clear.`,
    config: {
      systemInstruction:
        'You are CareerNova AI, an expert academic and career architect for students from Class 10 through university graduates. Always return strictly valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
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
          roadmap: {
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
          },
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
    },
  });

  const parsed = parseJsonSafe<{
    recommendations: CareerRecommendation[];
    roadmap: CareerRoadmap;
    skillGapReport: SkillGapReport;
  }>(response.text, 'Failed to parse AI career plan response.');

  // Normalize difficulty & phase enums safely
  parsed.roadmap.dailyTasks = (parsed.roadmap.dailyTasks || []).map((t, idx) => ({
    ...t,
    id: t.id || `task-${Date.now()}-${idx}`,
    difficulty:
      t.difficulty === 'Intermediate' || t.difficulty === 'Advanced' ? t.difficulty : 'Beginner',
    phase:
      t.phase === '3-Month Foundation' || t.phase === '6-Month Mastery'
        ? t.phase
        : '30-Day Sprint',
  }));

  return parsed;
}

export async function regenerateRoadmapForCareer(
  profile: StudentProfile,
  targetCareer: string,
  completedTaskIds: string[],
): Promise<CareerRoadmap> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Build an updated, personalized career roadmap for the target career "${targetCareer}".
The student has already completed ${completedTaskIds.length} roadmap tasks.

Student Profile:
${summarizeProfile(profile)}

Create a practical 30-day sprint, 3-month foundation, 6-month mastery plan, 4 weekly milestones, and 8 concrete daily tasks.`,
    config: {
      systemInstruction:
        'You are CareerNova AI. Return strictly valid JSON for a personalized student career roadmap.',
      responseMimeType: 'application/json',
      responseSchema: {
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
      },
    },
  });

  const roadmap = parseJsonSafe<CareerRoadmap>(response.text, 'Failed to regenerate roadmap.');
  roadmap.dailyTasks = (roadmap.dailyTasks || []).map((t, idx) => ({
    ...t,
    id: `task-${Date.now()}-${idx}`,
    difficulty:
      t.difficulty === 'Intermediate' || t.difficulty === 'Advanced' ? t.difficulty : 'Beginner',
    phase:
      t.phase === '3-Month Foundation' || t.phase === '6-Month Mastery'
        ? t.phase
        : '30-Day Sprint',
  }));
  return roadmap;
}

export async function generateConceptExplanation(
  profile: StudentProfile,
  topic: string,
): Promise<ConceptExplanation> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Explain the topic or answer this student's question in simple, beginner-friendly language:
"${topic}"

Student Context:
${summarizeProfile(profile)}`,
    config: {
      systemInstruction:
        'You are an empathetic technical tutor. Explain complex concepts simply using concrete examples suited to the student level. Return valid JSON.',
      responseMimeType: 'application/json',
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
    },
  });

  return parseJsonSafe<ConceptExplanation>(response.text, 'Failed to generate concept explanation.');
}

export async function generateCodingChallenge(
  profile: StudentProfile,
  preferredLanguage: string,
): Promise<CodingChallenge> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Create a personalized daily coding challenge in "${preferredLanguage}" suited to this student's current level (${profile.difficultyLevel}) and career goal (${profile.dreamCareer}).

Student Context:
${summarizeProfile(profile)}`,
    config: {
      systemInstruction:
        'You are a coding mentor. Return strictly valid JSON for a practical, educational coding challenge.',
      responseMimeType: 'application/json',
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
    },
  });

  const challenge = parseJsonSafe<CodingChallenge>(response.text, 'Failed to generate coding challenge.');
  return {
    ...challenge,
    id: challenge.id || `challenge-${Date.now()}`,
    difficulty:
      challenge.difficulty === 'Intermediate' || challenge.difficulty === 'Advanced'
        ? challenge.difficulty
        : 'Beginner',
  };
}

export async function generateProjectRecommendations(
  profile: StudentProfile,
  selectedCareer: string,
  focusSkill?: string,
): Promise<Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>[]> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Recommend 3 practical, portfolio-worthy software or technical projects for a student targeting "${selectedCareer}"${
      focusSkill ? ` with a focus on "${focusSkill}"` : ''
    }.

Student Profile:
${summarizeProfile(profile)}

Match the difficulty to their education level (${profile.educationLevel}) and current skills.`,
    config: {
      systemInstruction:
        'You are a senior project mentor. Return strictly valid JSON containing an array of 3 detailed, realistic project blueprints.',
      responseMimeType: 'application/json',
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
    },
  });

  const items = parseJsonSafe<Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>[]>(
    response.text,
    'Failed to generate project recommendations.',
  );

  return items.slice(0, 3).map((item) => ({
    ...item,
    difficulty:
      item.difficulty === 'Intermediate' || item.difficulty === 'Advanced'
        ? item.difficulty
        : 'Beginner',
  }));
}

export async function generateOpportunityMatchReasons(
  profile: StudentProfile,
  opportunities: OpportunityItem[],
): Promise<Record<string, string>> {
  const ai = getAiClient();
  const listSummary = opportunities
    .map((o) => `ID: ${o.id} | Title: ${o.title} | Category: ${o.category} | Skills: ${o.requiredSkills.join(', ')}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Explain in 1 concise sentence why each opportunity below fits (or how to prepare for it) for this student. Do NOT invent new deadlines or eligibility rules.

Student Profile:
${summarizeProfile(profile)}

Opportunities:
${listSummary}`,
    config: {
      systemInstruction:
        'Return strictly valid JSON mapping opportunity IDs to short 1-sentence match explanations.',
      responseMimeType: 'application/json',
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
    },
  });

  const matches = parseJsonSafe<{ id: string; matchExplanation: string }[]>(
    response.text,
    'Failed to match opportunities.',
  );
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
  const ai = getAiClient();
  const projectLines =
    projects.length > 0
      ? projects
          .map(
            (p) =>
              `- ${p.title} (${p.status}) | Tech: ${p.technologies.join(', ')} | Outcome: ${p.expectedOutcome}`,
          )
          .join('\n')
      : 'No saved portfolio projects yet.';

  const role = targetRole || selectedCareer || profile.dreamCareer;

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Create resume content, LinkedIn profile guidance, a professional bio, and tailored interview preparation questions for target role "${role}".

STRICT HONESTY RULE:
- ONLY reference the student's actual education, current skills, completed roadmap tasks (${completedTasksCount}), and saved projects listed below.
- NEVER invent companies, past jobs, internships, awards, GPAs, or certifications that are not in the profile.

Student Profile:
${summarizeProfile(profile)}

Saved Portfolio Projects:
${projectLines}`,
    config: {
      systemInstruction:
        'You are a career coach and technical recruiter. Never fabricate credentials, work experience, or certifications. Return strictly valid JSON.',
      responseMimeType: 'application/json',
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
    },
  });

  return parseJsonSafe<ResumeDraft>(response.text, 'Failed to generate professional identity assets.');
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
  const ai = getAiClient();
  const historyText = params.history
    .map((h) => `${h.role === 'user' ? 'Student' : 'CareerNova AI'}: ${h.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: `Respond to the student's question using ONLY their verified saved profile and progress below.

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
3. Optionally propose 1-3 concrete roadmap tasks in "suggestedActions" that the student can approve before adding to their roadmap (leave empty if the question is purely informational).`,
    config: {
      systemInstruction:
        'You are CareerNova AI Career Agent. Be clear, encouraging, honest, and concise. Return strictly valid JSON.',
      responseMimeType: 'application/json',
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
    },
  });

  const parsed = parseJsonSafe<{
    reply: string;
    suggestedActions: AgentActionProposal[];
  }>(response.text, 'Failed to generate AI career agent response.');

  return {
    reply: parsed.reply,
    suggestedActions: (parsed.suggestedActions || []).slice(0, 3).map((a, idx) => ({
      ...a,
      id: `agent-task-${Date.now()}-${idx}`,
      difficulty:
        a.difficulty === 'Intermediate' || a.difficulty === 'Advanced' ? a.difficulty : 'Beginner',
      phase:
        a.phase === '3-Month Foundation' || a.phase === '6-Month Mastery'
          ? a.phase
          : '30-Day Sprint',
    })),
  };
}
