import { useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { LoadingOrb, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  StaggerContainer,
  StaggerItem,
} from './PageTransitions';
import type { CareerRecommendation, StudentProfile } from '../types/career';

interface DiscoveryViewProps {
  profile: StudentProfile;
  recommendations: CareerRecommendation[];
  selectedCareerTitle: string;
  onSelectCareer: (careerTitle: string) => Promise<void>;
  onRefreshRecommendations: () => Promise<void>;
}

export function DiscoveryView({
  profile,
  recommendations,
  selectedCareerTitle,
  onSelectCareer,
  onRefreshRecommendations,
}: DiscoveryViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [switchingCareer, setSwitchingCareer] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (title: string) => {
    setError(null);
    setSwitchingCareer(title);
    try {
      await onSelectCareer(title);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch career roadmap.');
    } finally {
      setSwitchingCareer(null);
    }
  };

  const handleRefresh = async () => {
    setError(null);
    setRefreshing(true);
    try {
      await onRefreshRecommendations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh career discovery.');
    } finally {
      setRefreshing(false);
    }
  };

  const activeSkills = profile.skills.filter((s) => s.level !== 'Not Started');

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <AnimatedCard
        interactive={false}
        className="overflow-hidden grid grid-cols-1 lg:grid-cols-3 items-stretch group"
      >
        <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
              AI Career Discovery · {profile.educationLevel} · {profile.branchOrDepartment}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance]">
              Top 3 Personalized Career Matches
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Based on your interests ({profile.careerInterests.join(', ')}), favorite subjects ({profile.favoriteSubjects}), and goal ({profile.mainGoal}), Gemini has analyzed three high-alignment pathways. These recommendations serve as structured guidance—your consistency and projects shape your outcome.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AnimatedButton
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              loading={refreshing}
              loadingText="Analyzing Profile..."
              leftIcon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            >
              Re-run Discovery Analysis
            </AnimatedButton>
          </div>
        </div>

        <div className="min-h-[200px] bg-slate-900 relative overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/career_blueprint_isometric_1796360336041.jpg"
              alt="Isometric career pathways illustration"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:h-full transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-slate-900 to-indigo-950 text-xs text-slate-400">
              Career Architecture Map
            </div>
          )}
        </div>
      </AnimatedCard>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      {/* Skills Analysis & Track Comparison Cards */}
      <StaggerContainer
        sectionKey="discovery-analysis"
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
        stagger={0.075}
      >
        <StaggerItem>
          <AnimatedCard className="h-full p-6 space-y-2.5">
            <h2 className="font-display text-base font-bold">Skills Analysis Snapshot</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active strengths carried into discovery ({activeSkills.length} rated)
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {activeSkills.length > 0
                ? activeSkills.map((s) => `${s.name} (${s.level})`).join(' · ')
                : 'Starting from foundational exploration—recommended tracks include beginner ramp-up milestones.'}
            </p>
          </AnimatedCard>
        </StaggerItem>

        <StaggerItem>
          <AnimatedCard className="h-full p-6 space-y-2.5">
            <h2 className="font-display text-base font-bold">Career Comparison Overview</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active Track: <span className="font-semibold text-blue-600 dark:text-cyan-400">{selectedCareerTitle}</span>
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              Compare core technical stacks, beginner project complexity, and long-term role progression across all three pathways below before switching your active roadmap.
            </p>
          </AnimatedCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Career Recommendation Cards / Loading State */}
      {refreshing ? (
        <div className="space-y-6">
          <AnimatedCard interactive={false} className="p-8">
            <LoadingOrb
              size="md"
              message="Analyzing your skills and career alignment..."
              submessage="Updating your top 3 personalized career pathways and skill gap insights."
            />
          </AnimatedCard>
          <SkeletonLoader lines={4} />
          <SkeletonLoader lines={4} />
        </div>
      ) : (
        <StaggerContainer sectionKey="discovery-cards" className="space-y-6" stagger={0.08}>
          {recommendations.map((career, index) => {
            const isActive = career.title === selectedCareerTitle;
            const isSwitching = switchingCareer === career.title;

            return (
              <StaggerItem key={career.title}>
                <AnimatedCard active={isActive} className="p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                    <div className="space-y-1.5">
                      <p className="text-xs font-mono text-blue-600 dark:text-cyan-400">
                        Recommendation 0{index + 1} {isActive ? '· Active Career Track' : ''}
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl font-bold">{career.title}</h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                        {career.description}
                      </p>
                    </div>

                    {isActive ? (
                      <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-sm font-medium whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Active Roadmap
                      </span>
                    ) : (
                      <AnimatedButton
                        variant="primary"
                        size="md"
                        onClick={() => handleSelect(career.title)}
                        loading={isSwitching}
                        loadingText="Building Roadmap..."
                        disabled={Boolean(switchingCareer)}
                        rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                      >
                        Build Roadmap for Track
                      </AnimatedButton>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Why This Matches Your Profile
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {career.whyItMatches}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Required Technical Skills
                      </h3>
                      <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {career.technicalSkills.map((s) => (
                          <li key={s}>· {s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Required Soft Skills
                      </h3>
                      <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {career.softSkills.map((s) => (
                          <li key={s}>· {s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Beginner Projects
                      </h3>
                      <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {career.beginnerProjects.map((p) => (
                          <li key={p}>· {p}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Suggested Learning Resources
                      </h3>
                      <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {career.learningResources.map((r) => (
                          <li key={r}>· {r}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Potential Next Steps
                      </h3>
                      <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {career.nextSteps.map((step) => (
                          <li key={step}>· {step}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Career Progression
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {career.progressionPath.join(' -> ')}
                      </p>
                    </div>
                  </div>
                </AnimatedCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}
    </div>
  );
}
