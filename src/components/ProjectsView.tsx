import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookmarkPlus,
  ChevronDown,
  ExternalLink,
  FolderGit2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { recommendProjectsApi } from '../lib/api';
import { safeHttpsUrlSchema } from '../lib/validation';
import { LoadingOrb, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  StaggerContainer,
  StaggerItem,
  TIMING,
  TRANSITION_EASE,
} from './PageTransitions';
import type { PortfolioProject, StudentProfile } from '../types/career';

interface ProjectsViewProps {
  profile: StudentProfile;
  selectedCareer: string;
  projects: PortfolioProject[];
  onSaveProject: (project: PortfolioProject, successMessage?: string) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
}

export function ProjectsView({
  profile,
  selectedCareer,
  projects,
  onSaveProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const [focusSkill, setFocusSkill] = useState('');
  const [recommendations, setRecommendations] = useState<
    Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>[]
  >([]);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [savingTitle, setSavingTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'All' | PortfolioProject['status']>('All');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'difficulty'>('recent');
  const [expandedProjectIds, setExpandedProjectIds] = useState<string[]>([]);

  const [editingUrlId, setEditingUrlId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customProblem, setCustomProblem] = useState('');
  const [customAim, setCustomAim] = useState('');
  const [customTech, setCustomTech] = useState('');
  const [customGithub, setCustomGithub] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  const filteredProjects = useMemo(() => {
    const base =
      statusFilter === 'All' ? projects : projects.filter((p) => p.status === statusFilter);
    if (sortBy === 'title') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'difficulty') {
      const rank: Record<PortfolioProject['difficulty'], number> = {
        Beginner: 1,
        Intermediate: 2,
        Advanced: 3,
      };
      return [...base].sort((a, b) => (rank[a.difficulty] || 2) - (rank[b.difficulty] || 2));
    }
    return base;
  }, [projects, statusFilter, sortBy]);

  const toggleProjectDetails = (id: string) => {
    setExpandedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleGenerateProjects = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoadingRecs(true);
    try {
      const res = await recommendProjectsApi({
        profile,
        selectedCareer,
        focusSkill: focusSkill.trim(),
      });
      setRecommendations(res.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project ideas.');
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleSaveRecommended = async (
    item: Omit<PortfolioProject, 'id' | 'status' | 'githubUrl'>,
  ) => {
    setError(null);
    setSavingTitle(item.title);
    try {
      const newProj: PortfolioProject = {
        ...item,
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        status: 'Planned',
        githubUrl: '',
      };
      await onSaveProject(newProj, 'Project successfully added!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSavingTitle(null);
    }
  };

  const handleStatusChange = async (
    proj: PortfolioProject,
    status: PortfolioProject['status'],
  ) => {
    setError(null);
    try {
      await onSaveProject({ ...proj, status }, 'Your progress has been updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update project status.');
    }
  };

  const handleSaveGithubUrl = async (proj: PortfolioProject) => {
    const parsed = safeHttpsUrlSchema.safeParse(urlInput);
    if (!parsed.success) {
      setUrlError(parsed.error.issues[0]?.message || 'Invalid HTTPS URL.');
      return;
    }
    setUrlError(null);
    try {
      await onSaveProject({ ...proj, githubUrl: parsed.data }, 'Your progress has been updated.');
      setEditingUrlId(null);
      setUrlInput('');
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to save GitHub repository link.');
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (customTitle.trim().length < 2 || customProblem.trim().length < 5) {
      setError('Enter a project title and problem statement.');
      return;
    }
    const urlCheck = safeHttpsUrlSchema.safeParse(customGithub);
    if (!urlCheck.success) {
      setError(urlCheck.error.issues[0]?.message || 'GitHub URL must start with https://');
      return;
    }
    const techs = customTech
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingCustom(true);
    try {
      await onSaveProject(
        {
          id: `proj-${Date.now()}`,
          title: customTitle.trim(),
          problemStatement: customProblem.trim(),
          aim: customAim.trim() || customProblem.trim(),
          technologies: techs.length > 0 ? techs : ['Self-Selected Stack'],
          features: ['Core user workflow', 'Clean README documentation'],
          developmentSteps: ['Design scope', 'Implement core feature', 'Publish to GitHub'],
          expectedOutcome: 'Demonstrates practical problem-solving in student portfolio.',
          difficulty: 'Intermediate',
          status: 'In Progress',
          githubUrl: urlCheck.data,
        },
        'Project successfully added!',
      );
      setCustomTitle('');
      setCustomProblem('');
      setCustomAim('');
      setCustomTech('');
      setCustomGithub('');
      setShowCustomForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add project.');
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner */}
      <AnimatedCard
        interactive={false}
        className="overflow-hidden grid grid-cols-1 lg:grid-cols-3 items-stretch group"
      >
        <div className="lg:col-span-2 p-6 sm:p-8 space-y-5 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
              Build &amp; Showcase Projects · {selectedCareer}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              AI Project Studio &amp; Portfolio
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Generate real-world project blueprints tailored to your {profile.educationLevel} level and save completed builds with verified GitHub repository links.
            </p>
          </div>

          <form onSubmit={handleGenerateProjects} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value)}
              placeholder="Optional focus skill (e.g., C programming, Python, React)..."
              aria-label="Optional focus skill for project recommendations"
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <AnimatedButton
              type="submit"
              variant="primary"
              size="sm"
              loading={loadingRecs}
              loadingText="Generating Blueprints..."
              leftIcon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
            >
              Recommend 3 Projects
            </AnimatedButton>
          </form>
        </div>

        <div className="min-h-[200px] bg-slate-900 relative overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/project_studio_minimal_1796360337736.jpg"
              alt="Engineering blueprint studio"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:h-full transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 bg-slate-900 text-xs text-slate-400">
              Project Blueprint Studio
            </div>
          )}
        </div>
      </AnimatedCard>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      {/* AI Recommended Blueprints / Loading State */}
      {loadingRecs ? (
        <div className="space-y-4">
          <AnimatedCard interactive={false} className="p-8">
            <LoadingOrb
              size="md"
              message="Designing custom project blueprints..."
              submessage={`Tailoring 3 practical builds for ${selectedCareer}${focusSkill.trim() ? ` using ${focusSkill.trim()}` : ''}.`}
            />
          </AnimatedCard>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SkeletonLoader lines={5} />
            <SkeletonLoader lines={5} />
            <SkeletonLoader lines={5} />
          </div>
        </div>
      ) : (
        <AnimatePresence>
          {recommendations.length > 0 && (
            <motion.section
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: TIMING.section, ease: TRANSITION_EASE }}
              className="space-y-4"
            >
              <h2 className="font-display text-lg font-semibold">Recommended Project Blueprints</h2>
              <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-5" stagger={0.075}>
                {recommendations.map((rec) => {
                  const alreadySaved = projects.some(
                    (p) => p.title.toLowerCase() === rec.title.toLowerCase(),
                  );
                  return (
                    <StaggerItem key={rec.title}>
                      <AnimatedCard className="h-full p-6 flex flex-col justify-between gap-5">
                        <div className="space-y-3">
                          <p className="text-xs font-mono text-blue-600 dark:text-cyan-400">
                            {rec.difficulty} · {rec.technologies.slice(0, 3).join(' · ')}
                          </p>
                          <h3 className="font-display text-lg font-bold">{rec.title}</h3>
                          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
                            <p>
                              <span className="font-semibold text-slate-900 dark:text-white">Problem:</span>{' '}
                              {rec.problemStatement}
                            </p>
                            <p>
                              <span className="font-semibold text-slate-900 dark:text-white">Aim:</span>{' '}
                              {rec.aim}
                            </p>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white mb-1">Key Features:</p>
                              <ul className="space-y-0.5">
                                {rec.features.slice(0, 4).map((f) => (
                                  <li key={f}>· {f}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white mb-1">Development Steps:</p>
                              <ol className="space-y-0.5">
                                {rec.developmentSteps.slice(0, 4).map((s, idx) => (
                                  <li key={s}>
                                    {idx + 1}. {s}
                                  </li>
                                ))}
                              </ol>
                            </div>
                            <p>
                              <span className="font-semibold text-slate-900 dark:text-white">Outcome:</span>{' '}
                              {rec.expectedOutcome}
                            </p>
                          </div>
                        </div>

                        <AnimatedButton
                          variant={alreadySaved ? 'outline' : 'primary'}
                          size="xs"
                          disabled={alreadySaved || Boolean(savingTitle)}
                          loading={savingTitle === rec.title}
                          loadingText="Saving..."
                          onClick={() => handleSaveRecommended(rec)}
                          leftIcon={<BookmarkPlus className="w-4 h-4" aria-hidden="true" />}
                          className="w-full"
                        >
                          {alreadySaved ? 'Saved to Portfolio' : 'Save to Portfolio'}
                        </AnimatedButton>
                      </AnimatedCard>
                    </StaggerItem>
                  );
                })}
              </StaggerContainer>
            </motion.section>
          )}
        </AnimatePresence>
      )}

      {/* Saved Portfolio Projects */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FolderGit2 className="w-5 h-5 text-blue-500" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Your Saved Portfolio ({projects.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {projects.length > 0 && (
              <>
                <div
                  role="tablist"
                  aria-label="Filter projects by status"
                  className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70"
                >
                  {(['All', 'Planned', 'In Progress', 'Completed'] as const).map((status) => {
                    const active = statusFilter === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStatusFilter(status)}
                        className={`relative px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="projects-status-pill"
                            transition={{ duration: 0.2, ease: TRANSITION_EASE }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-md bg-white dark:bg-slate-900 shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{status}</span>
                      </button>
                    );
                  })}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'difficulty')}
                  aria-label="Sort portfolio projects"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  <option value="recent">Sort: Recent</option>
                  <option value="title">Sort: Title</option>
                  <option value="difficulty">Sort: Difficulty</option>
                </select>
              </>
            )}

            <AnimatedButton
              variant="outline"
              size="xs"
              onClick={() => setShowCustomForm((v) => !v)}
              leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            >
              Add Custom Project
            </AnimatedButton>
          </div>
        </div>

        <AnimatePresence>
          {showCustomForm && (
            <motion.form
              initial={prefersReducedMotion ? false : { opacity: 0, y: -10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: TIMING.card, ease: TRANSITION_EASE }}
              onSubmit={handleCreateCustom}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/75 backdrop-blur-md p-6 space-y-4"
            >
              <h3 className="font-semibold text-sm">Add Existing or Custom Project</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Project title *"
                  aria-label="Project title"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  value={customTech}
                  onChange={(e) => setCustomTech(e.target.value)}
                  placeholder="Technologies (comma-separated)"
                  aria-label="Technologies used"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  value={customProblem}
                  onChange={(e) => setCustomProblem(e.target.value)}
                  placeholder="Problem statement *"
                  aria-label="Problem statement"
                  className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  value={customAim}
                  onChange={(e) => setCustomAim(e.target.value)}
                  placeholder="Project aim"
                  aria-label="Project aim"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="url"
                  value={customGithub}
                  onChange={(e) => setCustomGithub(e.target.value)}
                  placeholder="https://github.com/username/repo (optional)"
                  aria-label="GitHub repository URL"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <AnimatedButton
                  variant="outline"
                  size="xs"
                  onClick={() => setShowCustomForm(false)}
                >
                  Cancel
                </AnimatedButton>
                <AnimatedButton
                  type="submit"
                  variant="primary"
                  size="xs"
                  loading={savingCustom}
                  loadingText="Saving..."
                >
                  Save Project
                </AnimatedButton>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {projects.length === 0 ? (
          <AnimatedCard interactive={false} className="p-8 text-center space-y-2">
            <p className="text-sm font-medium">No portfolio projects saved yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate tailored project blueprints above or add your existing GitHub builds.
            </p>
          </AnimatedCard>
        ) : filteredProjects.length === 0 ? (
          <AnimatedCard interactive={false} className="p-8 text-center space-y-2">
            <p className="text-sm font-medium">No projects match the selected status filter</p>
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Show all saved projects
            </button>
          </AnimatedCard>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((proj, idx) => {
                const isExpanded = expandedProjectIds.includes(proj.id);
                return (
                  <motion.article
                    key={proj.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    transition={{
                      duration: TIMING.card,
                      delay: prefersReducedMotion ? 0 : Math.min(idx * 0.06, 0.24),
                      ease: TRANSITION_EASE,
                    }}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800/85 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md p-6 space-y-4 hover:border-blue-500/45 dark:hover:border-cyan-400/40 hover:shadow-[0_12px_32px_rgba(37,99,235,0.12)] transition-[border-color,box-shadow] duration-200"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold">{proj.title}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {proj.difficulty} · {proj.technologies.join(' · ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={proj.status}
                          onChange={(e) =>
                            handleStatusChange(proj, e.target.value as PortfolioProject['status'])
                          }
                          aria-label={`Status for ${proj.title}`}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                        >
                          <option value="Planned">Planned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>

                        <AnimatedButton
                          variant="outline"
                          size="xs"
                          onClick={() => toggleProjectDetails(proj.id)}
                          aria-expanded={isExpanded}
                          rightIcon={
                            <motion.span
                              animate={{ rotate: isExpanded ? 180 : 0 }}
                              transition={{ duration: 0.2, ease: TRANSITION_EASE }}
                              className="inline-flex"
                            >
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </motion.span>
                          }
                        >
                          {isExpanded ? 'Hide Details' : 'Project Details'}
                        </AnimatedButton>

                        <motion.button
                          type="button"
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                          transition={{ duration: 0.15 }}
                          onClick={() => onDeleteProject(proj.id)}
                          aria-label={`Delete ${proj.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </motion.button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {proj.problemStatement}
                    </p>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                          transition={{ duration: 0.24, ease: TRANSITION_EASE }}
                          className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300"
                        >
                          <div className="space-y-1.5">
                            <p className="font-semibold text-slate-900 dark:text-white">Project Aim</p>
                            <p className="leading-relaxed">{proj.aim}</p>
                            <p className="font-semibold text-slate-900 dark:text-white pt-1">Key Features</p>
                            <ul className="space-y-0.5">
                              {proj.features.map((f) => (
                                <li key={f}>· {f}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="space-y-1.5">
                            <p className="font-semibold text-slate-900 dark:text-white">Development Steps</p>
                            <ol className="space-y-0.5">
                              {proj.developmentSteps.map((step, i) => (
                                <li key={step}>
                                  {i + 1}. {step}
                                </li>
                              ))}
                            </ol>
                            <p className="pt-1">
                              <span className="font-semibold text-slate-900 dark:text-white">Expected Outcome:</span>{' '}
                              {proj.expectedOutcome}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      {editingUrlId === proj.id ? (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <input
                            type="url"
                            value={urlInput}
                            onChange={(e) => setUrlInput(e.target.value)}
                            placeholder="https://github.com/username/repository"
                            aria-label="GitHub repository URL"
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                          <AnimatedButton
                            variant="primary"
                            size="xs"
                            onClick={() => handleSaveGithubUrl(proj)}
                          >
                            Save Link
                          </AnimatedButton>
                          <AnimatedButton
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setEditingUrlId(null);
                              setUrlError(null);
                            }}
                          >
                            Cancel
                          </AnimatedButton>
                          <AnimatedAlert message={urlError} className="text-xs text-rose-500" />
                        </div>
                      ) : (
                        <>
                          <div className="text-xs">
                            {proj.githubUrl ? (
                              <a
                                href={proj.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-blue-600 dark:text-cyan-400 hover:underline font-medium"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                {proj.githubUrl}
                              </a>
                            ) : (
                              <span className="text-slate-600 dark:text-slate-400">No GitHub repository linked yet</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUrlId(proj.id);
                              setUrlInput(proj.githubUrl || '');
                              setUrlError(null);
                            }}
                            className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            {proj.githubUrl ? 'Update GitHub Link' : 'Add GitHub Link'}
                          </button>
                        </>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
