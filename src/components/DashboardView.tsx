import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckSquare, Sparkles, Square } from 'lucide-react';
import { SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  AnimatedProgressBar,
  StaggerContainer,
  StaggerItem,
  TRANSITION_EASE,
} from './PageTransitions';
import type {
  CareerWorkspace,
  OpportunityItem,
  PortfolioProject,
  StudentProfile,
} from '../types/career';
import type { NavModule } from './WorkspaceLayout';

interface DashboardViewProps {
  profile: StudentProfile;
  workspace: CareerWorkspace;
  projects: PortfolioProject[];
  opportunities: OpportunityItem[];
  opportunitiesLoading?: boolean;
  onToggleTask: (taskId: string) => Promise<void> | void;
  onNavigate: (module: NavModule) => void;
  onAskAgentPrompt: (prompt: string) => void;
}

function computeProfileCompletion(profile: StudentProfile): number {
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

export function DashboardView({
  profile,
  workspace,
  projects,
  opportunities,
  opportunitiesLoading = false,
  onToggleTask,
  onNavigate,
  onAskAgentPrompt,
}: DashboardViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  const firstName = profile.fullName.split(' ')[0] || profile.fullName;
  const targetCareer = workspace.selectedCareerTitle || profile.dreamCareer;
  const profileCompletion = computeProfileCompletion(profile);

  const totalTasks = workspace.roadmap.dailyTasks.length;
  const completedCount = workspace.roadmap.dailyTasks.filter((t) =>
    workspace.completedTaskIds.includes(t.id),
  ).length;
  const roadmapPercent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const activeSkills = profile.skills.filter((s) => s.level !== 'Not Started');
  const todaysTasks = workspace.roadmap.dailyTasks.slice(0, 4);
  const weeklyGoals = workspace.roadmap.weeklyMilestones.slice(0, 3);

  const quickAgentQuestions = [
    'What should I learn today?',
    `How can I prepare for my first ${targetCareer} opportunity?`,
    'Which skills am I missing for my dream career?',
  ];

  const handleTaskClick = async (taskId: string) => {
    if (togglingTaskId) return;
    setTaskError(null);
    setTogglingTaskId(taskId);
    try {
      await onToggleTask(taskId);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Unable to save task progress.');
    } finally {
      setTogglingTaskId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Hero Card */}
      <StaggerContainer sectionKey="dashboard-hero" stagger={0.07}>
        <StaggerItem>
          <AnimatedCard
            interactive={false}
            className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-blue-500/20"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
                {profile.educationLevel} · {profile.branchOrDepartment} · {profile.dailyLearningTime} daily
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                Welcome back, {firstName}!
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Your journey towards becoming a{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{targetCareer}</span> starts here.
                Focus for the next 6 months: {profile.sixMonthGoal}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <AnimatedButton
                variant="primary"
                size="md"
                onClick={() => onNavigate('roadmap')}
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
              >
                Open Roadmap
              </AnimatedButton>
              <AnimatedButton
                variant="outline"
                size="md"
                onClick={() => onNavigate('agent')}
                leftIcon={<Sparkles className="w-4 h-4 text-cyan-500" aria-hidden="true" />}
              >
                Ask AI Agent
              </AnimatedButton>
            </div>
          </AnimatedCard>
        </StaggerItem>
      </StaggerContainer>

      {/* 4-Column Quantitative Overview Strip */}
      <section aria-label="Progress summary">
        <StaggerContainer
          sectionKey="dashboard-kpis"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          stagger={0.075}
        >
          <StaggerItem>
            <AnimatedCard className="h-full p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Profile Completion</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{profileCompletion}%</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {profileCompletion < 100 ? 'Optional details available in Settings' : 'Complete student profile'}
              </p>
            </AnimatedCard>
          </StaggerItem>

          <StaggerItem>
            <AnimatedCard className="h-full p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Progress</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{roadmapPercent}%</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {completedCount} of {totalTasks} tasks completed
              </p>
            </AnimatedCard>
          </StaggerItem>

          <StaggerItem>
            <AnimatedCard className="h-full p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Skills</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{activeSkills.length}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {workspace.learningProgress.completedChallengeIds.length} coding challenges solved
              </p>
            </AnimatedCard>
          </StaggerItem>

          <StaggerItem>
            <AnimatedCard className="h-full p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Saved Projects</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{projects.length}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {projects.filter((p) => p.status === 'Completed').length} completed in portfolio
              </p>
            </AnimatedCard>
          </StaggerItem>
        </StaggerContainer>
      </section>

      <AnimatedAlert
        message={taskError}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs text-rose-700 dark:text-rose-300"
      />

      {/* Main Two-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Today's Tasks + Recommended Career Paths */}
        <StaggerContainer sectionKey="dashboard-main-left" className="lg:col-span-2 space-y-6" stagger={0.08}>
          {/* Today's Learning Tasks */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">Today&apos;s Learning Tasks</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Calibrated to {profile.dailyLearningTime} daily · Click to update progress
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Full Roadmap
                </button>
              </div>

              {todaysTasks.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No tasks generated yet. Visit Career Roadmap to generate tasks.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                  {todaysTasks.map((task) => {
                    const done = workspace.completedTaskIds.includes(task.id);
                    const busy = togglingTaskId === task.id;
                    return (
                      <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                        <motion.button
                          type="button"
                          disabled={Boolean(togglingTaskId)}
                          whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                          transition={{ duration: 0.16, ease: TRANSITION_EASE }}
                          onClick={() => handleTaskClick(task.id)}
                          className="w-full flex items-start gap-3 text-left group cursor-pointer disabled:opacity-60"
                        >
                          <motion.span
                            animate={done && !prefersReducedMotion ? { scale: [1, 1.18, 1] } : undefined}
                            transition={{ duration: 0.25 }}
                            className="inline-flex shrink-0 mt-0.5"
                          >
                            {done ? (
                              <CheckSquare className="w-5 h-5 text-emerald-500" aria-hidden="true" />
                            ) : (
                              <Square
                                className={`w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors ${
                                  busy ? 'animate-pulse text-cyan-400' : ''
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </motion.span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium transition-colors ${
                                done
                                  ? 'line-through text-slate-400'
                                  : 'group-hover:text-blue-600 dark:group-hover:text-cyan-300'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {task.estimatedTime} · {task.difficulty} · {task.skillTag}
                            </p>
                          </div>
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </AnimatedCard>
          </StaggerItem>

          {/* Recommended Career Paths */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">Recommended Career Paths</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Top matches based on {profile.careerInterests.slice(0, 3).join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('discovery')}
                  className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Explore All 3
                </button>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {workspace.careerRecommendations.slice(0, 3).map((rec, idx) => (
                  <div
                    key={rec.title}
                    className="py-4 first:pt-0 last:pb-0 space-y-1.5 group transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold group-hover:text-blue-600 dark:group-hover:text-cyan-300 transition-colors">
                        0{idx + 1}. {rec.title}
                      </h3>
                      {rec.title === workspace.selectedCareerTitle && (
                        <span className="text-xs font-medium text-blue-600 dark:text-cyan-400">
                          Active Track
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rec.whyItMatches}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Key skills: {rec.technicalSkills.slice(0, 4).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </AnimatedCard>
          </StaggerItem>
        </StaggerContainer>

        {/* Right Column: Weekly Goals, Skill Progress, Opportunities & AI Agent */}
        <StaggerContainer sectionKey="dashboard-main-right" className="space-y-6" stagger={0.08} delayChildren={0.08}>
          {/* Weekly Goals */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Weekly Milestones</h2>
              <div className="space-y-3">
                {weeklyGoals.map((wg) => (
                  <div
                    key={wg.week}
                    className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                  >
                    <p className="text-xs font-mono text-blue-600 dark:text-cyan-400">{wg.week}</p>
                    <p className="text-sm font-medium mt-0.5">{wg.milestone}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {wg.focusSkills.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </AnimatedCard>
          </StaggerItem>

          {/* Learning Progress / Skill Snapshot */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Learning Progress</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('learn')}
                  className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Upskill
                </button>
              </div>
              <div className="space-y-2.5">
                {profile.skills.slice(0, 5).map((s) => {
                  const pct =
                    s.level === 'Advanced'
                      ? 100
                      : s.level === 'Intermediate'
                        ? 66
                        : s.level === 'Beginner'
                          ? 33
                          : 8;
                  return (
                    <div key={s.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-slate-500 dark:text-slate-400">{s.level}</span>
                      </div>
                      <AnimatedProgressBar
                        percent={pct}
                        trackClassName="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                        barClassName="bg-gradient-to-r from-blue-600 to-cyan-500 dark:from-blue-500 dark:to-cyan-400"
                      />
                    </div>
                  );
                })}
              </div>
            </AnimatedCard>
          </StaggerItem>

          {/* Upcoming Opportunities Preview */}
          <StaggerItem>
            {opportunitiesLoading ? (
              <SkeletonLoader lines={3} />
            ) : (
              <AnimatedCard className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">Opportunity Radar</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('opportunities')}
                    className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    View Radar
                  </button>
                </div>
                <div className="space-y-3">
                  {opportunities.slice(0, 2).map((opp) => (
                    <div
                      key={opp.id}
                      className="text-xs space-y-0.5 pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                    >
                      <p className="font-semibold text-sm">{opp.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {opp.organization} · {opp.category} · {opp.dataStatus}
                      </p>
                    </div>
                  ))}
                </div>
              </AnimatedCard>
            )}
          </StaggerItem>

          {/* Quick AI Career Assistant */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">AI Career Assistant</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ask a quick question grounded in your {profile.educationLevel} profile:
              </p>
              <div className="space-y-2">
                {quickAgentQuestions.map((q) => (
                  <motion.button
                    key={q}
                    type="button"
                    whileHover={prefersReducedMotion ? undefined : { x: 3, scale: 1.01 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.16, ease: TRANSITION_EASE }}
                    onClick={() => onAskAgentPrompt(q)}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium hover:border-blue-500/60 dark:hover:border-cyan-400/50 hover:text-blue-600 dark:hover:text-cyan-300 hover:shadow-[0_0_14px_rgba(56,189,248,0.12)] transition-all cursor-pointer"
                  >
                    {q}
                  </motion.button>
                ))}
              </div>
            </AnimatedCard>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </div>
  );
}
