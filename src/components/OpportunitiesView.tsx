import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ExternalLink, Radar, Sparkles } from 'lucide-react';
import { matchOpportunitiesApi } from '../lib/api';
import { isSafeHttpsUrl } from '../lib/validation';
import { AILoadingIndicator, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  TIMING,
  TRANSITION_EASE,
  useVisitedSection,
} from './PageTransitions';
import type { OpportunityItem, StudentProfile } from '../types/career';

interface OpportunitiesViewProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  loading?: boolean;
}

const CATEGORIES = [
  'All',
  'Hackathon',
  'Internship',
  'Competition',
  'Fellowship',
  'Scholarship',
  'Developer Event',
] as const;

export function OpportunitiesView({
  profile,
  opportunities,
  loading = false,
}: OpportunitiesViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const alreadyVisited = useVisitedSection('opportunities-grid');
  const [categoryFilter, setCategoryFilter] = useState<(typeof CATEGORIES)[number]>('All');
  const [sortOrder, setSortOrder] = useState<'default' | 'verified' | 'title'>('default');
  const [matchMap, setMatchMap] = useState<Record<string, string>>({});
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const base =
      categoryFilter === 'All'
        ? opportunities
        : opportunities.filter((o) => o.category === categoryFilter);
    if (sortOrder === 'verified') {
      return [...base].sort((a, b) =>
        a.dataStatus === b.dataStatus ? 0 : a.dataStatus === 'Verified Program' ? -1 : 1,
      );
    }
    if (sortOrder === 'title') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title));
    }
    return base;
  }, [opportunities, categoryFilter, sortOrder]);

  const handleAnalyzeFit = async () => {
    setError(null);
    setMatching(true);
    try {
      const res = await matchOpportunitiesApi(profile);
      setMatchMap(res.matches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate match explanations.');
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-cyan-400">
            <Radar className="w-4 h-4" aria-hidden="true" />
            <span>Opportunity Radar · Transparent Program Directory</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Hackathons, Internships &amp; Fellowships
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Verified recurring programs include official portals and cycle guidance. Demonstration templates are explicitly marked as Sample Demonstration so deadlines and eligibility are never fabricated.
          </p>
        </div>

        <AnimatedButton
          variant="primary"
          size="md"
          onClick={handleAnalyzeFit}
          loading={matching}
          loadingText="Matching Profile..."
          leftIcon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
        >
          Explain My Fit with AI
        </AnimatedButton>
      </header>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      <AnimatePresence>
        {matching && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          >
            <AILoadingIndicator text="CareerNova AI is thinking..." />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Filter Tabs & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter opportunities by category"
          className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 w-fit"
        >
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="opp-category-pill"
                    transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white dark:bg-slate-900 shadow-sm"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'default' | 'verified' | 'title')}
          aria-label="Sort opportunities"
          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
        >
          <option value="default">Sort: Featured</option>
          <option value="verified">Sort: Verified First</option>
          <option value="title">Sort: Alphabetical</option>
        </select>
      </div>

      {/* Opportunities Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonLoader key={i} lines={4} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AnimatePresence mode="popLayout">
            {filtered.map((opp, idx) => {
              const fitNote = matchMap[opp.id] || opp.matchExplanation;
              return (
                <motion.article
                  key={opp.id}
                  layout={!prefersReducedMotion}
                  initial={
                    prefersReducedMotion || alreadyVisited
                      ? false
                      : { opacity: 0, y: 12, scale: 0.97 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
                  whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                  transition={{
                    duration: TIMING.card,
                    delay: prefersReducedMotion || alreadyVisited ? 0 : Math.min(idx * 0.075, 0.3),
                    ease: TRANSITION_EASE,
                  }}
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800/85 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md p-6 flex flex-col justify-between gap-4 hover:border-blue-500/45 dark:hover:border-cyan-400/40 hover:shadow-[0_12px_32px_rgba(37,99,235,0.12)] transition-[border-color,box-shadow] duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {opp.category} · {opp.organization}
                      </span>
                      <span
                        className={`font-medium ${
                          opp.dataStatus === 'Verified Program'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {opp.dataStatus}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-bold group-hover:text-blue-600 dark:group-hover:text-cyan-300 transition-colors">
                      {opp.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {opp.description}
                    </p>

                    <div className="text-xs space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p>
                        <span className="font-semibold">Eligibility:</span> {opp.eligibility}
                      </p>
                      <p>
                        <span className="font-semibold">Required Skills:</span>{' '}
                        {opp.requiredSkills.join(' · ')}
                      </p>
                      <p>
                        <span className="font-semibold">Cycle / Deadline:</span> {opp.deadlineNote}
                      </p>
                    </div>

                    <AnimatePresence>
                      {fitNote && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                          transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                          className="rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 p-3 text-xs text-blue-800 dark:text-blue-200"
                        >
                          <span className="font-semibold">Match Note:</span> {fitNote}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="pt-2">
                    {isSafeHttpsUrl(opp.officialUrl) ? (
                      <a
                        href={opp.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline group-hover:translate-x-0.5 transition-transform duration-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Visit Official Portal
                      </a>
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        Official URL unavailable
                      </span>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
