export type NavModule =
  | 'dashboard'
  | 'discovery'
  | 'roadmap'
  | 'learn'
  | 'projects'
  | 'opportunities'
  | 'identity'
  | 'agent'
  | 'settings';

export const MODULE_TITLES: Record<NavModule, string> = {
  dashboard: 'Dashboard',
  discovery: 'Career Discovery',
  roadmap: 'Career Roadmap',
  learn: 'Learn & Upskill',
  projects: 'Build Projects',
  opportunities: 'Opportunity Radar',
  identity: 'Professional Identity',
  agent: 'AI Career Agent',
  settings: 'Settings & Privacy',
};

export function moduleFromPathname(pathname: string): NavModule {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (clean in MODULE_TITLES) {
    return clean as NavModule;
  }
  return 'dashboard';
}
