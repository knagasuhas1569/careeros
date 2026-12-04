import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, CheckSquare, RefreshCw, Square } from 'lucide-react';
import { LoadingOrb, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  AnimatedProgressBar,
  StaggerContainer,
  StaggerItem,
  TRANSITION_EASE,
} from './PageTransitions';
import type { CareerRoadmap, StudentProfile } from '../types/career';

interface RoadmapViewProps {
  profile: StudentProfile;
  roadmap: CareerRoadmap;
  completedTaskIds: string[];
  completedMilestones: string[];
  onToggleTask: (taskId: string) => Promise<void> | void;
  onToggleMilestone: (weekLabel: string) => Promise<void> | void;
  onRegenerateRoadmap: (targetCareer: string) => Promise<void>;
}

const PHASES = ['All', '30-Day Sprint', '3-Month Foundation', '6-Month Mastery'] as const;

export function RoadmapView({
  profile,
  roadmap,
  completedTaskIds,
  completedMilestones,
  onToggleTask,
  onToggleMilestone,
  onRegenerateRoadmap,
}: RoadmapViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phaseFilter, setPhaseFilter] = useState<(typeof PHASES)[number]>('All');
  const [customCareer, setCustomCareer] = useState(roadmap.careerTitle);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCustomCareer(roadmap.careerTitle);
  }, [roadmap.careerTitle]);

  const totalTasks = roadmap.dailyTasks.length;
  const completedCount = roadmap.dailyTasks.filter((t) => completedTaskIds.includes(t.id)).length;
  const progressPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const filteredTasks = useMemo(() => {
    if (phaseFilter === 'All') return roadmap.dailyTasks;
    return roadmap.dailyTasks.filter((t) => t.phase === phaseFilter);
  }, [roadmap.dailyTasks, phaseFilter]);

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = customCareer.trim();
    if (target.length < 2) {
      setError('Enter a target career title (at least 2 characters).');
      return;
    }
    setError(null);
    setRegenerating(true);
    try {
      await onRegenerateRoadmap(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update roadmap right now.');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Progress Bar */}
      <AnimatedCard interactive={false} className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
              Adaptive Career Roadmap · {profile.dailyLearningTime} daily · {profile.learningPace}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {roadmap.careerTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {roadmap.summary}
            </p>
          </div>

          <form onSubmit={handleRegenerate} className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <input
              type="text"
              value={customCareer}
              onChange={(e) => setCustomCareer(e.target.value)}
              aria-label="Target career for roadmap"
              placeholder="Target career role..."
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <AnimatedButton
              type="submit"
              variant="primary"
              size="sm"
              loading={regenerating}
              loadingText="Updating..."
              leftIcon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            >
              Adapt Roadmap
            </AnimatedButton>
          </form>
        </div>

        <AnimatedAlert message={error} className="text-xs text-rose-500" />

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Overall Task Completion</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {completedCount}/{totalTasks} tasks · {progressPct}%
            </span>
          </div>
          <AnimatedProgressBar
            percent={progressPct}
            label="Overall roadmap task completion"
            barClassName="bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600"
          />
        </div>
      </AnimatedCard>

      {regenerating ? (
        <div className="space-y-6">
          <AnimatedCard interactive={false} className="p-8">
            <LoadingOrb
              size="md"
              message={`Building personalized roadmap for ${customCareer.trim() || roadmap.careerTitle}...`}
              submessage="Aligning 30-day, 3-month, and 6-month milestones with your daily schedule."
            />
          </AnimatedCard>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SkeletonLoader lines={4} />
            <SkeletonLoader lines={4} />
            <SkeletonLoader lines={4} />
          </div>
        </div>
      ) : (
        <>
          {/* Strategic 30-Day / 3-Month / 6-Month Horizons */}
          <section aria-label="Roadmap horizons">
            <StaggerContainer
              sectionKey="roadmap-horizons"
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
              stagger={0.075}
            >
              <StaggerItem>
                <AnimatedCard className="h-full p-5 space-y-3">
                  <h2 className="font-display text-base font-bold">01. 30-Day Learning Plan</h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {roadmap.plan30Day.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </AnimatedCard>
              </StaggerItem>

              <StaggerItem>
                <AnimatedCard className="h-full p-5 space-y-3">
                  <h2 className="font-display text-base font-bold">02. 3-Month Roadmap</h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {roadmap.plan3Month.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </AnimatedCard>
              </StaggerItem>

              <StaggerItem>
                <AnimatedCard className="h-full p-5 space-y-3">
                  <h2 className="font-display text-base font-bold">03. 6-Month Roadmap</h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {roadmap.plan6Month.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </AnimatedCard>
              </StaggerItem>
            </StaggerContainer>
          </section>

          {/* Daily Tasks & Weekly Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <AnimatedCard interactive={false} className="lg:col-span-2 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold">Actionable Daily Tasks</h2>
                <div
                  role="tablist"
                  aria-label="Filter tasks by roadmap phase"
                  className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
                >
                  {PHASES.map((phase) => {
                    const active = phaseFilter === phase;
                    return (
                      <button
                        key={phase}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPhaseFilter(phase)}
                        className={`relative px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="roadmap-phase-pill"
                            transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-md bg-white dark:bg-slate-900 shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{phase}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={phaseFilter}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                >
                  {filteredTasks.length === 0 ? (
                    <p className="text-sm text-slate-600 dark:text-slate-300 py-6">No tasks in this phase filter.</p>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredTasks.map((task) => {
                        const done = completedTaskIds.includes(task.id);
                        return (
                          <div key={task.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3.5 group">
                            <motion.button
                              type="button"
                              whileHover={prefersReducedMotion ? undefined : { scale: 1.1 }}
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                              transition={{ duration: 0.15, ease: TRANSITION_EASE }}
                              onClick={() => onToggleTask(task.id)}
                              aria-label={`Mark "${task.title}" as ${done ? 'incomplete' : 'complete'}`}
                              aria-pressed={done}
                              className="mt-0.5 text-slate-400 hover:text-blue-500 transition-colors shrink-0 cursor-pointer"
                            >
                              {done ? (
                                <CheckSquare className="w-5 h-5 text-emerald-500" aria-hidden="true" />
                              ) : (
                                <Square className="w-5 h-5" aria-hidden="true" />
                              )}
                            </motion.button>
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className={`text-sm font-semibold ${done ? 'line-through text-slate-400' : ''}`}>
                                  {task.title}
                                </h3>
                                <span
                                  className={`text-xs font-mono ${
                                    done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {done ? 'Completed' : 'Pending'}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                {task.description}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {task.phase} · {task.weekLabel} · {task.estimatedTime} · {task.difficulty} · {task.skillTag}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </AnimatedCard>

            <div className="space-y-6">
              <AnimatedCard interactive={false} className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold">Weekly Milestones</h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {completedMilestones.length}/{roadmap.weeklyMilestones.length} achieved
                  </span>
                </div>
                <StaggerContainer
                  sectionKey="roadmap-milestones"
                  className="relative pl-5 space-y-4"
                  delayChildren={0.08}
                  stagger={0.075}
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-[5px] top-1.5 bottom-2 w-px bg-gradient-to-b from-blue-500/70 via-cyan-400/40 to-violet-500/20"
                  />
                  {roadmap.weeklyMilestones.map((wm) => {
                    const achieved = completedMilestones.includes(wm.week);
                    return (
                      <StaggerItem
                        key={wm.week}
                        className="relative pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                      >
                        <motion.button
                          type="button"
                          onClick={() => onToggleMilestone(wm.week)}
                          whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                          transition={{ duration: 0.16, ease: TRANSITION_EASE }}
                          aria-pressed={achieved}
                          className="w-full text-left group cursor-pointer space-y-1"
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full transition-colors ring-4 ring-white/80 dark:ring-slate-900/80 ${
                              achieved
                                ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]'
                                : 'bg-blue-500 group-hover:bg-cyan-400'
                            }`}
                          />
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-mono text-blue-600 dark:text-cyan-400">{wm.week}</p>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                achieved
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-cyan-300'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              {achieved ? 'Achieved' : 'Mark Achieved'}
                            </span>
                          </div>
                          <p className={`text-sm font-medium ${achieved ? 'text-emerald-600 dark:text-emerald-300' : ''}`}>
                            {wm.milestone}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Focus: {wm.focusSkills.join(' · ')}
                          </p>
                        </motion.button>
                      </StaggerItem>
                    );
                  })}
                </StaggerContainer>
              </AnimatedCard>

              <AnimatedCard className="p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Skills &amp; Projects</h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Skills to Learn
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {roadmap.skillsToLearn.join(' · ')}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Recommended Projects
                    </p>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {roadmap.recommendedProjects.map((rp) => (
                        <li key={rp}>· {rp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </AnimatedCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
