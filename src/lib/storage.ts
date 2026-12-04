import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AgentMessage,
  CareerWorkspace,
  PortfolioProject,
  StudentProfile,
} from '../types/career';

const LOCAL_PREFIX = 'careernova_local_v1_';
const KEYS = {
  introSeen: `${LOCAL_PREFIX}intro_seen`,
  onboardingDraft: `${LOCAL_PREFIX}onboarding_draft`,
  profile: `${LOCAL_PREFIX}profile`,
  workspace: `${LOCAL_PREFIX}workspace`,
  projects: `${LOCAL_PREFIX}projects`,
  messages: `${LOCAL_PREFIX}messages`,
  theme: `${LOCAL_PREFIX}theme`,
};

export function getSavedTheme(): 'dark' | 'light' {
  const saved = localStorage.getItem(KEYS.theme);
  return saved === 'light' ? 'light' : 'dark';
}

export function saveThemePreference(theme: 'dark' | 'light') {
  localStorage.setItem(KEYS.theme, theme);
}

export function hasSeenIntro(): boolean {
  return localStorage.getItem(KEYS.introSeen) === 'true';
}

export function markIntroSeen() {
  localStorage.setItem(KEYS.introSeen, 'true');
}

export function saveOnboardingDraft(draft: Partial<StudentProfile> & { step?: number }) {
  localStorage.setItem(KEYS.onboardingDraft, JSON.stringify(draft));
}

export function loadOnboardingDraft(): (Partial<StudentProfile> & { step?: number }) | null {
  try {
    const raw = localStorage.getItem(KEYS.onboardingDraft);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearOnboardingDraft() {
  localStorage.removeItem(KEYS.onboardingDraft);
}

export function loadLocalData(): {
  profile: StudentProfile | null;
  workspace: CareerWorkspace | null;
  projects: PortfolioProject[];
  messages: AgentMessage[];
} {
  try {
    const profileRaw = localStorage.getItem(KEYS.profile);
    const workspaceRaw = localStorage.getItem(KEYS.workspace);
    const projectsRaw = localStorage.getItem(KEYS.projects);
    const messagesRaw = localStorage.getItem(KEYS.messages);
    return {
      profile: profileRaw ? (JSON.parse(profileRaw) as StudentProfile) : null,
      workspace: workspaceRaw ? (JSON.parse(workspaceRaw) as CareerWorkspace) : null,
      projects: projectsRaw ? (JSON.parse(projectsRaw) as PortfolioProject[]) : [],
      messages: messagesRaw ? (JSON.parse(messagesRaw) as AgentMessage[]) : [],
    };
  } catch {
    return { profile: null, workspace: null, projects: [], messages: [] };
  }
}

export function saveLocalProfile(profile: StudentProfile) {
  localStorage.setItem(KEYS.profile, JSON.stringify(profile));
}

export function saveLocalWorkspace(workspace: CareerWorkspace) {
  localStorage.setItem(KEYS.workspace, JSON.stringify(workspace));
}

export function saveLocalProjects(projects: PortfolioProject[]) {
  localStorage.setItem(KEYS.projects, JSON.stringify(projects));
}

export function saveLocalMessages(messages: AgentMessage[]) {
  localStorage.setItem(KEYS.messages, JSON.stringify(messages));
}

export function clearAllLocalData() {
  Object.values(KEYS).forEach((k) => {
    if (k !== KEYS.theme) {
      localStorage.removeItem(k);
    }
  });
}

// --- Firestore Cloud Operations (strictly verified owner paths) ---

export async function saveCloudInitialBundle(
  uid: string,
  profile: StudentProfile,
  workspace: CareerWorkspace,
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const profileRef = doc(db, 'users', uid, 'private', 'profile');
  const workspaceRef = doc(db, 'users', uid, 'workspace', 'state');

  try {
    const existingUser = await getDoc(userRef);
    const batch = writeBatch(db);
    if (!existingUser.exists()) {
      batch.set(userRef, {
        ownerId: uid,
        consentAccepted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        consentAccepted: true,
        updatedAt: serverTimestamp(),
      });
    }

    const existingProfile = await getDoc(profileRef);
    if (!existingProfile.exists()) {
      batch.set(profileRef, {
        ...profile,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(profileRef, {
        ...profile,
        updatedAt: serverTimestamp(),
      });
    }

    const existingWorkspace = await getDoc(workspaceRef);
    if (!existingWorkspace.exists()) {
      batch.set(workspaceRef, {
        ...workspace,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(workspaceRef, {
        ...workspace,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateCloudProfile(uid: string, profile: StudentProfile): Promise<void> {
  const path = `users/${uid}/private/profile`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
      ...profile,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateCloudWorkspace(
  uid: string,
  partial: Partial<CareerWorkspace>,
): Promise<void> {
  const path = `users/${uid}/workspace/state`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workspace', 'state'), {
      ...partial,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveCloudProject(uid: string, project: PortfolioProject): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  try {
    const ref = doc(db, 'users', uid, 'projects', project.id);
    const snap = await getDoc(ref);
    const payload = {
      title: project.title,
      problemStatement: project.problemStatement,
      aim: project.aim,
      technologies: project.technologies,
      features: project.features,
      developmentSteps: project.developmentSteps,
      expectedOutcome: project.expectedOutcome,
      difficulty: project.difficulty,
      status: project.status,
      githubUrl: project.githubUrl || '',
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudProject(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCloudMessage(uid: string, message: AgentMessage): Promise<void> {
  const path = `users/${uid}/messages/${message.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'messages', message.id), {
      ownerId: uid,
      role: message.role,
      content: message.content,
      suggestedActions: message.suggestedActions || [],
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAllCloudUserData(uid: string): Promise<void> {
  try {
    const projectsSnap = await getDocs(collection(db, 'users', uid, 'projects'));
    for (const d of projectsSnap.docs) {
      await deleteDoc(d.ref);
    }
    const messagesSnap = await getDocs(collection(db, 'users', uid, 'messages'));
    for (const d of messagesSnap.docs) {
      await deleteDoc(d.ref);
    }
    await deleteDoc(doc(db, 'users', uid, 'private', 'profile')).catch(() => {});
    await deleteDoc(doc(db, 'users', uid, 'workspace', 'state')).catch(() => {});
    await deleteDoc(doc(db, 'users', uid)).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

export function subscribeToCloudUser(
  uid: string,
  callbacks: {
    onProfile: (profile: StudentProfile | null) => void;
    onWorkspace: (workspace: CareerWorkspace | null) => void;
    onProjects: (projects: PortfolioProject[]) => void;
    onMessages: (messages: AgentMessage[]) => void;
  },
): Unsubscribe {
  const unsubProfile = onSnapshot(
    doc(db, 'users', uid, 'private', 'profile'),
    (snap) => {
      callbacks.onProfile(snap.exists() ? (snap.data() as StudentProfile) : null);
    },
    (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/private/profile`),
  );

  const unsubWorkspace = onSnapshot(
    doc(db, 'users', uid, 'workspace', 'state'),
    (snap) => {
      callbacks.onWorkspace(snap.exists() ? (snap.data() as CareerWorkspace) : null);
    },
    (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/workspace/state`),
  );

  const unsubProjects = onSnapshot(
    query(collection(db, 'users', uid, 'projects'), orderBy('createdAt', 'desc')),
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<PortfolioProject, 'id'>),
        id: d.id,
      }));
      callbacks.onProjects(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/projects`),
  );

  const unsubMessages = onSnapshot(
    query(collection(db, 'users', uid, 'messages'), orderBy('createdAt', 'asc')),
    (snap) => {
      const msgs = snap.docs.map((d) => {
        const data = d.data() as {
          role: 'user' | 'assistant';
          content: string;
          suggestedActions?: AgentMessage['suggestedActions'];
          createdAt?: { toDate?: () => Date };
        };
        return {
          id: d.id,
          role: data.role,
          content: data.content,
          suggestedActions: data.suggestedActions || [],
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        };
      });
      callbacks.onMessages(msgs);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/messages`),
  );

  return () => {
    unsubProfile();
    unsubWorkspace();
    unsubProjects();
    unsubMessages();
  };
}
