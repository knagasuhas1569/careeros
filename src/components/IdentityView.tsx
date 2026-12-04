import { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Download, Save, Sparkles } from 'lucide-react';
import { generateIdentityApi } from '../lib/api';
import { AILoadingIndicator, SkeletonLoader } from './LoadingSystem';
import {
  AnimatedAlert,
  AnimatedButton,
  AnimatedCard,
  StaggerContainer,
  StaggerItem,
  TIMING,
  TRANSITION_EASE,
} from './PageTransitions';
import type { PortfolioProject, ResumeDraft, StudentProfile } from '../types/career';

interface IdentityViewProps {
  profile: StudentProfile;
  selectedCareer: string;
  projects: PortfolioProject[];
  completedTasksCount: number;
  resumeDraft: ResumeDraft;
  onSaveResumeDraft: (draft: ResumeDraft, successMessage?: string) => Promise<void> | void;
}

export function IdentityView({
  profile,
  selectedCareer,
  projects,
  completedTasksCount,
  resumeDraft,
  onSaveResumeDraft,
}: IdentityViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [draft, setDraft] = useState<ResumeDraft>(resumeDraft);
  const [targetRole, setTargetRole] = useState(
    resumeDraft.targetRole || selectedCareer || profile.dreamCareer,
  );
  const [generating, setGenerating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'resume' | 'linkedin' | 'interview'>('resume');
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(resumeDraft);
    setTargetRole(resumeDraft.targetRole || selectedCareer || profile.dreamCareer);
  }, [resumeDraft, selectedCareer, profile.dreamCareer]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const updateDraftField = <K extends keyof ResumeDraft>(key: K, value: ResumeDraft[K]) => {
    const nextDraft = { ...draft, [key]: value };
    setDraft(nextDraft);
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void onSaveResumeDraft(nextDraft);
    }, 900);
  };

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const res = await generateIdentityApi({
        profile,
        selectedCareer,
        projects: projects.map((p) => ({
          title: p.title,
          technologies: p.technologies,
          expectedOutcome: p.expectedOutcome,
          status: p.status,
          githubUrl: p.githubUrl || '',
        })),
        completedTasksCount,
        mode: 'all',
        targetRole: targetRole.trim() || selectedCareer,
      });
      setDraft(res.identity);
      await onSaveResumeDraft(res.identity, 'Your progress has been updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate professional identity assets.');
    } finally {
      setGenerating(false);
    }
  };

  const handleExplicitSave = async () => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setError(null);
    setSavingDraft(true);
    try {
      await onSaveResumeDraft({ ...draft, targetRole: targetRole.trim() || draft.targetRole }, 'Changes saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 48;
    const maxWidth = pageWidth - margin * 2;
    let y = 56;

    const addWrappedText = (text: string, fontSize: number, bold = false, spacing = 14) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      for (const line of lines) {
        if (y > 760) {
          doc.addPage();
          y = 56;
        }
        doc.text(line, margin, y);
        y += spacing;
      }
    };

    addWrappedText(profile.fullName, 20, true, 24);
    const contactParts = [
      `${profile.state}, ${profile.country}`,
      profile.email || '',
      `Target Role: ${draft.targetRole || targetRole}`,
    ].filter(Boolean);
    addWrappedText(contactParts.join('  |  '), 10, false, 18);

    y += 6;
    doc.setDrawColor(180);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    addWrappedText('PROFESSIONAL SUMMARY', 11, true, 16);
    addWrappedText(
      draft.professionalSummary ||
        `${profile.educationLevel} student in ${profile.branchOrDepartment} building toward ${targetRole}.`,
      10,
      false,
      14,
    );
    y += 10;

    addWrappedText('EDUCATION', 11, true, 16);
    addWrappedText(
      `${profile.educationLevel} — ${profile.branchOrDepartment} (${profile.currentYear})`,
      10,
      true,
      14,
    );
    if (profile.institutionName) {
      addWrappedText(profile.institutionName, 10, false, 14);
    }
    addWrappedText(`Favorite Subjects: ${profile.favoriteSubjects}`, 10, false, 14);
    y += 10;

    addWrappedText('SKILLS', 11, true, 16);
    const activeSkillsText =
      draft.skillsSummary ||
      profile.skills
        .filter((s) => s.level !== 'Not Started')
        .map((s) => `${s.name} (${s.level})`)
        .join(', ');
    addWrappedText(activeSkillsText || 'Developing foundational technical skills', 10, false, 14);
    y += 10;

    addWrappedText('PROJECTS', 11, true, 16);
    if (projects.length === 0) {
      addWrappedText(
        'Currently building initial portfolio projects via CareerNova AI roadmap.',
        10,
        false,
        14,
      );
    } else {
      projects.forEach((p) => {
        addWrappedText(`${p.title} (${p.status})`, 10, true, 14);
        addWrappedText(`Technologies: ${p.technologies.join(', ')}`, 9, false, 13);
        addWrappedText(`• ${p.aim} — ${p.expectedOutcome}`, 10, false, 14);
        if (p.githubUrl) {
          addWrappedText(`Repository: ${p.githubUrl}`, 9, false, 13);
        }
        y += 4;
      });
    }

    const safeFileName = `${profile.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_resume.pdf`;
    doc.save(safeFileName);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
            Professional Identity · Strictly Grounded in Verified Profile &amp; Projects
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Resume, LinkedIn &amp; Interview Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Craft honest, ATS-ready resume drafts, LinkedIn headlines, and interview answers. CareerNova AI never fabricates degrees, jobs, or awards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            aria-label="Target role for resume and interview prep"
            placeholder="Target role..."
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <AnimatedButton
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            loading={generating}
            loadingText="Drafting..."
            leftIcon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
          >
            Generate Assets
          </AnimatedButton>
          <AnimatedButton
            variant="outline"
            size="sm"
            onClick={handleExplicitSave}
            loading={savingDraft}
            loadingText="Saving..."
            leftIcon={<Save className="w-4 h-4" aria-hidden="true" />}
          >
            Save Draft
          </AnimatedButton>
          <AnimatedButton
            variant="outline"
            size="sm"
            onClick={handleDownloadPdf}
            leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
          >
            Download PDF
          </AnimatedButton>
        </div>
      </header>

      <AnimatedAlert
        message={error}
        className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
      />

      {generating && (
        <div className="space-y-4">
          <AILoadingIndicator text="CareerNova AI is thinking..." />
          <SkeletonLoader lines={4} />
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Professional identity sections"
        className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 w-fit"
      >
        {(
          [
            { id: 'resume', label: 'Resume Builder' },
            { id: 'linkedin', label: 'LinkedIn & Bio' },
            { id: 'interview', label: 'Interview Prep' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="identity-tab-pill"
                  transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-white dark:bg-slate-900 shadow-sm"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {activeTab === 'resume' && (
          <motion.div
            key="tab-resume"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: TIMING.section, ease: TRANSITION_EASE }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <AnimatedCard interactive={false} className="lg:col-span-2 p-6 sm:p-8 space-y-6">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="font-display text-xl font-bold">{profile.fullName}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {profile.state}, {profile.country}
                  {profile.email ? ` · ${profile.email}` : ''} · {profile.educationLevel} ({profile.branchOrDepartment})
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="resume-summary" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Professional Summary (Editable)
                </label>
                <textarea
                  id="resume-summary"
                  rows={3}
                  value={draft.professionalSummary}
                  onChange={(e) => updateDraftField('professionalSummary', e.target.value)}
                  placeholder="Click Generate Assets above or write your career summary..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="skills-summary" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Skills Summary (Editable)
                </label>
                <textarea
                  id="skills-summary"
                  rows={2}
                  value={draft.skillsSummary}
                  onChange={(e) => updateDraftField('skillsSummary', e.target.value)}
                  placeholder="Technical and soft skills from your profile..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Saved Project Portfolio ({projects.length})
                </h3>
                {projects.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Save projects in Build Projects to automatically include them in your PDF resume.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {projects.map((p) => (
                      <li key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <p className="font-semibold">
                          {p.title} · <span className="font-normal text-xs text-slate-600 dark:text-slate-400">{p.status}</span>
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{p.expectedOutcome}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </AnimatedCard>

            <AnimatedCard className="p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Resume Improvement Tips</h2>
              {draft.resumeImprovements.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Click &quot;Generate Assets&quot; to receive tailored suggestions based on your actual profile and projects.
                </p>
              ) : (
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {draft.resumeImprovements.map((tip) => (
                    <li key={tip}>· {tip}</li>
                  ))}
                </ul>
              )}
            </AnimatedCard>
          </motion.div>
        )}

        {activeTab === 'linkedin' && (
          <motion.div
            key="tab-linkedin"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: TIMING.section, ease: TRANSITION_EASE }}
          >
            <AnimatedCard interactive={false} className="p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <label htmlFor="linkedin-headline" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  LinkedIn Headline
                </label>
                <input
                  id="linkedin-headline"
                  type="text"
                  value={draft.linkedinHeadline}
                  onChange={(e) => updateDraftField('linkedinHeadline', e.target.value)}
                  placeholder="Click Generate Assets to draft your headline..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="professional-bio" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Professional Bio / About Section
                </label>
                <textarea
                  id="professional-bio"
                  rows={5}
                  value={draft.professionalBio}
                  onChange={(e) => updateDraftField('professionalBio', e.target.value)}
                  placeholder="Your grounded student story, interests, and 6-month direction..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  LinkedIn Optimization Checklist
                </h3>
                {draft.linkedinSuggestions.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400">Generate assets to view LinkedIn recommendations.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {draft.linkedinSuggestions.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                )}
              </div>
            </AnimatedCard>
          </motion.div>
        )}

        {activeTab === 'interview' && (
          <motion.section
            key="tab-interview"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: TIMING.section, ease: TRANSITION_EASE }}
            className="space-y-4"
          >
            {draft.interviewQuestions.length === 0 ? (
              <AnimatedCard interactive={false} className="p-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Click &quot;Generate Assets&quot; above to create tailored interview questions and answer frameworks for {targetRole}.
                </p>
              </AnimatedCard>
            ) : (
              <StaggerContainer sectionKey="identity-interview" className="space-y-4" stagger={0.075}>
                {draft.interviewQuestions.map((iq, idx) => (
                  <StaggerItem key={iq.question}>
                    <AnimatedCard className="p-6 space-y-3">
                      <h2 className="font-display text-base font-bold">
                        0{idx + 1}. {iq.question}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Why interviewers ask this: {iq.whyAsked}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        <span className="font-semibold">Answer Framework:</span> {iq.answerFramework}
                      </p>
                      <p className="text-xs text-blue-600 dark:text-cyan-400">
                        Practice Tip: {iq.practiceTip}
                      </p>
                    </AnimatedCard>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
