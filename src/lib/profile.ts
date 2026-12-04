import type { ResumeDraft, StudentProfile } from '../types/career';

export function computeProfileCompletion(profile: StudentProfile): number {
  const fields = [
    profile.fullName,
    profile.country,
    profile.state,
    profile.preferredLanguage,
    profile.educationLevel,
    profile.branchOrDepartment,
    profile.currentYear,
    profile.academicInterests,
    profile.favoriteSubjects,
    profile.careerInterests.length > 0 ? 'ok' : '',
    profile.skills.some((s) => s.level !== 'Not Started') ? 'ok' : '',
    profile.dreamCareer,
    profile.sixMonthGoal,
    profile.ageRange || '',
    profile.email || '',
    profile.institutionName || '',
  ];
  const filled = fields.filter((f) => String(f).trim().length > 0).length;
  return Math.round((filled / fields.length) * 100);
}

export function createEmptyResumeDraft(
  profile: StudentProfile,
  careerTitle: string,
): ResumeDraft {
  const targetRole = careerTitle || profile.dreamCareer;
  return {
    targetRole,
    professionalSummary: `${profile.educationLevel} student in ${profile.branchOrDepartment} focused on ${targetRole}.`,
    skillsSummary: profile.skills
      .filter((s) => s.level !== 'Not Started')
      .map((s) => `${s.name} (${s.level})`)
      .join(', '),
    projectBullets: [],
    resumeImprovements: [],
    linkedinHeadline: `${profile.educationLevel} ${profile.branchOrDepartment} Student | Aspiring ${targetRole}`,
    professionalBio: '',
    linkedinSuggestions: [],
    interviewQuestions: [],
  };
}
