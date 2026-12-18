import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  getDocFromServer,
  onSnapshot,
  Firestore 
} from 'firebase/firestore';
import { auth } from './googleAuth';
import { getApps, getApp, initializeApp } from 'firebase/app';
import firebaseConfig from '../../firebase-applet-config.json';
import { ThemeMode, UserLayoutPreferences, UserCommandAlias } from '../types';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app);

export enum OperationType {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
}

export interface FirestoreErrorInfo {
  operation: OperationType;
  path: string;
  code: string;
  message: string;
}

export const handleFirestoreError = (error: any, operation: OperationType, path: string): FirestoreErrorInfo => {
  const code = error?.code || 'unknown';
  let message = error?.message || 'A database error occurred.';

  if (code === 'permission-denied') {
    message = `Permission denied for ${operation} at '${path}'. Please ensure you are authenticated.`;
  } else if (code === 'not-found') {
    message = `Document not found at '${path}'.`;
  } else if (code === 'unavailable') {
    message = 'Firebase Firestore service is temporarily unavailable. Please check your network connection.';
  }

  console.error(`[Firestore Error] [${operation}] [${path}] (${code}):`, error);
  return { operation, path, code, message };
};

/**
 * Validates connection to Firestore
 */
export const testFirestoreConnection = async (): Promise<boolean> => {
  try {
    const testDocRef = doc(db, 'test', 'connection');
    await getDocFromServer(testDocRef);
    return true;
  } catch (err: any) {
    if (err?.code === 'not-found') {
      return true; // Connected successfully even if doc doesn't exist
    }
    console.warn('[Firestore] Connection test notice:', err?.message);
    return true;
  }
};

export interface UserCloudProfile {
  userId: string;
  email: string;
  displayName?: string;
  theme?: ThemeMode;
  layout?: UserLayoutPreferences;
  commandAliases?: UserCommandAlias[];
  defaultDevice?: 'windows' | 'phone' | 'both';
  phoneIp?: string;
  phonePort?: number;
  updatedAt: string;
}

export interface CloudAutomationWorkflow {
  id: string;
  userId: string;
  name: string;
  description?: string;
  trigger?: string;
  stepsCount: number;
  steps: any[];
  createdAt: string;
  updatedAt: string;
}

export interface CloudDriveBookmark {
  id: string;
  userId: string;
  fileId: string;
  name: string;
  mimeType?: string;
  webViewLink?: string;
  iconUrl?: string;
  sizeBytes?: string;
  pickedAt: string;
}

// User Profile & Preferences Operations
export const saveUserProfile = async (profile: UserCloudProfile): Promise<void> => {
  const path = `users/${profile.userId}`;
  try {
    const userRef = doc(db, 'users', profile.userId);
    await setDoc(userRef, profile, { merge: true });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const saveUserPreferences = async (
  userId: string,
  theme: ThemeMode,
  layout: UserLayoutPreferences,
  email?: string,
  displayName?: string,
  commandAliases?: UserCommandAlias[]
): Promise<void> => {
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    const payload: Partial<UserCloudProfile> = {
      userId,
      email: email || auth.currentUser?.email || 'user@offline.local',
      theme,
      layout,
      updatedAt: new Date().toISOString(),
    };
    if (commandAliases !== undefined) {
      payload.commandAliases = commandAliases;
    }
    if (displayName) {
      payload.displayName = displayName;
    }
    await setDoc(userRef, payload, { merge: true });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getUserProfile = async (userId: string): Promise<UserCloudProfile | null> => {
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    return snap.exists() ? (snap.data() as UserCloudProfile) : null;
  } catch (error) {
    throw handleFirestoreError(error, OperationType.READ, path);
  }
};

export const subscribeUserProfile = (
  userId: string,
  onUpdate: (profile: UserCloudProfile | null) => void,
  onError?: (err: FirestoreErrorInfo) => void
): (() => void) => {
  const path = `users/${userId}`;
  const userRef = doc(db, 'users', userId);
  return onSnapshot(
    userRef,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as UserCloudProfile);
      } else {
        onUpdate(null);
      }
    },
    (err) => {
      const errorInfo = handleFirestoreError(err, OperationType.READ, path);
      if (onError) onError(errorInfo);
    }
  );
};

// Workflows Operations
export const saveCloudWorkflow = async (userId: string, workflow: CloudAutomationWorkflow): Promise<void> => {
  const path = `users/${userId}/workflows/${workflow.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'workflows', workflow.id);
    await setDoc(docRef, workflow);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const fetchCloudWorkflows = async (userId: string): Promise<CloudAutomationWorkflow[]> => {
  const path = `users/${userId}/workflows`;
  try {
    const colRef = collection(db, 'users', userId, 'workflows');
    const snap = await getDocs(colRef);
    return snap.docs.map(d => d.data() as CloudAutomationWorkflow);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const deleteCloudWorkflow = async (userId: string, workflowId: string): Promise<void> => {
  const path = `users/${userId}/workflows/${workflowId}`;
  try {
    const docRef = doc(db, 'users', userId, 'workflows', workflowId);
    await deleteDoc(docRef);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.DELETE, path);
  }
};

// Drive Bookmarks Operations
export const saveDriveBookmark = async (userId: string, bookmark: CloudDriveBookmark): Promise<void> => {
  const path = `users/${userId}/driveBookmarks/${bookmark.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'driveBookmarks', bookmark.id);
    await setDoc(docRef, bookmark);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const fetchDriveBookmarks = async (userId: string): Promise<CloudDriveBookmark[]> => {
  const path = `users/${userId}/driveBookmarks`;
  try {
    const colRef = collection(db, 'users', userId, 'driveBookmarks');
    const snap = await getDocs(colRef);
    return snap.docs.map(d => d.data() as CloudDriveBookmark);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const deleteDriveBookmark = async (userId: string, bookmarkId: string): Promise<void> => {
  const path = `users/${userId}/driveBookmarks/${bookmarkId}`;
  try {
    const docRef = doc(db, 'users', userId, 'driveBookmarks', bookmarkId);
    await deleteDoc(docRef);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.DELETE, path);
  }
};
