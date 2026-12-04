import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Download, Edit3, LogIn, LogOut, Moon, Save, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  StaggerContainer,
  StaggerItem,
  TRANSITION_EASE,
} from './PageTransitions';
import type {
  AgentMessage,
  CareerWorkspace,
  PortfolioProject,
  StudentProfile,
} from '../types/career';

interface SettingsViewProps {
  profile: StudentProfile;
  workspace: CareerWorkspace;
  projects: PortfolioProject[];
  messages: AgentMessage[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isSignedIn: boolean;
  userEmail: string | null;
  signingIn: boolean;
  onEditProfile: () => void;
  onUpdatePreferences: (
    patch: Partial<
      Pick<StudentProfile, 'dailyLearningTime' | 'learningPace' | 'difficultyLevel' | 'preferredLanguage'>
    >,
  ) => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAllData: () => Promise<void>;
}

export function SettingsView({
  profile,
  workspace,
  projects,
  messages,
  theme,
  onToggleTheme,
  isSignedIn,
  userEmail,
  signingIn,
  onEditProfile,
  onUpdatePreferences,
  onSignIn,
  onSignOut,
  onDeleteAllData,
}: SettingsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dailyLearningTime, setDailyLearningTime] = useState(profile.dailyLearningTime);
  const [learningPace, setLearningPace] = useState(profile.learningPace);
  const [difficultyLevel, setDifficultyLevel] = useState(profile.difficultyLevel);
  const [preferredLanguage, setPreferredLanguage] = useState(profile.preferredLanguage);

  useEffect(() => {
    setDailyLearningTime(profile.dailyLearningTime);
    setLearningPace(profile.learningPace);
    setDifficultyLevel(profile.difficultyLevel);
    setPreferredLanguage(profile.preferredLanguage);
  }, [
    profile.dailyLearningTime,
    profile.learningPace,
    profile.difficultyLevel,
    profile.preferredLanguage,
  ]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        dailyLearningTime,
        learningPace,
        difficultyLevel,
        preferredLanguage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings right now.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      profile,
      workspace,
      projects,
      messages,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `careernova_export_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      await onDeleteAllData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete account data.');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Profile Settings &amp; Privacy
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Manage your onboarding details, learning preferences, cloud synchronization, data export, and account deletion.
        </p>
      </header>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      <StaggerContainer sectionKey="settings-sections" className="space-y-6" stagger={0.075}>
        {/* Profile Summary */}
        <StaggerItem>
          <AnimatedCard className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Student Profile</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {profile.fullName} · {profile.educationLevel} · {profile.branchOrDepartment}
                </p>
              </div>
              <AnimatedButton
                variant="primary"
                size="xs"
                onClick={onEditProfile}
                leftIcon={<Edit3 className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Edit Onboarding Answers
              </AnimatedButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400">Location &amp; Language</p>
                <p className="font-medium mt-0.5">
                  {profile.state}, {profile.country} · {profile.preferredLanguage}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400">Dream Career &amp; Goal</p>
                <p className="font-medium mt-0.5">
                  {profile.dreamCareer} · {profile.mainGoal}
                </p>
              </div>
            </div>
          </AnimatedCard>
        </StaggerItem>

        {/* Learning Preferences & Appearance */}
        <StaggerItem>
          <AnimatedCard className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Learning Preferences &amp; Theme</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fine-tune your daily schedule, pace, difficulty, and interface appearance.
                </p>
              </div>
              <AnimatedButton
                variant="outline"
                size="xs"
                onClick={onToggleTheme}
                leftIcon={
                  theme === 'dark' ? (
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  )
                }
              >
                {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              </AnimatedButton>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="settings-time" className="block text-xs font-medium mb-1">
                    Daily Learning Time
                  </label>
                  <select
                    id="settings-time"
                    value={dailyLearningTime}
                    onChange={(e) => setDailyLearningTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="30 minutes">30 minutes / day</option>
                    <option value="1–2 hours">1–2 hours / day</option>
                    <option value="2–4 hours">2–4 hours / day</option>
                    <option value="4+ hours">4+ hours / day</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-pace" className="block text-xs font-medium mb-1">
                    Learning Pace
                  </label>
                  <select
                    id="settings-pace"
                    value={learningPace}
                    onChange={(e) => setLearningPace(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="Steady & Relaxed">Steady &amp; Relaxed</option>
                    <option value="Balanced">Balanced</option>
                    <option value="Accelerated">Accelerated</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-difficulty" className="block text-xs font-medium mb-1">
                    Difficulty Level
                  </label>
                  <select
                    id="settings-difficulty"
                    value={difficultyLevel}
                    onChange={(e) => setDifficultyLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="Beginner-friendly">Beginner-friendly</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Challenging / Advanced">Challenging / Advanced</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-language" className="block text-xs font-medium mb-1">
                    Explanation Language
                  </label>
                  <select
                    id="settings-language"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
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

              <div className="flex justify-end">
                <AnimatedButton
                  type="submit"
                  variant="primary"
                  size="xs"
                  loading={savingPrefs}
                  loadingText="Saving..."
                  leftIcon={<Save className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Save Changes
                </AnimatedButton>
              </div>
            </form>
          </AnimatedCard>
        </StaggerItem>

        {/* Cloud Sync & Auth */}
        <StaggerItem>
          <AnimatedCard className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Google Authentication &amp; Cloud Sync</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isSignedIn
                    ? `Signed in as ${userEmail || 'Verified Google Account'}. Your data syncs privately to Firestore.`
                    : 'Currently using local browser storage. Sign in with Google to sync securely across devices.'}
                </p>
              </div>

              {isSignedIn ? (
                <AnimatedButton
                  variant="outline"
                  size="xs"
                  onClick={onSignOut}
                  leftIcon={<LogOut className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Sign Out
                </AnimatedButton>
              ) : (
                <AnimatedButton
                  variant="primary"
                  size="xs"
                  onClick={onSignIn}
                  loading={signingIn}
                  loadingText="Connecting..."
                  leftIcon={<LogIn className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Sign in with Google
                </AnimatedButton>
              )}
            </div>
          </AnimatedCard>
        </StaggerItem>

        {/* Privacy, Export, and Deletion */}
        <StaggerItem>
          <AnimatedCard className="p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">Privacy &amp; Data Control</h2>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Your profile, roadmaps, saved projects, and conversations belong strictly to you. Firestore rules restrict access exclusively to your verified account UID, and Gemini API keys remain strictly server-side.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <AnimatedButton
                variant="outline"
                size="xs"
                onClick={handleExportJson}
                leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
              >
                Export My Data (JSON)
              </AnimatedButton>

              <AnimatePresence mode="wait" initial={false}>
                {!confirmDelete ? (
                  <AnimatedButton
                    key="delete-trigger"
                    variant="danger"
                    size="xs"
                    onClick={() => setConfirmDelete(true)}
                    leftIcon={<Trash2 className="w-4 h-4" aria-hidden="true" />}
                  >
                    Delete Account &amp; Data
                  </AnimatedButton>
                ) : (
                  <motion.div
                    key="delete-confirm"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -8 }}
                    transition={{ duration: 0.2, ease: TRANSITION_EASE }}
                    className="flex items-center gap-2"
                  >
                    <span className="text-xs text-rose-500 font-medium">Permanently erase all saved data?</span>
                    <AnimatedButton
                      variant="danger"
                      size="xs"
                      onClick={handleDelete}
                      loading={deleting}
                      loadingText="Deleting..."
                      className="bg-rose-600 text-white border-rose-600 hover:bg-rose-700"
                    >
                      Confirm Delete
                    </AnimatedButton>
                    <AnimatedButton
                      variant="outline"
                      size="xs"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </AnimatedButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </AnimatedCard>
        </StaggerItem>
      </StaggerContainer>
    </div>
  );
}
