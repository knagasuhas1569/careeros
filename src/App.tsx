import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FuturisticBackground } from './components/FuturisticBackground';
import { DashboardSkeleton, LoadingOrb } from './components/LoadingSystem';
import { TIMING, TRANSITION_EASE, VisitedAnimationProvider } from './components/PageTransitions';
import { SuccessProvider, useSuccessToast } from './components/SuccessToast';
import { WelcomeScreen } from './components/WelcomeScreen';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import {
  fetchOpportunities,
  generateCareerPlanApi,
  regenerateRoadmapApi,
  sendAgentMessageApi,
} from './lib/api';
import { createEmptyResumeDraft } from './lib/profile';
import { MODULE_TITLES, moduleFromPathname, type NavModule } from './lib/routes';

const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard })),
);
const DiscoveryView = lazy(() =>
  import('./components/DiscoveryView').then((m) => ({ default: m.DiscoveryView })),
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView })),
);
const LearnView = lazy(() =>
  import('./components/LearnView').then((m) => ({ default: m.LearnView })),
);
const ProjectsView = lazy(() =>
  import('./components/ProjectsView').then((m) => ({ default: m.ProjectsView })),
);
const OpportunitiesView = lazy(() =>
  import('./components/OpportunitiesView').then((m) => ({ default: m.OpportunitiesView })),
);
const IdentityView = lazy(() =>
  import('./components/IdentityView').then((m) => ({ default: m.IdentityView })),
);
const AgentView = lazy(() =>
  import('./components/AgentView').then((m) => ({ default: m.AgentView })),
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView })),
);
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  clearAllLocalData,
  clearOnboardingDraft,
  deleteAllCloudUserData,
  deleteCloudProject,
  getSavedTheme,
  hasSeenIntro,
  loadLocalData,
  markIntroSeen,
  saveCloudInitialBundle,
  saveCloudMessage,
  saveCloudProject,
  saveLocalMessages,
  saveLocalProfile,
  saveLocalProjects,
  saveLocalWorkspace,
  saveThemePreference,
  subscribeToCloudUser,
  updateCloudProfile,
  updateCloudWorkspace,
} from './lib/storage';
import type {
  AgentActionProposal,
  AgentMessage,
  CareerWorkspace,
  LearningProgress,
  OpportunityItem,
  PortfolioProject,
  ResumeDraft,
  RoadmapTask,
  StudentProfile,
} from './types/career';

function AppContent() {
  const prefersReducedMotion = useReducedMotion();
  const { showSuccess } = useSuccessToast();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getSavedTheme());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [introDone, setIntroDone] = useState<boolean>(() => hasSeenIntro());
  const [editingProfile, setEditingProfile] = useState(false);
  const [activeModule, setActiveModule] = useState<NavModule>(() =>
    typeof window !== 'undefined' ? moduleFromPathname(window.location.pathname) : 'dashboard',
  );

  const initialLocal = loadLocalData();
  const [profile, setProfile] = useState<StudentProfile | null>(initialLocal.profile);
  const [workspace, setWorkspace] = useState<CareerWorkspace | null>(initialLocal.workspace);
  const [projects, setProjects] = useState<PortfolioProject[]>(initialLocal.projects);
  const [messages, setMessages] = useState<AgentMessage[]>(initialLocal.messages);

  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(true);
  const [pendingAgentPrompt, setPendingAgentPrompt] = useState<string | null>(null);
  const [addedActionIds, setAddedActionIds] = useState<string[]>([]);

  const navigateToModule = useCallback((nextModule: NavModule, options?: { replace?: boolean }) => {
    setActiveModule(nextModule);
    if (typeof window !== 'undefined') {
      const targetPath = `/${nextModule}`;
      if (window.location.pathname !== targetPath) {
        if (options?.replace) {
          window.history.replaceState({ module: nextModule }, '', targetPath);
        } else {
          window.history.pushState({ module: nextModule }, '', targetPath);
        }
      }
    }
  }, []);

  // Sync browser back/forward buttons with activeModule
  useEffect(() => {
    const handlePopState = () => {
      const next = moduleFromPathname(window.location.pathname);
      setEditingProfile(false);
      setActiveModule(next);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update document title when navigating inside workspace
  useEffect(() => {
    if (profile && workspace && !editingProfile) {
      document.title = `${MODULE_TITLES[activeModule]} — CareerNova AI`;
    } else if (!introDone && !profile) {
      document.title = 'CareerNova AI — Your Personal AI Career Operating System';
    } else {
      document.title = 'Onboarding — CareerNova AI';
    }
  }, [activeModule, profile, workspace, editingProfile, introDone]);

  // Apply light/dark class on root html element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Load curated opportunities
  useEffect(() => {
    setOpportunitiesLoading(true);
    fetchOpportunities()
      .then(setOpportunities)
      .catch(() => setOpportunities([]))
      .finally(() => setOpportunitiesLoading(false));
  }, []);

  // Firebase Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Attach Firestore listeners only when auth is ready and user is verified
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      return;
    }

    const unsub = subscribeToCloudUser(firebaseUser.uid, {
      onProfile: (cloudProfile) => {
        if (cloudProfile) {
          setProfile(cloudProfile);
          saveLocalProfile(cloudProfile);
          setIntroDone(true);
        }
      },
      onWorkspace: (cloudWorkspace) => {
        if (cloudWorkspace) {
          setWorkspace(cloudWorkspace);
          saveLocalWorkspace(cloudWorkspace);
        }
      },
      onProjects: (cloudProjects) => {
        setProjects(cloudProjects);
        saveLocalProjects(cloudProjects);
      },
      onMessages: (cloudMessages) => {
        setMessages(cloudMessages);
        saveLocalMessages(cloudMessages);
      },
    });

    return () => unsub();
  }, [authReady, firebaseUser]);

  const isCloudVerified = Boolean(firebaseUser && firebaseUser.emailVerified);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const cred = await signInWithGoogle();
      // If user already completed onboarding locally before signing in, sync to Firestore
      if (cred.user.emailVerified && profile && workspace) {
        await saveCloudInitialBundle(cred.user.uid, profile, workspace);
        for (const p of projects) {
          await saveCloudProject(cred.user.uid, p);
        }
        for (const m of messages) {
          await saveCloudMessage(cred.user.uid, m);
        }
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleCompleteOnboarding = async (
    completedProfile: StudentProfile,
    options?: { isProfileUpdate?: boolean },
  ) => {
    const plan = await generateCareerPlanApi(completedProfile);
    const topCareer = plan.recommendations[0]?.title || completedProfile.dreamCareer;
    const newWorkspace: CareerWorkspace = {
      selectedCareerTitle: topCareer,
      careerRecommendations: plan.recommendations,
      roadmap: plan.roadmap,
      completedTaskIds: workspace?.completedTaskIds || [],
      learningProgress: {
        completedChallengeIds: workspace?.learningProgress?.completedChallengeIds || [],
        completedTopics: workspace?.learningProgress?.completedTopics || [],
        completedMilestones: workspace?.learningProgress?.completedMilestones || [],
        skillGapReport: plan.skillGapReport,
        lastChallenge: workspace?.learningProgress?.lastChallenge,
      },
      resumeDraft: workspace?.resumeDraft || createEmptyResumeDraft(completedProfile, topCareer),
    };

    if (isCloudVerified && firebaseUser) {
      await saveCloudInitialBundle(firebaseUser.uid, completedProfile, newWorkspace);
    }

    setProfile(completedProfile);
    setWorkspace(newWorkspace);
    saveLocalProfile(completedProfile);
    saveLocalWorkspace(newWorkspace);
    clearOnboardingDraft();
    markIntroSeen();
    setIntroDone(true);
    setEditingProfile(false);
    navigateToModule('dashboard');

    showSuccess(
      options?.isProfileUpdate
        ? 'Your profile has been updated.'
        : 'Your career journey starts now!',
    );
  };

  const persistWorkspacePatch = async (updated: CareerWorkspace, patch: Partial<CareerWorkspace>) => {
    if (isCloudVerified && firebaseUser) {
      await updateCloudWorkspace(firebaseUser.uid, patch);
    }
    setWorkspace(updated);
    saveLocalWorkspace(updated);
  };

  const handleToggleTask = async (taskId: string) => {
    if (!workspace) return;
    const exists = workspace.completedTaskIds.includes(taskId);
    const nextIds = exists
      ? workspace.completedTaskIds.filter((id) => id !== taskId)
      : [...workspace.completedTaskIds, taskId];
    await persistWorkspacePatch(
      { ...workspace, completedTaskIds: nextIds },
      { completedTaskIds: nextIds },
    );
    showSuccess(exists ? 'Your progress has been updated.' : 'Great job! Task completed.');
  };

  const handleToggleMilestone = async (weekLabel: string) => {
    if (!workspace) return;
    const current = workspace.learningProgress.completedMilestones || [];
    const exists = current.includes(weekLabel);
    const nextMilestones = exists
      ? current.filter((w) => w !== weekLabel)
      : [...current, weekLabel];
    const nextLearning: LearningProgress = {
      ...workspace.learningProgress,
      completedMilestones: nextMilestones,
    };
    await persistWorkspacePatch(
      { ...workspace, learningProgress: nextLearning },
      { learningProgress: nextLearning },
    );
    showSuccess(exists ? 'Your progress has been updated.' : 'Milestone achieved!');
  };

  const handleSelectCareer = async (careerTitle: string) => {
    if (!profile || !workspace) return;
    const res = await regenerateRoadmapApi({
      profile,
      targetCareer: careerTitle,
      completedTaskIds: workspace.completedTaskIds,
    });
    const patch: Partial<CareerWorkspace> = {
      selectedCareerTitle: careerTitle,
      roadmap: res.roadmap,
    };
    await persistWorkspacePatch({ ...workspace, ...patch }, patch);
    navigateToModule('roadmap');
    showSuccess('Your personalized roadmap is ready.');
  };

  const handleRefreshDiscovery = async () => {
    if (!profile || !workspace) return;
    const plan = await generateCareerPlanApi(profile);
    const topCareer = plan.recommendations[0]?.title || workspace.selectedCareerTitle;
    const patch: Partial<CareerWorkspace> = {
      careerRecommendations: plan.recommendations,
      selectedCareerTitle: topCareer,
      roadmap: plan.roadmap,
    };
    await persistWorkspacePatch({ ...workspace, ...patch }, patch);
    showSuccess('Your personalized roadmap is ready.');
  };

  const handleUpdateLearningProgress = async (
    updated: LearningProgress,
    successMessage?: string,
  ) => {
    if (!workspace) return;
    await persistWorkspacePatch(
      { ...workspace, learningProgress: updated },
      { learningProgress: updated },
    );
    if (successMessage) {
      showSuccess(successMessage);
    }
  };

  const handleSaveProject = async (proj: PortfolioProject, successMessage?: string) => {
    const exists = projects.some((p) => p.id === proj.id);
    if (isCloudVerified && firebaseUser) {
      await saveCloudProject(firebaseUser.uid, proj);
    }
    const next = exists
      ? projects.map((p) => (p.id === proj.id ? proj : p))
      : [proj, ...projects];
    setProjects(next);
    saveLocalProjects(next);
    showSuccess(
      successMessage || (exists ? 'Your progress has been updated.' : 'Project successfully added!'),
    );
  };

  const handleDeleteProject = async (projectId: string) => {
    if (isCloudVerified && firebaseUser) {
      await deleteCloudProject(firebaseUser.uid, projectId);
    }
    const next = projects.filter((p) => p.id !== projectId);
    setProjects(next);
    saveLocalProjects(next);
  };

  const handleSaveResumeDraft = async (draft: ResumeDraft, successMessage?: string) => {
    if (!workspace) return;
    await persistWorkspacePatch({ ...workspace, resumeDraft: draft }, { resumeDraft: draft });
    if (successMessage) {
      showSuccess(successMessage);
    }
  };

  const handleSendAgentMessage = async (text: string) => {
    if (!profile || !workspace) return;
    const userMsg: AgentMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    const withUser = [...messages, userMsg];
    setMessages(withUser);
    saveLocalMessages(withUser);
    if (isCloudVerified && firebaseUser) {
      await saveCloudMessage(firebaseUser.uid, userMsg);
    }

    const res = await sendAgentMessageApi({
      profile,
      selectedCareerTitle: workspace.selectedCareerTitle,
      completedTasksCount: workspace.completedTaskIds.length,
      totalTasksCount: workspace.roadmap.dailyTasks.length,
      projectTitles: projects.map((p) => p.title),
      roadmapSummary: workspace.roadmap.summary,
      history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      message: text,
    });

    const aiMsg: AgentMessage = {
      id: `msg-a-${Date.now()}`,
      role: 'assistant',
      content: res.reply,
      suggestedActions: res.suggestedActions,
      createdAt: new Date().toISOString(),
    };

    const withAi = [...withUser, aiMsg];
    setMessages(withAi);
    saveLocalMessages(withAi);
    if (isCloudVerified && firebaseUser) {
      await saveCloudMessage(firebaseUser.uid, aiMsg);
    }
  };

  const handleConfirmAddTask = async (proposal: AgentActionProposal) => {
    if (!workspace || addedActionIds.includes(proposal.id)) return;
    const newTask: RoadmapTask = {
      id: proposal.id,
      title: proposal.title,
      description: proposal.description,
      estimatedTime: proposal.estimatedTime,
      difficulty: proposal.difficulty,
      phase: proposal.phase,
      weekLabel: 'Agent Recommended',
      skillTag: proposal.skillTag,
    };
    const updatedRoadmap = {
      ...workspace.roadmap,
      dailyTasks: [newTask, ...workspace.roadmap.dailyTasks],
    };
    setAddedActionIds((prev) => [...prev, proposal.id]);
    await persistWorkspacePatch(
      { ...workspace, roadmap: updatedRoadmap },
      { roadmap: updatedRoadmap },
    );
  };

  const handleDeleteAllData = async () => {
    if (isCloudVerified && firebaseUser) {
      await deleteAllCloudUserData(firebaseUser.uid);
    }
    clearAllLocalData();
    setProfile(null);
    setWorkspace(null);
    setProjects([]);
    setMessages([]);
    setIntroDone(false);
    setEditingProfile(false);
    navigateToModule('dashboard', { replace: true });
  };

  // Update profile when editing later (saves profile & refreshes plan)
  const handleEditProfileComplete = async (updatedProfile: StudentProfile) => {
    if (isCloudVerified && firebaseUser) {
      await updateCloudProfile(firebaseUser.uid, updatedProfile);
    }
    await handleCompleteOnboarding(updatedProfile, { isProfileUpdate: true });
  };

  const handleUpdatePreferences = async (
    patch: Partial<
      Pick<StudentProfile, 'dailyLearningTime' | 'learningPace' | 'difficultyLevel' | 'preferredLanguage'>
    >,
  ) => {
    if (!profile) return;
    const updatedProfile: StudentProfile = { ...profile, ...patch };
    if (isCloudVerified && firebaseUser) {
      await updateCloudProfile(firebaseUser.uid, updatedProfile);
    }
    setProfile(updatedProfile);
    saveLocalProfile(updatedProfile);
    showSuccess('Changes saved successfully.');
  };

  const isShowingIntro = !introDone && !profile;

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen w-full">
          <FuturisticBackground theme={theme} forceDark={isShowingIntro} />
          <div className="relative z-10 min-h-screen">
            <AnimatePresence mode="wait">
              {isShowingIntro ? (
                <WelcomeScreen
                  key="welcome-intro"
                  onGetStarted={() => {
                    markIntroSeen();
                    setIntroDone(true);
                  }}
                  onSkipIntro={() => {
                    markIntroSeen();
                    setIntroDone(true);
                  }}
                  onGoogleSignIn={handleGoogleSignIn}
                  isSignedIn={isCloudVerified}
                  signingIn={signingIn}
                />
              ) : !profile || !workspace || editingProfile ? (
                <Suspense
                  key="onboarding-suspense"
                  fallback={
                    <div className="min-h-screen flex items-center justify-center p-6">
                      <LoadingOrb size="md" message="Loading Onboarding..." />
                    </div>
                  }
                >
                  <OnboardingWizard
                    key="onboarding-wizard"
                    initialProfile={profile}
                    userEmail={firebaseUser?.email}
                    userName={firebaseUser?.displayName}
                    isEditing={editingProfile}
                    onCancelEdit={() => setEditingProfile(false)}
                    onComplete={editingProfile ? handleEditProfileComplete : handleCompleteOnboarding}
                  />
                </Suspense>
              ) : (
                <motion.div
                  key="workspace-shell"
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: TIMING.pageEnter, ease: TRANSITION_EASE }}
                >
                  <WorkspaceLayout
                    activeModule={activeModule}
                    onNavigate={navigateToModule}
                    profile={profile}
                    workspace={workspace}
                    projects={projects}
                    opportunities={opportunities}
                    theme={theme}
                    onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                    userEmail={firebaseUser?.email || null}
                    isSignedIn={isCloudVerified}
                    signingIn={signingIn}
                    onSignIn={handleGoogleSignIn}
                    onSignOut={handleSignOut}
                  >
                    <Suspense fallback={<DashboardSkeleton />}>
                      {activeModule === 'dashboard' && (
                        <DashboardView
                          profile={profile}
                          workspace={workspace}
                          projects={projects}
                          opportunities={opportunities}
                          opportunitiesLoading={opportunitiesLoading}
                          onToggleTask={handleToggleTask}
                          onNavigate={navigateToModule}
                          onAskAgentPrompt={(q) => {
                            setPendingAgentPrompt(q);
                            navigateToModule('agent');
                          }}
                        />
                      )}

                      {activeModule === 'discovery' && (
                        <DiscoveryView
                          profile={profile}
                          recommendations={workspace.careerRecommendations}
                          selectedCareerTitle={workspace.selectedCareerTitle}
                          onSelectCareer={handleSelectCareer}
                          onRefreshRecommendations={handleRefreshDiscovery}
                        />
                      )}

                      {activeModule === 'roadmap' && (
                        <RoadmapView
                          profile={profile}
                          roadmap={workspace.roadmap}
                          completedTaskIds={workspace.completedTaskIds}
                          completedMilestones={workspace.learningProgress.completedMilestones || []}
                          onToggleTask={handleToggleTask}
                          onToggleMilestone={handleToggleMilestone}
                          onRegenerateRoadmap={handleSelectCareer}
                        />
                      )}

                      {activeModule === 'learn' && (
                        <LearnView
                          profile={profile}
                          learningProgress={workspace.learningProgress}
                          onUpdateLearningProgress={handleUpdateLearningProgress}
                        />
                      )}

                      {activeModule === 'projects' && (
                        <ProjectsView
                          profile={profile}
                          selectedCareer={workspace.selectedCareerTitle}
                          projects={projects}
                          onSaveProject={handleSaveProject}
                          onDeleteProject={handleDeleteProject}
                        />
                      )}

                      {activeModule === 'opportunities' && (
                        <OpportunitiesView
                          profile={profile}
                          opportunities={opportunities}
                          loading={opportunitiesLoading}
                        />
                      )}

                      {activeModule === 'identity' && (
                        <IdentityView
                          profile={profile}
                          selectedCareer={workspace.selectedCareerTitle}
                          projects={projects}
                          completedTasksCount={workspace.completedTaskIds.length}
                          resumeDraft={workspace.resumeDraft}
                          onSaveResumeDraft={handleSaveResumeDraft}
                        />
                      )}

                      {activeModule === 'agent' && (
                        <AgentView
                          profile={profile}
                          selectedCareerTitle={workspace.selectedCareerTitle}
                          messages={messages}
                          pendingPrompt={pendingAgentPrompt}
                          onClearPendingPrompt={() => setPendingAgentPrompt(null)}
                          onSendMessage={handleSendAgentMessage}
                          onConfirmAddTask={async (proposal) => {
                            await handleConfirmAddTask(proposal);
                            showSuccess('Your personalized roadmap is ready.');
                          }}
                          addedActionIds={addedActionIds}
                        />
                      )}

                      {activeModule === 'settings' && (
                        <SettingsView
                          profile={profile}
                          workspace={workspace}
                          projects={projects}
                          messages={messages}
                          theme={theme}
                          onToggleTheme={() => {
                            setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
                            showSuccess('Changes saved successfully.');
                          }}
                          isSignedIn={isCloudVerified}
                          userEmail={firebaseUser?.email || null}
                          signingIn={signingIn}
                          onEditProfile={() => setEditingProfile(true)}
                          onUpdatePreferences={handleUpdatePreferences}
                          onSignIn={handleGoogleSignIn}
                          onSignOut={handleSignOut}
                          onDeleteAllData={handleDeleteAllData}
                        />
                      )}
                    </Suspense>
                  </WorkspaceLayout>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <VisitedAnimationProvider>
      <SuccessProvider>
        <AppContent />
      </SuccessProvider>
    </VisitedAnimationProvider>
  );
}
