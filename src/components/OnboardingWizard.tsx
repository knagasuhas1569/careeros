import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Edit3,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EDUCATION_LEVELS, MAIN_GOALS, SKILL_LEVELS, studentProfileSchema } from '../lib/validation';
import { loadOnboardingDraft, saveOnboardingDraft } from '../lib/storage';
import { LoadingOrb } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedProgressBar,
  ModalTransition,
  TIMING,
  TRANSITION_EASE,
} from './PageTransitions';
import type { EducationLevel, MainGoal, SkillEntry, SkillLevel, StudentProfile } from '../types/career';

interface OnboardingWizardProps {
  initialProfile?: StudentProfile | null;
  userEmail?: string | null;
  userName?: string | null;
  isEditing?: boolean;
  onCancelEdit?: () => void;
  onComplete: (profile: StudentProfile) => Promise<void>;
}

const CAREER_INTEREST_OPTIONS = [
  'Software Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Web Development',
  'App Development',
  'Electronics',
  'Business and Entrepreneurship',
  'Government Jobs',
  'Research',
  'Higher Studies',
  'Other',
];

const DEFAULT_SKILL_NAMES = [
  'C Programming',
  'C++',
  'Python',
  'Java',
  'HTML/CSS',
  'JavaScript',
  'SQL',
  'Communication',
  'Problem Solving',
  'Leadership',
];

const STEP_TITLES = [
  'Personal Info',
  'Education',
  'Career Interests',
  'Current Skills',
  'Career Goals',
  'Learning Style',
  'Review & Launch',
];

const DEFAULT_PROFILE: StudentProfile = {
  consentAccepted: false,
  onboardingCompleted: false,
  fullName: '',
  ageRange: '',
  email: '',
  country: 'India',
  state: '',
  preferredLanguage: 'English',
  educationLevel: 'Undergraduate',
  institutionName: '',
  branchOrDepartment: '',
  currentYear: '',
  academicInterests: '',
  favoriteSubjects: '',
  careerInterests: [],
  skills: DEFAULT_SKILL_NAMES.map((name) => ({ name, level: 'Not Started' as SkillLevel })),
  dreamCareer: '',
  sixMonthGoal: '',
  mainGoal: 'Get an internship',
  dailyLearningTime: '1–2 hours',
  learningMethod: 'Hands-on projects & interactive coding',
  learningPace: 'Balanced',
  difficultyLevel: 'Beginner-friendly',
};

export function OnboardingWizard({
  initialProfile,
  userEmail,
  userName,
  isEditing = false,
  onCancelEdit,
  onComplete,
}: OnboardingWizardProps) {
  const prefersReducedMotion = useReducedMotion();
  const draft = !isEditing ? loadOnboardingDraft() : null;

  const [step, setStep] = useState<number>(() => (draft?.step && draft.step >= 1 && draft.step <= 7 ? draft.step : 1));
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const [form, setForm] = useState<StudentProfile>(() => {
    const base = initialProfile ? { ...initialProfile } : { ...DEFAULT_PROFILE, ...draft };
    if (!base.fullName && userName) base.fullName = userName;
    if (!base.email && userEmail) base.email = userEmail;
    if (!base.skills || base.skills.length === 0) {
      base.skills = DEFAULT_SKILL_NAMES.map((name) => ({ name, level: 'Not Started' }));
    }
    return base;
  });

  const [customInterest, setCustomInterest] = useState('');
  const [customSkillName, setCustomSkillName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      saveOnboardingDraft({ ...form, step });
    }
  }, [form, step, isEditing]);

  const updateField = <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleInterest = (interest: string) => {
    const exists = form.careerInterests.includes(interest);
    const updated = exists
      ? form.careerInterests.filter((i) => i !== interest)
      : [...form.careerInterests, interest];
    updateField('careerInterests', updated);
  };

  const addCustomInterest = () => {
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    if (!form.careerInterests.includes(trimmed) && form.careerInterests.length < 15) {
      updateField('careerInterests', [...form.careerInterests, trimmed]);
    }
    setCustomInterest('');
  };

  const setSkillLevel = (skillName: string, level: SkillLevel) => {
    const updated: SkillEntry[] = form.skills.map((s) =>
      s.name === skillName ? { ...s, level } : s,
    );
    updateField('skills', updated);
  };

  const addCustomSkill = () => {
    const trimmed = customSkillName.trim();
    if (!trimmed) return;
    if (!form.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase()) && form.skills.length < 30) {
      updateField('skills', [...form.skills, { name: trimmed, level: 'Beginner' }]);
    }
    setCustomSkillName('');
  };

  const validateCurrentStep = (): boolean => {
    const stepErrors: Record<string, string> = {};

    if (step === 1) {
      if (form.fullName.trim().length < 2) stepErrors.fullName = 'Enter your full name (minimum 2 characters).';
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        stepErrors.email = 'Enter a valid email address or leave this optional field blank.';
      }
      if (form.country.trim().length < 2) stepErrors.country = 'Enter your country.';
      if (form.state.trim().length < 2) stepErrors.state = 'Enter your state or region.';
      if (form.preferredLanguage.trim().length < 2) stepErrors.preferredLanguage = 'Select your preferred language.';
    } else if (step === 2) {
      if (form.branchOrDepartment.trim().length < 2) {
        stepErrors.branchOrDepartment = 'Enter your branch, stream, or department.';
      }
      if (form.currentYear.trim().length < 1) stepErrors.currentYear = 'Enter your current year or class.';
      if (form.academicInterests.trim().length < 2) {
        stepErrors.academicInterests = 'Share at least a few words about your academic interests.';
      }
      if (form.favoriteSubjects.trim().length < 2) {
        stepErrors.favoriteSubjects = 'List at least one favorite subject.';
      }
    } else if (step === 3) {
      if (form.careerInterests.length === 0) {
        stepErrors.careerInterests = 'Select at least one career interest to continue.';
      }
    } else if (step === 4) {
      if (form.skills.length === 0) {
        stepErrors.skills = 'Rate at least one skill.';
      }
    } else if (step === 5) {
      if (form.dreamCareer.trim().length < 2) {
        stepErrors.dreamCareer = 'Enter a dream career or role you want to explore.';
      }
      if (form.sixMonthGoal.trim().length < 5) {
        stepErrors.sixMonthGoal = 'Describe what you want to achieve in the next 6 months (min 5 characters).';
      }
    } else if (step === 6) {
      if (!form.dailyLearningTime) stepErrors.dailyLearningTime = 'Choose your daily available time.';
      if (!form.learningMethod) stepErrors.learningMethod = 'Choose your preferred learning method.';
    } else if (step === 7) {
      if (!form.consentAccepted) {
        stepErrors.consentAccepted = 'Please confirm data storage consent before generating your plan.';
      }
    }

    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const goToStep = (targetStep: number) => {
    const clamped = Math.max(1, Math.min(7, targetStep));
    setStepDirection(clamped >= step ? 1 : -1);
    setStep(clamped);
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    goToStep(step + 1);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    goToStep(step - 1);
  };

  const handleGenerate = async () => {
    if (!validateCurrentStep()) return;

    const prepared: StudentProfile = {
      ...form,
      onboardingCompleted: true,
      fullName: form.fullName.trim(),
      country: form.country.trim(),
      state: form.state.trim(),
      branchOrDepartment: form.branchOrDepartment.trim(),
      currentYear: form.currentYear.trim(),
      academicInterests: form.academicInterests.trim(),
      favoriteSubjects: form.favoriteSubjects.trim(),
      dreamCareer: form.dreamCareer.trim(),
      sixMonthGoal: form.sixMonthGoal.trim(),
    };

    const parsed = studentProfileSchema.safeParse(prepared);
    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message || 'Please review all required fields.');
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      await onComplete(parsed.data);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to generate your career plan right now.',
      );
      setSubmitting(false);
    }
  };

  const progressPercent = Math.round((step / 7) * 100);

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6"
    >
      {/* Generation overlay transition */}
      <AnimatePresence>
        {submitting && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: TIMING.modal, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-[#050812]/90 backdrop-blur-md flex items-center justify-center p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Generating personalized career plan"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: TIMING.modal, ease: TRANSITION_EASE }}
              className="max-w-md w-full rounded-2xl border border-slate-800/90 bg-slate-900/95 p-8 text-center space-y-6 shadow-[0_24px_70px_rgba(37,99,235,0.25)]"
            >
              <LoadingOrb
                size="lg"
                message={isEditing ? 'Updating your career roadmap...' : 'Preparing your career journey...'}
                submessage={`Analyzing your ${form.educationLevel} background, ${form.careerInterests.length} career interests, and skill profile.`}
              />
              <div className="text-xs text-slate-400 space-y-1.5 text-left border-t border-slate-800 pt-4">
                <p>1. Matching top 3 career paths with skill analysis</p>
                <p>2. Structuring 30-day, 3-month, and 6-month milestones</p>
                <p>3. Preparing daily tasks for {form.dailyLearningTime}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Privacy policy modal */}
      <ModalTransition
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        labelledBy="privacy-modal-title"
      >
        <div className="p-6 space-y-4">
          <h2 id="privacy-modal-title" className="font-display text-lg font-bold">
            CareerNova AI Privacy &amp; Data Policy
          </h2>
          <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2.5 leading-relaxed">
            <p>
              <strong>Data Minimization:</strong> We only collect educational, skill, and goal details needed to personalize your career guidance.
            </p>
            <p>
              <strong>Isolation:</strong> When signed in with Google, your profile and progress are stored privately in Firestore under your verified user ID and are never visible to other users.
            </p>
            <p>
              <strong>Full Control:</strong> You can edit your profile, export all your data as JSON, or permanently delete your account data anytime from Profile Settings.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <AnimatedButton variant="primary" size="sm" onClick={() => setPrivacyOpen(false)}>
              Close
            </AnimatedButton>
          </div>
        </div>
      </ModalTransition>

      <div className="max-w-3xl mx-auto space-y-6">
        <a
          href="#onboarding-form"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-sm focus:font-semibold"
        >
          Skip to onboarding form
        </a>
        {/* Header & Progress */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center">
              <Compass className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-bold whitespace-nowrap">
              CareerNova AI
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              Step {step} of 7 · {progressPercent}%
            </span>
            {isEditing && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline whitespace-nowrap"
              >
                Cancel
              </button>
            )}
          </div>
        </header>

        <div className="space-y-1.5 pt-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
            {isEditing ? 'Update Your Career Profile' : 'Welcome to CareerNova AI'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {isEditing
              ? 'Adjust your preferences and regenerate your personalized career roadmap.'
              : "Let's discover your potential and create your personalized career journey."}
          </p>
        </div>

        {/* Stepper Bar */}
        <nav aria-label="Onboarding steps" className="space-y-2">
          <AnimatedProgressBar
            percent={progressPercent}
            label="Onboarding progress"
            trackClassName="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
            barClassName="bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600"
          />
          <ol className="hidden sm:grid grid-cols-7 gap-2 text-[11px]">
            {STEP_TITLES.map((title, idx) => {
              const stepNum = idx + 1;
              const active = stepNum === step;
              const done = stepNum < step;
              return (
                <li key={title}>
                  <button
                    type="button"
                    disabled={stepNum > step}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => stepNum < step && goToStep(stepNum)}
                    className={`w-full text-left truncate py-1 transition-colors ${
                      active
                        ? 'font-semibold text-blue-600 dark:text-cyan-400'
                        : done
                          ? 'text-slate-700 dark:text-slate-200 hover:underline cursor-pointer'
                          : 'text-slate-500 dark:text-slate-400 cursor-default'
                    }`}
                  >
                    {stepNum}. {title}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Form Card */}
        <main
          id="onboarding-form"
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/90 dark:bg-[#090F20]/82 backdrop-blur-md p-6 sm:p-8 shadow-sm overflow-hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`onboarding-step-${step}`}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, x: stepDirection * 18 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, x: -stepDirection * 14 }
              }
              transition={{ duration: 0.26, ease: TRANSITION_EASE }}
            >
          {step === 1 && (
            <section aria-labelledby="step1-heading" className="space-y-6">
              <div>
                <h2 id="step1-heading" className="font-display text-2xl font-bold">
                  Personal Information
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Tell us who you are so CareerNova AI can tailor guidance to your region and language.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="block text-sm font-medium mb-1.5">
                    Full name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'err-fullName' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-fullName"
                    message={errors.fullName}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="ageRange" className="block text-sm font-medium mb-1.5">
                    Age range <span className="text-xs text-slate-600 dark:text-slate-400">(Optional)</span>
                  </label>
                  <select
                    id="ageRange"
                    value={form.ageRange || ''}
                    onChange={(e) => updateField('ageRange', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="14–16">14–16 years</option>
                    <option value="17–19">17–19 years</option>
                    <option value="20–22">20–22 years</option>
                    <option value="23–26">23–26 years</option>
                    <option value="27+">27+ years</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-1.5">
                    Email address <span className="text-xs text-slate-600 dark:text-slate-400">(Optional)</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="student@example.edu"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'err-email' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-email"
                    message={errors.email}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="country" className="block text-sm font-medium mb-1.5">
                    Country <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="country"
                    type="text"
                    value={form.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    placeholder="e.g., India, United States"
                    aria-invalid={Boolean(errors.country)}
                    aria-describedby={errors.country ? 'err-country' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-country"
                    message={errors.country}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="state" className="block text-sm font-medium mb-1.5">
                    State / Region <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="state"
                    type="text"
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="e.g., Telangana, California"
                    aria-invalid={Boolean(errors.state)}
                    aria-describedby={errors.state ? 'err-state' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-state"
                    message={errors.state}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="preferredLanguage" className="block text-sm font-medium mb-1.5">
                    Preferred language <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="preferredLanguage"
                    value={form.preferredLanguage}
                    onChange={(e) => updateField('preferredLanguage', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (with English technical terms)</option>
                    <option value="Telugu">Telugu (with English technical terms)</option>
                    <option value="Tamil">Tamil (with English technical terms)</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="step2-heading" className="space-y-6">
              <div>
                <h2 id="step2-heading" className="font-display text-2xl font-bold">
                  Education Details
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Your current academic stage shapes the complexity of projects, exams, and roadmaps.
                </p>
              </div>

              <div className="space-y-5">
                <fieldset>
                  <legend className="block text-sm font-medium mb-2">
                    Current education level <span className="text-rose-500">*</span>
                  </legend>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {EDUCATION_LEVELS.map((level) => {
                      const selected = form.educationLevel === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => updateField('educationLevel', level as EducationLevel)}
                          aria-pressed={selected}
                          className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors ${
                            selected
                              ? 'border-blue-500 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="institutionName" className="block text-sm font-medium mb-1.5">
                      College or school name <span className="text-xs text-slate-600 dark:text-slate-400">(Optional)</span>
                    </label>
                    <input
                      id="institutionName"
                      type="text"
                      value={form.institutionName || ''}
                      onChange={(e) => updateField('institutionName', e.target.value)}
                      placeholder="e.g., JNTU Hyderabad"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="currentYear" className="block text-sm font-medium mb-1.5">
                      Current year or grade <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="currentYear"
                      type="text"
                      value={form.currentYear}
                      onChange={(e) => updateField('currentYear', e.target.value)}
                      placeholder="e.g., 2nd Year, Class 10, Final Year"
                      aria-invalid={Boolean(errors.currentYear)}
                      aria-describedby={errors.currentYear ? 'err-currentYear' : undefined}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                    <AnimatedAlert
                      id="err-currentYear"
                      message={errors.currentYear}
                      className="mt-1.5 text-xs text-rose-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="branchOrDepartment" className="block text-sm font-medium mb-1.5">
                    Branch, stream, or department <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="branchOrDepartment"
                    type="text"
                    value={form.branchOrDepartment}
                    onChange={(e) => updateField('branchOrDepartment', e.target.value)}
                    placeholder="e.g., Computer Science, MPC, ECE, Mechanical, Commerce"
                    aria-invalid={Boolean(errors.branchOrDepartment)}
                    aria-describedby={errors.branchOrDepartment ? 'err-branch' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-branch"
                    message={errors.branchOrDepartment}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="academicInterests" className="block text-sm font-medium mb-1.5">
                    Academic interests <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="academicInterests"
                    type="text"
                    value={form.academicInterests}
                    onChange={(e) => updateField('academicInterests', e.target.value)}
                    placeholder="e.g., Algorithms, Embedded systems, Applied mathematics, Product design"
                    aria-invalid={Boolean(errors.academicInterests)}
                    aria-describedby={errors.academicInterests ? 'err-academicInterests' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-academicInterests"
                    message={errors.academicInterests}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="favoriteSubjects" className="block text-sm font-medium mb-1.5">
                    Favorite subjects <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="favoriteSubjects"
                    type="text"
                    value={form.favoriteSubjects}
                    onChange={(e) => updateField('favoriteSubjects', e.target.value)}
                    placeholder="e.g., Mathematics, Physics, Data Structures, Economics"
                    aria-invalid={Boolean(errors.favoriteSubjects)}
                    aria-describedby={errors.favoriteSubjects ? 'err-favoriteSubjects' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-favoriteSubjects"
                    message={errors.favoriteSubjects}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="step3-heading" className="space-y-6">
              <div>
                <h2 id="step3-heading" className="font-display text-2xl font-bold">
                  Career Interests
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Select all areas you are curious about or want to build toward.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CAREER_INTEREST_OPTIONS.map((interest) => {
                  const selected = form.careerInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      aria-pressed={selected}
                      className={`flex items-center justify-between px-4 py-3 rounded-lg border text-sm font-medium text-left transition-colors ${
                        selected
                          ? 'border-blue-500 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span>{interest}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              {form.careerInterests.includes('Other') && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomInterest();
                      }
                    }}
                    placeholder="Add a custom career interest (e.g., Robotics, FinTech)"
                    aria-label="Custom career interest"
                    className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addCustomInterest}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>
              )}

              {form.careerInterests.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Selected ({form.careerInterests.length}): {form.careerInterests.join(' · ')}
                </p>
              )}

              <AnimatedAlert
                message={errors.careerInterests}
                className="text-xs text-rose-500"
              />
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="step4-heading" className="space-y-6">
              <div>
                <h2 id="step4-heading" className="font-display text-2xl font-bold">
                  Current Skills
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Rate your honest current comfort level. It is completely fine to select &quot;Not Started&quot;.
                </p>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {form.skills.map((skill) => (
                  <div
                    key={skill.name}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-950/50"
                  >
                    <span className="text-sm font-medium">{skill.name}</span>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${skill.name} level`}>
                      {SKILL_LEVELS.map((lvl) => {
                        const active = skill.level === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSkillLevel(skill.name, lvl)}
                            aria-pressed={active}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSkillName}
                  onChange={(e) => setCustomSkillName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSkill();
                    }
                  }}
                  placeholder="Add another skill (e.g., React, Figma, CAD, Public Speaking)"
                  aria-label="Add another skill"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium whitespace-nowrap"
                >
                  Add Skill
                </button>
              </div>
            </section>
          )}

          {step === 5 && (
            <section aria-labelledby="step5-heading" className="space-y-6">
              <div>
                <h2 id="step5-heading" className="font-display text-2xl font-bold">
                  Career Goals
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Define where you are aiming and your primary target for the next 6 months.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label htmlFor="dreamCareer" className="block text-sm font-medium mb-1.5">
                    What is your dream career? <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="dreamCareer"
                    type="text"
                    value={form.dreamCareer}
                    onChange={(e) => updateField('dreamCareer', e.target.value)}
                    placeholder="e.g., Full-Stack Software Engineer, AI Researcher, Civil Services, Startup Founder"
                    aria-invalid={Boolean(errors.dreamCareer)}
                    aria-describedby={errors.dreamCareer ? 'err-dreamCareer' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-dreamCareer"
                    message={errors.dreamCareer}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <div>
                  <label htmlFor="sixMonthGoal" className="block text-sm font-medium mb-1.5">
                    What do you want to achieve in the next 6 months? <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="sixMonthGoal"
                    rows={3}
                    value={form.sixMonthGoal}
                    onChange={(e) => updateField('sixMonthGoal', e.target.value)}
                    placeholder="e.g., Master Python and Data Structures, ship 2 portfolio projects on GitHub, and qualify for summer internships."
                    aria-invalid={Boolean(errors.sixMonthGoal)}
                    aria-describedby={errors.sixMonthGoal ? 'err-sixMonthGoal' : undefined}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <AnimatedAlert
                    id="err-sixMonthGoal"
                    message={errors.sixMonthGoal}
                    className="mt-1.5 text-xs text-rose-500"
                  />
                </div>

                <fieldset>
                  <legend className="block text-sm font-medium mb-2">
                    What is your main goal right now? <span className="text-rose-500">*</span>
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MAIN_GOALS.map((goal) => {
                      const active = form.mainGoal === goal;
                      return (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => updateField('mainGoal', goal as MainGoal)}
                          aria-pressed={active}
                          className={`px-4 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors ${
                            active
                              ? 'border-blue-500 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          {goal}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            </section>
          )}

          {step === 6 && (
            <section aria-labelledby="step6-heading" className="space-y-6">
              <div>
                <h2 id="step6-heading" className="font-display text-2xl font-bold">
                  Learning Preferences
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  We calibrate your daily task duration and explanations to match your schedule.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="dailyLearningTime" className="block text-sm font-medium mb-1.5">
                    Daily available learning time <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="dailyLearningTime"
                    value={form.dailyLearningTime}
                    onChange={(e) => updateField('dailyLearningTime', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="30 minutes">30 minutes / day</option>
                    <option value="1–2 hours">1–2 hours / day</option>
                    <option value="2–4 hours">2–4 hours / day</option>
                    <option value="4+ hours">4+ hours / day</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="learningPace" className="block text-sm font-medium mb-1.5">
                    Learning pace <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="learningPace"
                    value={form.learningPace}
                    onChange={(e) => updateField('learningPace', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Steady & Relaxed">Steady &amp; Relaxed</option>
                    <option value="Balanced">Balanced</option>
                    <option value="Accelerated">Accelerated</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="learningMethod" className="block text-sm font-medium mb-1.5">
                    Preferred learning method <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="learningMethod"
                    value={form.learningMethod}
                    onChange={(e) => updateField('learningMethod', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Hands-on projects & interactive coding">
                      Hands-on projects &amp; interactive coding
                    </option>
                    <option value="Video lectures & guided notes">Video lectures &amp; guided notes</option>
                    <option value="Reading documentation & problem solving">
                      Reading documentation &amp; problem solving
                    </option>
                    <option value="Structured daily challenges">Structured daily challenges</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="difficultyLevel" className="block text-sm font-medium mb-1.5">
                    Preferred difficulty level <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="difficultyLevel"
                    value={form.difficultyLevel}
                    onChange={(e) => updateField('difficultyLevel', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Beginner-friendly">Beginner-friendly</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Challenging / Advanced">Challenging / Advanced</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prefLangStep6" className="block text-sm font-medium mb-1.5">
                    Explanation language <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="prefLangStep6"
                    value={form.preferredLanguage}
                    onChange={(e) => updateField('preferredLanguage', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Telugu">Telugu</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {step === 7 && (
            <section aria-labelledby="step7-heading" className="space-y-6">
              <div>
                <h2 id="step7-heading" className="font-display text-2xl font-bold">
                  Review &amp; Personalize
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Verify your answers below. You can edit any section now or update your profile anytime later.
                </p>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Personal Info</p>
                    <p className="text-sm font-semibold mt-0.5">{form.fullName}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {form.state}, {form.country} · {form.preferredLanguage}
                      {form.email ? ` · ${form.email}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Education</p>
                    <p className="text-sm font-semibold mt-0.5">
                      {form.educationLevel} · {form.branchOrDepartment} ({form.currentYear})
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Subjects: {form.favoriteSubjects}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Interests &amp; Active Skills</p>
                    <p className="text-sm font-semibold mt-0.5">{form.careerInterests.join(', ')}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Active skills:{' '}
                      {form.skills
                        .filter((s) => s.level !== 'Not Started')
                        .map((s) => `${s.name} (${s.level})`)
                        .join(', ') || 'Starting fresh'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Goals &amp; Learning Schedule</p>
                    <p className="text-sm font-semibold mt-0.5">
                      {form.dreamCareer} · Primary Goal: {form.mainGoal}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {form.dailyLearningTime} daily · {form.learningPace} · {form.difficultyLevel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(5)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>
              </div>

              {/* Explicit Consent */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentAccepted}
                    onChange={(e) => updateField('consentAccepted', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    I consent to saving my onboarding profile and career progress so CareerNova AI can personalize my dashboard, roadmaps, and guidance.{' '}
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen(true)}
                      className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                    >
                      Read Privacy Policy
                    </button>
                  </span>
                </label>
                <AnimatePresence>
                  {errors.consentAccepted && (
                    <motion.p
                      initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: TRANSITION_EASE }}
                      role="alert"
                      className="text-xs text-rose-500 flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      {errors.consentAccepted}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <AnimatedAlert
                message={submitError}
                className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-sm text-rose-700 dark:text-rose-300"
              />
            </section>
          )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Controls */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <AnimatedButton
              variant="outline"
              size="md"
              onClick={handleBack}
              disabled={step === 1 || submitting}
              leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
            >
              Previous
            </AnimatedButton>

            {step < 7 ? (
              <AnimatedButton
                variant="primary"
                size="md"
                onClick={handleNext}
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
              >
                Next Step
              </AnimatedButton>
            ) : (
              <AnimatedButton
                variant="violet"
                size="md"
                onClick={handleGenerate}
                loading={submitting}
                loadingText="Preparing Journey..."
                leftIcon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
              >
                {isEditing ? 'Save & Refresh Career Plan' : 'Generate My Career Plan'}
              </AnimatedButton>
            )}
          </div>
        </main>
      </div>
    </motion.div>
  );
}
