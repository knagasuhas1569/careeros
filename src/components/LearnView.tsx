import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, CheckCircle2, Code2, Compass, RefreshCw, Send } from 'lucide-react';
import { explainConceptApi, generateChallengeApi, refreshSkillGapApi } from '../lib/api';
import { AILoadingIndicator, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  AnimatedProgressBar,
  StaggerContainer,
  StaggerItem,
  TIMING,
  TRANSITION_EASE,
} from './PageTransitions';
import type {
  CodingChallenge,
  ConceptExplanation,
  LearningProgress,
  SkillGapReport,
  StudentProfile,
} from '../types/career';

interface LearnViewProps {
  profile: StudentProfile;
  learningProgress: LearningProgress;
  onUpdateLearningProgress: (updated: LearningProgress, successMessage?: string) => Promise<void> | void;
}

const SUGGESTED_TOPICS = [
  'How do pointers work in C?',
  'Time complexity & Big-O notation',
  'REST APIs explained simply',
  'SQL Joins vs Subqueries',
];

const LANGUAGES = ['Python', 'C', 'C++', 'Java', 'JavaScript', 'SQL'];

export function LearnView({
  profile,
  learningProgress,
  onUpdateLearningProgress,
}: LearnViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [topicInput, setTopicInput] = useState('');
  const [explanation, setExplanation] = useState<ConceptExplanation | null>(null);
  const [explaining, setExplaining] = useState(false);

  const [challengeLang, setChallengeLang] = useState('Python');
  const [challenge, setChallenge] = useState<CodingChallenge | null>(
    learningProgress.lastChallenge || null,
  );
  const [generatingChallenge, setGeneratingChallenge] = useState(false);
  const [showSolutionOutline, setShowSolutionOutline] = useState(false);
  const [codeDraft, setCodeDraft] = useState(learningProgress.lastChallenge?.starterCode || '');

  const [refreshingGap, setRefreshingGap] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const skillGap: SkillGapReport | undefined = learningProgress.skillGapReport;

  const handleExplain = async (topicToAsk: string) => {
    const clean = topicToAsk.trim();
    if (!clean) return;
    setError(null);
    setExplaining(true);
    try {
      const res = await explainConceptApi(profile, clean);
      setExplanation(res.explanation);
      setTopicInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to explain concept right now.');
    } finally {
      setExplaining(false);
    }
  };

  const handleMarkTopicDone = async (topicName: string) => {
    if (learningProgress.completedTopics.includes(topicName)) return;
    setError(null);
    try {
      await onUpdateLearningProgress(
        {
          ...learningProgress,
          completedTopics: [...learningProgress.completedTopics, topicName],
        },
        'Great job! Task completed.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save topic progress.');
    }
  };

  const handleGenerateChallenge = async () => {
    setError(null);
    setGeneratingChallenge(true);
    setShowSolutionOutline(false);
    try {
      const res = await generateChallengeApi(profile, challengeLang);
      setChallenge(res.challenge);
      setCodeDraft(res.challenge.starterCode || '');
      await onUpdateLearningProgress({
        ...learningProgress,
        lastChallenge: res.challenge,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate coding challenge.');
    } finally {
      setGeneratingChallenge(false);
    }
  };

  const handleToggleChallengeSolved = async (id: string) => {
    const exists = learningProgress.completedChallengeIds.includes(id);
    const updatedIds = exists
      ? learningProgress.completedChallengeIds.filter((c) => c !== id)
      : [...learningProgress.completedChallengeIds, id];
    setError(null);
    try {
      await onUpdateLearningProgress(
        {
          ...learningProgress,
          completedChallengeIds: updatedIds,
        },
        exists ? 'Your progress has been updated.' : 'Great job! Task completed.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update challenge progress.');
    }
  };

  const handleRefreshSkillGap = async () => {
    setError(null);
    setRefreshingGap(true);
    try {
      const res = await refreshSkillGapApi(profile);
      await onUpdateLearningProgress(
        {
          ...learningProgress,
          skillGapReport: res.skillGapReport,
        },
        'Your progress has been updated.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh skill gap report.');
    } finally {
      setRefreshingGap(false);
    }
  };

  const momentumPct = Math.min(
    100,
    learningProgress.completedTopics.length * 15 +
      learningProgress.completedChallengeIds.length * 20,
  );

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
          AI Learn &amp; Upskill · Adapted for {profile.difficultyLevel} · {profile.preferredLanguage}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Personalized Learning Center
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
          Bridge skill gaps, explore beginner-friendly concept breakdowns, and solve daily coding challenges matched to your pace.
        </p>
      </header>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      {/* Skill Gap & Learning Paths */}
      <StaggerContainer sectionKey="learn-main-cards" className="space-y-6" stagger={0.08}>
        <StaggerItem>
          <AnimatedCard className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Skill Gap Analysis &amp; Learning Paths</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Target career: {skillGap?.targetCareer || profile.dreamCareer} ·{' '}
                  {learningProgress.completedTopics.length} topics mastered ·{' '}
                  {learningProgress.completedChallengeIds.length} challenges solved
                </p>
              </div>
              <AnimatedButton
                variant="outline"
                size="xs"
                onClick={handleRefreshSkillGap}
                loading={refreshingGap}
                loadingText="Refreshing..."
                leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Refresh Analysis
              </AnimatedButton>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Learning Momentum</span>
                <span className="font-mono tabular-nums">{momentumPct}% milestone meter</span>
              </div>
              <AnimatedProgressBar
                percent={momentumPct}
                label="Learning momentum progress"
                trackClassName="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
              />
            </div>

            {refreshingGap ? (
              <div className="space-y-4">
                <AILoadingIndicator text="CareerNova AI is thinking..." />
                <SkeletonLoader showHeader={false} lines={3} className="p-4" />
              </div>
            ) : skillGap ? (
              <div className="space-y-6 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Existing Strengths
                    </h3>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                      {skillGap.strongSkills.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      Priority Skill Gaps
                    </h3>
                    <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                      {skillGap.missingSkills.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
                      Recommended Languages
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {skillGap.recommendedLanguages.map((rl) => (
                        <li key={rl.language}>
                          <span className="font-semibold">{rl.language}:</span> {rl.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {skillGap.learningPaths && skillGap.learningPaths.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Compass className="w-3.5 h-3.5 text-cyan-500" aria-hidden="true" />
                      <span>Structured Learning Paths</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {skillGap.learningPaths.map((lp) => (
                        <div
                          key={lp.title}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/55 p-4 space-y-2 hover:border-blue-500/40 transition-colors"
                        >
                          <h4 className="font-display text-sm font-bold">{lp.title}</h4>
                          <ol className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                            {lp.steps.map((step, i) => (
                              <li key={step}>
                                {i + 1}. {step}
                              </li>
                            ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-300">Click Refresh Analysis to compute your skill gap report.</p>
            )}
          </AnimatedCard>
        </StaggerItem>

        {/* Two-Column Interactive Modules: Concept Explainer + Daily Coding Challenge */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Concept Explainer */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-5 h-full">
              <div className="flex items-center gap-2.5 group">
                <BookOpen
                  className="w-5 h-5 text-blue-500 transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <h2 className="font-display text-lg font-semibold">Ask &amp; Learn Simply</h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleExplain(topicInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="Ask any concept (e.g., Recursion, SQL Joins, Git)..."
                  aria-label="Concept or question to explain"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <AnimatedButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={explaining}
                  loadingText="Explaining..."
                  disabled={!topicInput.trim()}
                  leftIcon={<Send className="w-4 h-4" aria-hidden="true" />}
                >
                  Explain
                </AnimatedButton>
              </form>

              <div className="flex flex-wrap gap-2">
                {SUGGESTED_TOPICS.map((t) => (
                  <motion.button
                    key={t}
                    type="button"
                    whileHover={prefersReducedMotion ? undefined : { y: -1, scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={{ duration: TIMING.hover, ease: TRANSITION_EASE }}
                    onClick={() => handleExplain(t)}
                    disabled={explaining}
                    className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 hover:border-blue-500/60 dark:hover:border-cyan-400/50 hover:text-blue-600 dark:hover:text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {t}
                  </motion.button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {explaining ? (
                  <motion.div
                    key="explaining-loading"
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                    className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800"
                  >
                    <AILoadingIndicator text="CareerNova AI is thinking..." />
                    <SkeletonLoader showHeader={false} lines={4} className="p-4" />
                  </motion.div>
                ) : explanation ? (
                  <motion.div
                    key={explanation.topic}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: TIMING.card, ease: TRANSITION_EASE }}
                    className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-base">{explanation.topic}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{explanation.summary}</p>
                      </div>
                      <AnimatedButton
                        variant={learningProgress.completedTopics.includes(explanation.topic) ? 'ghost' : 'outline'}
                        size="xs"
                        onClick={() => handleMarkTopicDone(explanation.topic)}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />}
                        className={
                          learningProgress.completedTopics.includes(explanation.topic)
                            ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400'
                            : ''
                        }
                      >
                        {learningProgress.completedTopics.includes(explanation.topic)
                          ? 'Mastered'
                          : 'Mark Learned'}
                      </AnimatedButton>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {explanation.simpleExplanation}
                    </p>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Key Takeaways
                      </p>
                      <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                        {explanation.keyTakeaways.map((k) => (
                          <li key={k}>· {k}</li>
                        ))}
                      </ul>
                    </div>

                    {explanation.codeExample && (
                      <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto border border-slate-800">
                        <code>{explanation.codeExample}</code>
                      </pre>
                    )}

                    <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1">
                      <p className="font-semibold">Practice Check:</p>
                      <p className="text-slate-600 dark:text-slate-300">{explanation.practiceQuestion}</p>
                      <p className="text-blue-600 dark:text-cyan-400 pt-1">Next: {explanation.nextStep}</p>
                    </div>
                  </motion.div>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                    Enter any technical or career concept above to get an intuitive, beginner-friendly walkthrough with code and practice checks.
                  </p>
                )}
              </AnimatePresence>
            </AnimatedCard>
          </StaggerItem>

          {/* Daily Coding Challenge */}
          <StaggerItem>
            <AnimatedCard className="p-6 space-y-5 h-full">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 group">
                  <Code2
                    className="w-5 h-5 text-violet-500 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-lg font-semibold">Daily Coding Challenge</h2>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={challengeLang}
                    onChange={(e) => setChallengeLang(e.target.value)}
                    aria-label="Programming language for coding challenge"
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <AnimatedButton
                    variant="violet"
                    size="xs"
                    onClick={handleGenerateChallenge}
                    loading={generatingChallenge}
                    loadingText="Generating..."
                  >
                    New Challenge
                  </AnimatedButton>
                </div>
              </div>

              {generatingChallenge ? (
                <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <AILoadingIndicator text="CareerNova AI is thinking..." />
                  <SkeletonLoader showHeader={false} lines={4} className="p-4" />
                </div>
              ) : challenge ? (
                <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-base">{challenge.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {challenge.language} · {challenge.difficulty}
                      </p>
                    </div>
                    <AnimatedButton
                      variant={learningProgress.completedChallengeIds.includes(challenge.id) ? 'ghost' : 'outline'}
                      size="xs"
                      onClick={() => handleToggleChallengeSolved(challenge.id)}
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />}
                      className={
                        learningProgress.completedChallengeIds.includes(challenge.id)
                          ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400'
                          : ''
                      }
                    >
                      {learningProgress.completedChallengeIds.includes(challenge.id)
                        ? 'Solved'
                        : 'Mark Solved'}
                    </AnimatedButton>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {challenge.prompt}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-600 dark:text-slate-400 mb-1">Sample Input</p>
                      <p>{challenge.sampleInput}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-600 dark:text-slate-400 mb-1">Expected Output</p>
                      <p>{challenge.sampleOutput}</p>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="challenge-scratchpad" className="block text-xs font-medium mb-1.5">
                      Your Solution Workspace
                    </label>
                    <textarea
                      id="challenge-scratchpad"
                      rows={6}
                      value={codeDraft}
                      onChange={(e) => setCodeDraft(e.target.value)}
                      className="w-full p-3 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs border border-slate-800"
                    />
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowSolutionOutline((s) => !s)}
                      className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      {showSolutionOutline ? 'Hide Hints & Solution Outline' : 'Show Hints & Solution Outline'}
                    </button>
                    <AnimatePresence>
                      {showSolutionOutline && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                          transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 text-xs space-y-2"
                        >
                          <p className="font-semibold">Hints:</p>
                          <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                            {challenge.hints.map((h) => (
                              <li key={h}>· {h}</li>
                            ))}
                          </ul>
                          <p className="font-semibold pt-1">Approach Outline:</p>
                          <p className="text-slate-600 dark:text-slate-300">{challenge.solutionOutline}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Generate a tailored practice challenge in {challengeLang} based on your skill level.
                  </p>
                </div>
              )}
            </AnimatedCard>
          </StaggerItem>
        </div>
      </StaggerContainer>
    </div>
  );
}
