import { useState, useEffect, useCallback, useRef } from 'react';
import { ThemeMode, UserLayoutPreferences, AppTab, UserCommandAlias } from '../types';
import { auth } from '../services/googleAuth';
import { DEFAULT_COMMAND_ALIASES } from '../services/instructionParser';
import { 
  saveUserPreferences, 
  subscribeUserProfile, 
  getUserProfile,
  testFirestoreConnection,
  FirestoreErrorInfo 
} from '../services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

const STORAGE_THEME_KEY = 'offline_ai_theme_preference';
const STORAGE_LAYOUT_KEY = 'offline_ai_layout_preferences';
const STORAGE_ALIASES_KEY = 'offline_ai_command_aliases';

export const DEFAULT_LAYOUT: UserLayoutPreferences = {
  density: 'comfortable',
  terminalLayout: 'split',
  defaultTab: 'console',
  terminalFontSize: 'medium',
  showEnvironmentBanner: true,
  voiceFeedback: true,
};

export type CloudSyncStatus = 'synced' | 'syncing' | 'offline' | 'error' | 'local_only';

export function useUserPreferences() {
  // 1. Initial State from LocalStorage
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    } catch (e) {}
    return 'dark';
  });

  const [layout, setLayoutState] = useState<UserLayoutPreferences>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LAYOUT_KEY);
      if (saved) {
        return { ...DEFAULT_LAYOUT, ...JSON.parse(saved) };
      }
    } catch (e) {}
    return DEFAULT_LAYOUT;
  });

  const [commandAliases, setCommandAliases] = useState<UserCommandAlias[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ALIASES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return DEFAULT_COMMAND_ALIASES;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => auth.currentUser);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local_only');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncErrorMessage, setSyncErrorMessage] = useState<string | null>(null);
  
  // Flag to avoid loop when receiving remote updates
  const isApplyingRemoteUpdate = useRef(false);

  // 2. Computed effective theme
  const getSystemTheme = (): 'dark' | 'light' => {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  };

  const effectiveTheme: 'dark' | 'light' = theme === 'system' ? getSystemTheme() : theme;

  // 3. Apply DOM classes & HTML styling
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
    }

    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch (e) {}
  }, [theme, effectiveTheme]);

  // Apply layout local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAYOUT_KEY, JSON.stringify(layout));
    } catch (e) {}
  }, [layout]);

  // Apply aliases local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ALIASES_KEY, JSON.stringify(commandAliases));
    } catch (e) {}
  }, [commandAliases]);

  // System theme change listener
  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const root = document.documentElement;
      if (mediaQuery.matches) {
        root.classList.add('dark');
        root.classList.remove('light');
        root.style.colorScheme = 'dark';
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
        root.style.colorScheme = 'light';
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // 4. Listen to Firebase Auth state & Firestore subscription
  useEffect(() => {
    let unsubscribeFirestore: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
        unsubscribeFirestore = null;
      }

      if (user) {
        setSyncStatus('syncing');
        try {
          // Verify connection and load existing profile
          const profile = await getUserProfile(user.uid);
          if (profile) {
            isApplyingRemoteUpdate.current = true;
            if (profile.theme && (profile.theme === 'dark' || profile.theme === 'light' || profile.theme === 'system')) {
              setThemeState(profile.theme);
            }
            if (profile.layout) {
              setLayoutState(prev => ({ ...DEFAULT_LAYOUT, ...prev, ...profile.layout }));
            }
            if (profile.commandAliases && Array.isArray(profile.commandAliases)) {
              setCommandAliases(profile.commandAliases);
            }
            isApplyingRemoteUpdate.current = false;
            setLastSyncedAt(new Date(profile.updatedAt || Date.now()));
            setSyncStatus('synced');
          } else {
            // First time cloud initialization for this user
            await saveUserPreferences(user.uid, theme, layout, user.email || undefined, user.displayName || undefined, commandAliases);
            setLastSyncedAt(new Date());
            setSyncStatus('synced');
          }

          // Subscribe to real-time changes
          unsubscribeFirestore = subscribeUserProfile(
            user.uid,
            (remoteProfile) => {
              if (!remoteProfile) return;
              isApplyingRemoteUpdate.current = true;
              if (remoteProfile.theme && remoteProfile.theme !== theme) {
                setThemeState(remoteProfile.theme);
              }
              if (remoteProfile.layout) {
                setLayoutState(prev => ({ ...DEFAULT_LAYOUT, ...prev, ...remoteProfile.layout }));
              }
              if (remoteProfile.commandAliases && Array.isArray(remoteProfile.commandAliases)) {
                setCommandAliases(remoteProfile.commandAliases);
              }
              isApplyingRemoteUpdate.current = false;
              setLastSyncedAt(new Date(remoteProfile.updatedAt || Date.now()));
              setSyncStatus('synced');
            },
            (err: FirestoreErrorInfo) => {
              console.warn('[Preferences Firestore Sync Warning]:', err.message);
              setSyncStatus('error');
              setSyncErrorMessage(err.message);
            }
          );
        } catch (err: any) {
          console.warn('[Preferences Sync Error]:', err);
          setSyncStatus('error');
          setSyncErrorMessage(err?.message || 'Failed to sync with Firestore');
        }
      } else {
        setSyncStatus('local_only');
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, []);

  // 5. Save changes to Cloud Firestore
  const syncToCloud = useCallback(async (
    newTheme: ThemeMode, 
    newLayout: UserLayoutPreferences, 
    newAliases: UserCommandAlias[] = commandAliases
  ) => {
    if (!currentUser || isApplyingRemoteUpdate.current) return;

    setSyncStatus('syncing');
    setSyncErrorMessage(null);
    try {
      await saveUserPreferences(
        currentUser.uid,
        newTheme,
        newLayout,
        currentUser.email || undefined,
        currentUser.displayName || undefined,
        newAliases
      );
      setLastSyncedAt(new Date());
      setSyncStatus('synced');
    } catch (err: any) {
      console.error('[Failed saving preferences to Firestore]:', err);
      setSyncStatus('error');
      setSyncErrorMessage(err?.message || 'Failed to save to Firestore');
    }
  }, [currentUser, commandAliases]);

  // Set Theme
  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
    syncToCloud(newTheme, layout, commandAliases);
  }, [layout, commandAliases, syncToCloud]);

  // Toggle Theme (Dark <-> Light)
  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = effectiveTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  }, [effectiveTheme, setTheme]);

  // Update Layout
  const updateLayout = useCallback((partial: Partial<UserLayoutPreferences>) => {
    setLayoutState(prev => {
      const nextLayout = { ...prev, ...partial };
      syncToCloud(theme, nextLayout, commandAliases);
      return nextLayout;
    });
  }, [theme, commandAliases, syncToCloud]);

  // Add a new command alias
  const addCommandAlias = useCallback((newAlias: Omit<UserCommandAlias, 'id'>) => {
    setCommandAliases(prev => {
      const id = `alias_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const cleanAlias = newAlias.alias.trim().toLowerCase().replace(/["']/g, '');
      // If alias already exists, update it, otherwise add it
      const existingIdx = prev.findIndex(a => a.alias.toLowerCase() === cleanAlias);
      let updated: UserCommandAlias[];
      if (existingIdx >= 0) {
        updated = [...prev];
        updated[existingIdx] = { ...prev[existingIdx], ...newAlias, id: prev[existingIdx].id, alias: cleanAlias };
      } else {
        updated = [...prev, { ...newAlias, id, alias: cleanAlias }];
      }
      syncToCloud(theme, layout, updated);
      return updated;
    });
  }, [theme, layout, syncToCloud]);

  // Update an existing command alias
  const updateCommandAlias = useCallback((id: string, partial: Partial<UserCommandAlias>) => {
    setCommandAliases(prev => {
      const updated = prev.map(a => {
        if (a.id === id) {
          return {
            ...a,
            ...partial,
            alias: partial.alias ? partial.alias.trim().toLowerCase().replace(/["']/g, '') : a.alias
          };
        }
        return a;
      });
      syncToCloud(theme, layout, updated);
      return updated;
    });
  }, [theme, layout, syncToCloud]);

  // Delete a command alias
  const deleteCommandAlias = useCallback((id: string) => {
    setCommandAliases(prev => {
      const updated = prev.filter(a => a.id !== id);
      syncToCloud(theme, layout, updated);
      return updated;
    });
  }, [theme, layout, syncToCloud]);

  // Reset command aliases to defaults
  const resetCommandAliases = useCallback(() => {
    setCommandAliases(DEFAULT_COMMAND_ALIASES);
    syncToCloud(theme, layout, DEFAULT_COMMAND_ALIASES);
  }, [theme, layout, syncToCloud]);

  // Reset to default layout & dark mode
  const resetDefaults = useCallback(() => {
    setThemeState('dark');
    setLayoutState(DEFAULT_LAYOUT);
    setCommandAliases(DEFAULT_COMMAND_ALIASES);
    syncToCloud('dark', DEFAULT_LAYOUT, DEFAULT_COMMAND_ALIASES);
  }, [syncToCloud]);

  return {
    theme,
    effectiveTheme,
    setTheme,
    toggleTheme,
    layout,
    updateLayout,
    commandAliases,
    addCommandAlias,
    updateCommandAlias,
    deleteCommandAlias,
    resetCommandAliases,
    resetDefaults,
    syncStatus,
    lastSyncedAt,
    syncErrorMessage,
    currentUser,
    isAuthenticated: !!currentUser,
  };
}
