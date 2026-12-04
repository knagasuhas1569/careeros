import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderGit2,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Moon,
  Radar,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatedButton, ModalTransition, PageTransition, TIMING, TRANSITION_EASE } from './PageTransitions';
import type { NavModule } from '../lib/routes';
import type {
  CareerWorkspace,
  OpportunityItem,
  PortfolioProject,
  StudentProfile,
} from '../types/career';

export type { NavModule };

interface WorkspaceLayoutProps {
  activeModule: NavModule;
  onNavigate: (module: NavModule) => void;
  profile: StudentProfile;
  workspace: CareerWorkspace;
  projects: PortfolioProject[];
  opportunities: OpportunityItem[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  userEmail: string | null;
  isSignedIn: boolean;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavModule; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discovery', label: 'Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'Career Roadmap', icon: Map },
  { id: 'learn', label: 'Learn & Upskill', icon: BookOpen },
  { id: 'projects', label: 'Build Projects', icon: FolderGit2 },
  { id: 'opportunities', label: 'Opportunity Radar', icon: Radar },
  { id: 'identity', label: 'Professional Identity', icon: Briefcase },
  { id: 'agent', label: 'AI Career Agent', icon: MessageSquare },
  { id: 'settings', label: 'Settings & Privacy', icon: Settings },
];

export function WorkspaceLayout({
  activeModule,
  onNavigate,
  profile,
  workspace,
  projects,
  opportunities,
  theme,
  onToggleTheme,
  userEmail,
  isSignedIn,
  signingIn,
  onSignIn,
  onSignOut,
  children,
}: WorkspaceLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');

  const mainRef = useRef<HTMLElement | null>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const isFirstRenderRef = useRef(true);

  const activeTitle = NAV_ITEMS.find((n) => n.id === activeModule)?.label || 'Dashboard';

  // Close drawer, notifications, or search dropdown on Escape or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mobileOpen) {
        setMobileOpen(false);
        window.setTimeout(() => mobileMenuBtnRef.current?.focus(), 20);
      } else if (notifOpen) {
        setNotifOpen(false);
      } else if (searchQuery) {
        setSearchQuery('');
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifOpen && notifContainerRef.current && !notifContainerRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (searchQuery && searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileOpen, notifOpen, searchQuery]);

  // Scroll to top, move keyboard focus cleanly, and announce route changes for screen readers
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    setRouteAnnouncement(`Navigated to ${activeTitle}`);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });

    const focusTimer = window.setTimeout(() => {
      mainRef.current?.focus({ preventScroll: true });
    }, 60);

    return () => window.clearTimeout(focusTimer);
  }, [activeModule, activeTitle, prefersReducedMotion]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; category: string; module: NavModule }[] = [];

    workspace.careerRecommendations.forEach((c) => {
      if (c.title.toLowerCase().includes(q)) {
        results.push({ label: c.title, category: 'Career Discovery', module: 'discovery' });
      }
    });
    workspace.roadmap.dailyTasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q) || t.skillTag.toLowerCase().includes(q)) {
        results.push({ label: t.title, category: 'Roadmap Task', module: 'roadmap' });
      }
    });
    projects.forEach((p) => {
      if (p.title.toLowerCase().includes(q)) {
        results.push({ label: p.title, category: 'Portfolio Project', module: 'projects' });
      }
    });
    opportunities.forEach((o) => {
      if (o.title.toLowerCase().includes(q) || o.category.toLowerCase().includes(q)) {
        results.push({ label: o.title, category: 'Opportunity', module: 'opportunities' });
      }
    });

    return results.slice(0, 7);
  }, [searchQuery, workspace, projects, opportunities]);

  const notifications = useMemo(() => {
    const list: { id: string; title: string; detail: string; module: NavModule }[] = [];
    const pendingTasks = workspace.roadmap.dailyTasks.filter(
      (t) => !workspace.completedTaskIds.includes(t.id),
    );
    if (pendingTasks.length > 0) {
      list.push({
        id: 'notif-tasks',
        title: `${pendingTasks.length} roadmap tasks remaining`,
        detail: `Next up: ${pendingTasks[0].title}`,
        module: 'roadmap',
      });
    }
    if (projects.length === 0) {
      list.push({
        id: 'notif-proj',
        title: 'Start your first portfolio project',
        detail: 'Generate tailored project blueprints and track GitHub links.',
        module: 'projects',
      });
    }
    if (!isSignedIn) {
      list.push({
        id: 'notif-sync',
        title: 'Cloud sync is optional',
        detail: 'Sign in with Google to sync your Career OS across devices.',
        module: 'settings',
      });
    }
    return list;
  }, [workspace, projects, isSignedIn]);

  const firstName = profile.fullName.split(' ')[0] || 'Student';

  return (
    <div className="min-h-screen flex bg-transparent text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:flex flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#080D1B]/80 backdrop-blur-md transition-[width] duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            {!collapsed && (
              <span className="font-display font-bold text-base tracking-tight whitespace-nowrap truncate">
                CareerNova AI
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                transition={{ duration: 0.16, ease: TRANSITION_EASE }}
                className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-active"
                    transition={{ duration: 0.24, ease: TRANSITION_EASE }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-blue-600/10 dark:bg-blue-500/15 border border-blue-500/25 dark:border-cyan-400/25 shadow-[0_0_16px_rgba(59,130,246,0.14)]"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    active ? 'text-cyan-500 dark:text-cyan-400' : ''
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </motion.button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 text-xs space-y-1">
            <p className="font-semibold truncate">{profile.fullName}</p>
            <p className="text-slate-500 dark:text-slate-400 truncate">
              {profile.educationLevel} · {workspace.selectedCareerTitle || profile.dreamCareer}
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: TIMING.modal, ease: 'easeOut' }}
            className="fixed inset-0 z-50 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '-100%' }}
              transition={{ duration: 0.26, ease: TRANSITION_EASE }}
              className="relative z-10 w-72 max-w-[85vw] bg-white/95 dark:bg-[#090E1C]/95 backdrop-blur-md border-r border-slate-200 dark:border-slate-800 flex flex-col h-full will-change-transform"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                <span className="font-display font-bold text-base">CareerNova AI</span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    window.setTimeout(() => mobileMenuBtnRef.current?.focus(), 20);
                  }}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Mobile workspace modules">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileOpen(false);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 border border-blue-500/20'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#090E1C]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-600 dark:text-slate-400 whitespace-nowrap">
                CareerNova AI
              </span>
              <span className="hidden sm:inline text-slate-400" aria-hidden="true">/</span>
              <span className="font-semibold truncate">{activeTitle}</span>
            </div>
          </div>

          {/* Search & Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div ref={searchContainerRef} className="relative hidden md:block w-64">
              <Search
                className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, skills, projects..."
                aria-label="Search workspace"
                aria-expanded={searchResults.length > 0}
                aria-controls="workspace-search-results"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:border-blue-500"
              />
              <AnimatePresence>
                {searchResults.length > 0 && (
                  <motion.div
                    id="workspace-search-results"
                    role="listbox"
                    aria-label="Workspace search results"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: TRANSITION_EASE }}
                    className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl py-1.5 z-40"
                  >
                    {searchResults.map((res, i) => (
                      <button
                        key={`${res.label}-${i}`}
                        type="button"
                        role="option"
                        onClick={() => {
                          onNavigate(res.module);
                          setSearchQuery('');
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <p className="text-xs font-medium truncate">{res.label}</p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">{res.category}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Notifications */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label={`Notifications (${notifications.length})`}
                aria-expanded={notifOpen}
                aria-controls="workspace-notifications-popover"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {notifications.length > 0 && (
                  <span className="sr-only">{notifications.length} unread notifications</span>
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    id="workspace-notifications-popover"
                    role="region"
                    aria-label="Workspace reminders"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: TRANSITION_EASE }}
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-3 space-y-2 z-40"
                  >
                    <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-semibold">Workspace Reminders</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-600 dark:text-slate-400 p-2">You are all caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onNavigate(n.module);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{n.detail}</p>
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Theme Toggle */}
            <motion.button
              type="button"
              onClick={onToggleTheme}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06, rotate: 10 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ duration: 0.16, ease: TRANSITION_EASE }}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </motion.button>

            {/* Help */}
            <motion.button
              type="button"
              onClick={() => setHelpOpen(true)}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ duration: 0.16, ease: TRANSITION_EASE }}
              aria-label="Help and documentation"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </motion.button>

            {/* Auth Button */}
            {isSignedIn ? (
              <AnimatedButton
                variant="outline"
                size="xs"
                onClick={onSignOut}
                title={userEmail || firstName}
                leftIcon={<LogOut className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                <span className="hidden sm:inline">Sign Out</span>
              </AnimatedButton>
            ) : (
              <AnimatedButton
                variant="primary"
                size="xs"
                onClick={onSignIn}
                loading={signingIn}
                loadingText="Signing in..."
                leftIcon={<LogIn className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Sync with Google
              </AnimatedButton>
            )}
          </div>
        </header>

        {/* Screen reader live route announcement */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {routeAnnouncement}
        </div>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto focus:outline-none"
        >
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition pageKey={activeModule}>{children}</PageTransition>
          </AnimatePresence>
        </main>
      </div>

      {/* Help Modal */}
      <ModalTransition
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        labelledBy="help-modal-title"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="help-modal-title" className="font-display text-lg font-bold">
              CareerNova AI Guide
            </h2>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close help modal"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3 leading-relaxed">
            <p>
              <strong>Personalization:</strong> Every recommendation, coding challenge, project blueprint, and resume draft adapts to your saved profile and completed roadmap tasks.
            </p>
            <p>
              <strong>AI Career Agent:</strong> Ask specific questions anytime. When the agent proposes new roadmap tasks, your roadmap only updates after you click &quot;Add to Roadmap&quot;.
            </p>
            <p>
              <strong>Opportunities Integrity:</strong> Curated programs show verified official links and cycle notes; sample items are clearly labeled as demonstration templates.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <AnimatedButton variant="primary" size="sm" onClick={() => setHelpOpen(false)}>
              Got it
            </AnimatedButton>
          </div>
        </div>
      </ModalTransition>
    </div>
  );
}
