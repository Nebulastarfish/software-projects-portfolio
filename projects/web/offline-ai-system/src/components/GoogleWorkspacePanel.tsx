import React, { useState, useEffect, useCallback } from 'react';
import { 
  Calendar as CalendarIcon, 
  CheckSquare, 
  BookOpen, 
  Plus, 
  Trash2, 
  ExternalLink, 
  RefreshCw, 
  Clock, 
  MapPin, 
  AlertCircle, 
  Check, 
  Laptop, 
  Smartphone, 
  Sparkles,
  Pin,
  Tag,
  ArrowRight,
  LogOut,
  CalendarCheck2,
  HardDrive,
  FolderSearch,
  Upload,
  FileText,
  FileCode,
  Database,
  Cloud,
  FilePlus,
  Search,
  Filter,
  CheckCircle2
} from 'lucide-react';
import { User } from 'firebase/auth';
import { 
  googleSignIn, 
  googleSignOut, 
  initAuth 
} from '../services/googleAuth';
import { 
  fetchUpcomingCalendarEvents, 
  createCalendarEvent, 
  deleteCalendarEvent, 
  CalendarEvent,
  fetchTaskLists, 
  fetchTasksForList, 
  createGoogleTask, 
  updateGoogleTaskStatus, 
  deleteGoogleTask,
  TaskList, 
  GoogleTaskItem,
  INITIAL_KEEP_NOTES,
  KeepNoteItem
} from '../services/googleWorkspace';
import { 
  fetchDriveFiles, 
  searchDriveFiles, 
  uploadFileToDrive, 
  deleteDriveFile, 
  launchGooglePicker, 
  GoogleDriveFile, 
  PickedDriveDoc 
} from '../services/googleDrive';
import { 
  db, 
  saveDriveBookmark, 
  fetchDriveBookmarks, 
  deleteDriveBookmark, 
  testFirestoreConnection, 
  CloudDriveBookmark,
  saveUserProfile,
  getUserProfile
} from '../services/firebase';
import { ExecutionLog } from '../types';

interface GoogleWorkspacePanelProps {
  onLogAction?: (log: Partial<ExecutionLog>) => void;
  onOpenUrl?: (url: string) => void;
}

export const GoogleWorkspacePanel: React.FC<GoogleWorkspacePanelProps> = ({
  onLogAction,
  onOpenUrl
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'drive' | 'picker' | 'calendar' | 'tasks' | 'keep' | 'firebase'>('drive');

  // Firebase Firestore State
  const [firestoreConnected, setFirestoreConnected] = useState<boolean>(false);
  const [firestoreStatusMessage, setFirestoreStatusMessage] = useState<string>('Initializing Firestore...');

  // Google Drive State
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveSearchQuery, setDriveSearchQuery] = useState('');
  const [driveFilterType, setDriveFilterType] = useState<'all' | 'documents' | 'spreadsheets' | 'scripts' | 'media'>('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadFileContent, setUploadFileContent] = useState('');
  const [uploadFileType, setUploadFileType] = useState('powershell');

  // Google Picker State & Picked Bookmarks (synced with Firestore)
  const [pickedBookmarks, setPickedBookmarks] = useState<CloudDriveBookmark[]>([]);
  const [isLoadingPicker, setIsLoadingPicker] = useState(false);

  // Calendar State
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [newEventSummary, setNewEventSummary] = useState('');
  const [newEventLocation, setNewEventLocation] = useState('');
  const [newEventStartDate, setNewEventStartDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [newEventEndDate, setNewEventEndDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [newEventDescription, setNewEventDescription] = useState('');

  // Tasks State
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [selectedTaskListId, setSelectedTaskListId] = useState<string>('@default');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Keep Notes State
  const [keepNotes, setKeepNotes] = useState<KeepNoteItem[]>(() => {
    try {
      const saved = localStorage.getItem('offline_ai_keep_notes');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_KEEP_NOTES;
  });
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteColor, setNewNoteColor] = useState<KeepNoteItem['color']>('yellow');
  const [showAddNoteForm, setShowAddNoteForm] = useState(false);

  // Deletion Confirmation Dialog State (MANDATORY for Workspace Destructive operations)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    itemType: 'event' | 'task' | 'driveFile' | 'bookmark';
    itemId: string;
    listId?: string;
  }>({
    isOpen: false,
    title: '',
    description: '',
    itemType: 'event',
    itemId: '',
  });

  // UI feedback & error messages
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3800);
  };

  // Test Firestore Connection on Boot
  useEffect(() => {
    testFirestoreConnection().then((connected) => {
      setFirestoreConnected(connected);
      setFirestoreStatusMessage(
        connected 
          ? 'Firestore Database Connected (secret-mountain-7cjpc)' 
          : 'Firestore Offline'
      );
    }).catch(() => {
      setFirestoreConnected(false);
      setFirestoreStatusMessage('Firestore Connection Notice');
    });
  }, []);

  // Sync Keep notes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('offline_ai_keep_notes', JSON.stringify(keepNotes));
    } catch (e) {}
  }, [keepNotes]);

  // Load Firestore Drive Bookmarks for User
  const loadUserBookmarks = useCallback(async (userId: string) => {
    try {
      const bookmarks = await fetchDriveBookmarks(userId);
      setPickedBookmarks(bookmarks);
    } catch (err: any) {
      console.warn('Could not fetch bookmarks from Firestore:', err);
    }
  }, []);

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAuthToken(token);
        loadUserBookmarks(user.uid);
        // Save/update profile in Firestore
        saveUserProfile({
          userId: user.uid,
          email: user.email || '',
          displayName: user.displayName || '',
          updatedAt: new Date().toISOString(),
        }).catch(err => console.warn('Could not auto-save user profile:', err));
      },
      () => {
        setCurrentUser(null);
        setAuthToken(null);
        setPickedBookmarks([]);
      }
    );
    return () => unsubscribe();
  }, [loadUserBookmarks]);

  // Handle Google Sign-in
  const handleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setCurrentUser(result.user);
        setAuthToken(result.accessToken);
        showToast(`Connected as ${result.user.displayName || result.user.email}!`, 'success');
        loadUserBookmarks(result.user.uid);
        
        if (onLogAction) {
          onLogAction({
            instruction: 'Google Workspace & Drive Connected',
            generatedCommand: `OAuth Scopes: Drive + Picker + Calendar + Tasks for ${result.user.email}`,
            outputMessage: `Authenticated as ${result.user.displayName || result.user.email}. Firestore Synced.`,
            status: 'success',
            target: 'windows'
          });
        }
      }
    } catch (err: any) {
      console.error('Sign-in failed:', err);
      showToast(err?.message || 'Google sign-in failed. Check popup permissions.', 'error');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle Sign-out
  const handleSignOut = async () => {
    try {
      await googleSignOut();
      setCurrentUser(null);
      setAuthToken(null);
      setDriveFiles([]);
      setCalendarEvents([]);
      setTasks([]);
      setPickedBookmarks([]);
      showToast('Signed out of Google Workspace.', 'info');
    } catch (err: any) {
      console.error('Sign out error:', err);
    }
  };

  // ==========================================================
  // GOOGLE DRIVE FUNCTIONS
  // ==========================================================
  const loadDriveFiles = useCallback(async (query = '') => {
    if (!authToken) return;
    setIsLoadingDrive(true);
    try {
      let files: GoogleDriveFile[] = [];
      if (query.trim()) {
        files = await searchDriveFiles(query.trim());
      } else {
        files = await fetchDriveFiles('trashed = false', 40);
      }
      setDriveFiles(files);
    } catch (err: any) {
      console.error('Failed to load Drive files:', err);
      showToast(err.message || 'Could not fetch Google Drive files', 'error');
    } finally {
      setIsLoadingDrive(false);
    }
  }, [authToken]);

  const handleDriveSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadDriveFiles(driveSearchQuery);
  };

  // Handle Upload / Export to Google Drive
  const handleUploadToDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName.trim()) {
      showToast('Please specify a file name', 'error');
      return;
    }

    try {
      let extension = '.ps1';
      let mimeType = 'text/plain';
      if (uploadFileType === 'powershell') {
        extension = '.ps1';
        mimeType = 'text/plain';
      } else if (uploadFileType === 'python') {
        extension = '.py';
        mimeType = 'text/x-python';
      } else if (uploadFileType === 'json') {
        extension = '.json';
        mimeType = 'application/json';
      } else if (uploadFileType === 'markdown') {
        extension = '.md';
        mimeType = 'text/markdown';
      }

      const finalName = uploadFileName.endsWith(extension) 
        ? uploadFileName 
        : `${uploadFileName}${extension}`;

      const uploaded = await uploadFileToDrive(finalName, uploadFileContent || '# Offline AI Script Export', mimeType);
      showToast(`Uploaded "${uploaded.name}" to Google Drive!`, 'success');
      setShowUploadModal(false);
      setUploadFileName('');
      setUploadFileContent('');
      loadDriveFiles();

      if (onLogAction) {
        onLogAction({
          instruction: `Google Drive: Uploaded Script "${uploaded.name}"`,
          generatedCommand: `POST /upload/drive/v3/files?uploadType=multipart (${mimeType})`,
          outputMessage: `File saved to cloud Drive root with ID: ${uploaded.id}`,
          status: 'success',
          target: 'windows'
        });
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      showToast(err.message || 'Failed to upload file to Google Drive', 'error');
    }
  };

  // Trigger Delete Drive File Dialog (MANDATORY CONFIRMATION)
  const triggerDeleteDriveFile = (file: GoogleDriveFile) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Google Drive File',
      description: `Are you sure you want to permanently delete "${file.name}" from your Google Drive? This action cannot be undone.`,
      itemType: 'driveFile',
      itemId: file.id,
    });
  };

  // ==========================================================
  // GOOGLE PICKER FUNCTIONS
  // ==========================================================
  const handleOpenGooglePicker = async () => {
    if (!currentUser || !authToken) {
      showToast('Please sign in with Google to open Google Picker', 'info');
      return;
    }

    setIsLoadingPicker(true);
    try {
      await launchGooglePicker(
        async (docs: PickedDriveDoc[]) => {
          setIsLoadingPicker(false);
          if (docs.length === 0) return;

          showToast(`Selected ${docs.length} item(s) from Google Picker!`, 'success');

          for (const doc of docs) {
            const bookmark: CloudDriveBookmark = {
              id: 'pk_' + doc.id,
              userId: currentUser.uid,
              fileId: doc.id,
              name: doc.name,
              mimeType: doc.mimeType,
              webViewLink: doc.url,
              iconUrl: doc.iconUrl,
              sizeBytes: doc.sizeBytes ? `${(doc.sizeBytes / 1024).toFixed(1)} KB` : undefined,
              pickedAt: new Date().toISOString(),
            };

            // Save to Firestore subcollection
            try {
              await saveDriveBookmark(currentUser.uid, bookmark);
            } catch (fsErr) {
              console.warn('Could not persist bookmark to Firestore:', fsErr);
            }

            setPickedBookmarks(prev => {
              const filtered = prev.filter(b => b.fileId !== bookmark.fileId);
              return [bookmark, ...filtered];
            });
          }

          if (onLogAction) {
            onLogAction({
              instruction: `Google Picker: Selected ${docs.map(d => d.name).join(', ')}`,
              generatedCommand: `gapi.picker.PickerBuilder() -> DocsView`,
              outputMessage: `Attached ${docs.length} Drive document(s) to Offline AI Controller`,
              status: 'success',
              target: 'windows'
            });
          }
        },
        () => {
          setIsLoadingPicker(false);
        }
      );
    } catch (err: any) {
      setIsLoadingPicker(false);
      console.error('Picker error:', err);
      showToast(err.message || 'Failed to open Google Picker', 'error');
    }
  };

  // Trigger Delete Bookmark Dialog
  const triggerDeleteBookmark = (bookmark: CloudDriveBookmark) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Remove Drive Bookmark',
      description: `Remove bookmark "${bookmark.name}" from your Offline AI panel? (This will not delete the original file from Google Drive)`,
      itemType: 'bookmark',
      itemId: bookmark.id,
    });
  };

  // ==========================================================
  // CALENDAR FUNCTIONS
  // ==========================================================
  const loadCalendarEvents = useCallback(async () => {
    if (!authToken) return;
    setIsLoadingEvents(true);
    try {
      const events = await fetchUpcomingCalendarEvents(15);
      setCalendarEvents(events);
    } catch (err: any) {
      console.error('Failed to load events:', err);
      showToast(err.message || 'Could not fetch Google Calendar events', 'error');
    } finally {
      setIsLoadingEvents(false);
    }
  }, [authToken]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventSummary.trim()) {
      showToast('Please enter an event title', 'error');
      return;
    }

    try {
      const startIso = new Date(newEventStartDate).toISOString();
      const endIso = new Date(newEventEndDate).toISOString();

      await createCalendarEvent({
        summary: newEventSummary,
        location: newEventLocation,
        startDateTime: startIso,
        endDateTime: endIso,
        description: newEventDescription,
      });

      showToast(`Created calendar event: "${newEventSummary}"`, 'success');
      setShowCreateEventModal(false);
      setNewEventSummary('');
      setNewEventLocation('');
      setNewEventDescription('');
      loadCalendarEvents();

      if (onLogAction) {
        onLogAction({
          instruction: `Google Calendar: Create Event "${newEventSummary}"`,
          generatedCommand: `POST https://www.googleapis.com/calendar/v3/calendars/primary/events`,
          outputMessage: `Event scheduled: ${newEventStartDate} - ${newEventEndDate}`,
          status: 'success',
          target: 'windows'
        });
      }
    } catch (err: any) {
      console.error('Create event error:', err);
      showToast(err.message || 'Failed to create calendar event', 'error');
    }
  };

  const triggerDeleteEvent = (event: CalendarEvent) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Google Calendar Event',
      description: `Are you sure you want to delete "${event.summary || 'Untitled Event'}"? This will permanently remove the event from your Google Calendar.`,
      itemType: 'event',
      itemId: event.id,
    });
  };

  // ==========================================================
  // TASKS FUNCTIONS
  // ==========================================================
  const loadTasks = useCallback(async (listId = selectedTaskListId) => {
    if (!authToken) return;
    setIsLoadingTasks(true);
    try {
      const lists = await fetchTaskLists();
      setTaskLists(lists);
      const items = await fetchTasksForList(listId);
      setTasks(items);
    } catch (err: any) {
      console.error('Failed to load tasks:', err);
      showToast(err.message || 'Could not fetch Google Tasks', 'error');
    } finally {
      setIsLoadingTasks(false);
    }
  }, [authToken, selectedTaskListId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      showToast('Please enter a task title', 'error');
      return;
    }

    try {
      await createGoogleTask(selectedTaskListId, {
        title: newTaskTitle,
        notes: newTaskNotes,
      });

      showToast(`Added task: "${newTaskTitle}"`, 'success');
      setNewTaskTitle('');
      setNewTaskNotes('');
      loadTasks(selectedTaskListId);

      if (onLogAction) {
        onLogAction({
          instruction: `Google Tasks: Added Task "${newTaskTitle}"`,
          generatedCommand: `POST https://tasks.googleapis.com/tasks/v1/lists/${selectedTaskListId}/tasks`,
          outputMessage: `Task added to Google Tasks`,
          status: 'success',
          target: 'windows'
        });
      }
    } catch (err: any) {
      console.error('Create task error:', err);
      showToast(err.message || 'Failed to create task', 'error');
    }
  };

  const handleToggleTaskStatus = async (task: GoogleTaskItem) => {
    const nextCompleted = task.status !== 'completed';
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: nextCompleted ? 'completed' : 'needsAction' } : t));

    try {
      await updateGoogleTaskStatus(selectedTaskListId, task.id, nextCompleted);
      showToast(nextCompleted ? `Completed "${task.title}"` : `Marked "${task.title}" as active`);
    } catch (err: any) {
      console.error('Update task status error:', err);
      showToast(err.message || 'Failed to update task status', 'error');
      loadTasks(selectedTaskListId);
    }
  };

  const triggerDeleteTask = (task: GoogleTaskItem) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Google Task',
      description: `Are you sure you want to permanently delete task "${task.title}" from your Google Tasks list?`,
      itemType: 'task',
      itemId: task.id,
      listId: selectedTaskListId,
    });
  };

  // ==========================================================
  // CONFIRMED DELETION EXECUTION (MANDATORY FOR WORKSPACE DESTRUCTIVE ACTIONS)
  // ==========================================================
  const handleExecuteConfirmedDeletion = async () => {
    const { itemType, itemId, listId } = confirmDialog;
    setConfirmDialog(prev => ({ ...prev, isOpen: false }));

    try {
      if (itemType === 'driveFile') {
        await deleteDriveFile(itemId);
        showToast('Google Drive file deleted', 'info');
        loadDriveFiles(driveSearchQuery);
        if (onLogAction) {
          onLogAction({
            instruction: 'Google Drive File Deleted',
            generatedCommand: `DELETE /drive/v3/files/${itemId}`,
            outputMessage: 'File removed from Google Drive',
            status: 'success',
            target: 'windows'
          });
        }
      } else if (itemType === 'bookmark') {
        if (currentUser) {
          await deleteDriveBookmark(currentUser.uid, itemId);
        }
        setPickedBookmarks(prev => prev.filter(b => b.id !== itemId));
        showToast('Drive bookmark removed', 'info');
      } else if (itemType === 'event') {
        await deleteCalendarEvent(itemId);
        showToast('Calendar event deleted successfully', 'info');
        loadCalendarEvents();
        if (onLogAction) {
          onLogAction({
            instruction: 'Google Calendar Event Deleted',
            generatedCommand: `DELETE /calendar/v3/calendars/primary/events/${itemId}`,
            outputMessage: 'Event removed from Google Calendar',
            status: 'success',
            target: 'windows'
          });
        }
      } else if (itemType === 'task') {
        await deleteGoogleTask(listId || '@default', itemId);
        showToast('Task deleted successfully', 'info');
        loadTasks(listId || '@default');
        if (onLogAction) {
          onLogAction({
            instruction: 'Google Task Deleted',
            generatedCommand: `DELETE /tasks/v1/lists/${listId}/tasks/${itemId}`,
            outputMessage: 'Task deleted from Google Tasks',
            status: 'success',
            target: 'windows'
          });
        }
      }
    } catch (err: any) {
      console.error('Deletion error:', err);
      showToast(err.message || 'Deletion failed', 'error');
    }
  };

  // ==========================================================
  // KEEP NOTES HANDLERS
  // ==========================================================
  const handleAddKeepNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim() && !newNoteContent.trim()) {
      showToast('Please add a title or content for your note', 'error');
      return;
    }

    const note: KeepNoteItem = {
      id: 'note_' + Date.now(),
      title: newNoteTitle.trim() || 'Untitled Note',
      content: newNoteContent,
      color: newNoteColor,
      pinned: false,
      tags: ['Workspace Note'],
      lastUpdated: 'Just now',
    };

    setKeepNotes(prev => [note, ...prev]);
    setNewNoteTitle('');
    setNewNoteContent('');
    setShowAddNoteForm(false);
    showToast('Saved Keep note locally');
  };

  const handleDeleteKeepNote = (noteId: string) => {
    setKeepNotes(prev => prev.filter(n => n.id !== noteId));
    showToast('Note deleted');
  };

  const handleTogglePinNote = (noteId: string) => {
    setKeepNotes(prev => prev.map(n => n.id === noteId ? { ...n, pinned: !n.pinned } : n));
  };

  // Automatically trigger sub-tab loading
  useEffect(() => {
    if (currentUser && authToken) {
      if (activeSubTab === 'drive') {
        loadDriveFiles();
      } else if (activeSubTab === 'calendar') {
        loadCalendarEvents();
      } else if (activeSubTab === 'tasks') {
        loadTasks();
      }
    }
  }, [currentUser, authToken, activeSubTab, loadDriveFiles, loadCalendarEvents, loadTasks]);

  // Filter Drive Files
  const filteredDriveFiles = driveFiles.filter(file => {
    if (driveFilterType === 'documents') {
      return file.mimeType.includes('document') || file.mimeType.includes('word') || file.mimeType.includes('pdf');
    }
    if (driveFilterType === 'spreadsheets') {
      return file.mimeType.includes('spreadsheet') || file.mimeType.includes('excel') || file.mimeType.includes('csv');
    }
    if (driveFilterType === 'scripts') {
      return file.mimeType.includes('json') || file.mimeType.includes('script') || file.mimeType.includes('plain') || file.name.endsWith('.ps1') || file.name.endsWith('.py') || file.name.endsWith('.sh');
    }
    if (driveFilterType === 'media') {
      return file.mimeType.includes('image') || file.mimeType.includes('video') || file.mimeType.includes('audio');
    }
    return true;
  });

  return (
    <div id="google-workspace-panel" className="space-y-6">
      {/* Toast Notification Banner */}
      {feedbackMsg && (
        <div 
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between border shadow-lg transition-all animate-fadeIn ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
              : feedbackMsg.type === 'error'
              ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
              : 'bg-blue-950/80 border-blue-500/50 text-blue-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' && <Check className="w-4 h-4 text-emerald-400" />}
            {feedbackMsg.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400" />}
            {feedbackMsg.type === 'info' && <Sparkles className="w-4 h-4 text-blue-400" />}
            <span>{feedbackMsg.text}</span>
          </div>
          <button 
            onClick={() => setFeedbackMsg(null)}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Top Banner: Google Account & Firebase Status */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <HardDrive className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Google Drive &amp; Workspace Hub</h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
                Drive • Picker • Firebase Firestore
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Sync files, attach documents via Google Picker, and persist automation routines to Firebase Firestore.
            </p>
          </div>
        </div>

        {/* Auth & Firestore Indicator */}
        <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto justify-end">
          {/* Firestore Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono">
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span className={firestoreConnected ? "text-emerald-400" : "text-amber-300"}>
              {firestoreConnected ? "Firestore Synced" : "Firestore Ready"}
            </span>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-3 bg-slate-950 p-1.5 pr-3 rounded-xl border border-slate-800">
              {currentUser.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt="Profile" 
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover border border-slate-700" 
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center text-xs font-bold">
                  {currentUser.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div className="text-left">
                <p className="text-xs font-semibold text-white leading-tight">
                  {currentUser.displayName || currentUser.email?.split('@')[0]}
                </p>
                <p className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  Connected
                </p>
              </div>
              <button
                id="btn-google-signout"
                onClick={handleSignOut}
                title="Disconnect Google Account"
                className="ml-2 p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="btn-google-signin"
              onClick={handleSignIn}
              disabled={isAuthenticating}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-medium text-xs flex items-center gap-2.5 shadow-md shadow-white/5 border border-slate-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{isAuthenticating ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs: Drive | Picker | Calendar | Tasks | Keep | Firebase */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-2 rounded-2xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            id="subtab-btn-drive"
            onClick={() => setActiveSubTab('drive')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'drive'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5 text-blue-400" />
            <span>Google Drive</span>
            {driveFiles.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-blue-900/80 text-[10px] font-mono">
                {driveFiles.length}
              </span>
            )}
          </button>

          <button
            id="subtab-btn-picker"
            onClick={() => setActiveSubTab('picker')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'picker'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FolderSearch className="w-3.5 h-3.5 text-purple-400" />
            <span>Google Picker</span>
            {pickedBookmarks.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-purple-900/80 text-[10px] font-mono">
                {pickedBookmarks.length}
              </span>
            )}
          </button>

          <button
            id="subtab-btn-calendar"
            onClick={() => setActiveSubTab('calendar')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'calendar'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5 text-cyan-400" />
            <span>Calendar</span>
          </button>

          <button
            id="subtab-btn-tasks"
            onClick={() => setActiveSubTab('tasks')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'tasks'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tasks</span>
          </button>

          <button
            id="subtab-btn-keep"
            onClick={() => setActiveSubTab('keep')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'keep'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Keep Notes</span>
          </button>
        </div>

        {/* Global Action: Open Google Picker directly */}
        <div className="flex items-center gap-2">
          <button
            id="btn-launch-picker-quick"
            onClick={handleOpenGooglePicker}
            disabled={!currentUser || isLoadingPicker}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-purple-900/30 transition-all active:scale-95"
          >
            <FolderSearch className="w-3.5 h-3.5" />
            <span>{isLoadingPicker ? 'Loading Picker...' : 'Open Google Picker'}</span>
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* 1. GOOGLE DRIVE VIEW */}
      {/* ==================================================== */}
      {activeSubTab === 'drive' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-blue-400" />
                Google Drive Explorer
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Browse, search, open, and upload automation scripts directly to your cloud Google Drive.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-refresh-drive"
                onClick={() => loadDriveFiles(driveSearchQuery)}
                disabled={!currentUser || isLoadingDrive}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-40 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin text-blue-400' : ''}`} />
                <span>Sync</span>
              </button>

              <button
                id="btn-upload-drive-modal"
                onClick={() => {
                  if (!currentUser) {
                    showToast('Please sign in with Google to upload files to Drive.', 'info');
                    return;
                  }
                  setShowUploadModal(true);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Export / Upload to Drive</span>
              </button>
            </div>
          </div>

          {/* Search and Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
            <form onSubmit={handleDriveSearch} className="flex-1 w-full flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={driveSearchQuery}
                  onChange={(e) => setDriveSearchQuery(e.target.value)}
                  placeholder="Search files by name in Google Drive..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-medium rounded-lg border border-slate-700 transition-colors"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Filter className="w-3 h-3" />
                Type:
              </span>
              {(['all', 'scripts', 'documents', 'spreadsheets', 'media'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setDriveFilterType(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-colors ${
                    driveFilterType === filter
                      ? 'bg-blue-600/30 border border-blue-500/50 text-blue-300'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {/* Modal / Form to Upload / Export Script to Google Drive */}
          {showUploadModal && (
            <form 
              onSubmit={handleUploadToDrive}
              className="bg-slate-900 border border-blue-500/40 rounded-2xl p-5 shadow-xl space-y-4 animate-fadeIn"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-blue-400" />
                  Save / Upload File to Google Drive
                </h4>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="text-slate-400 hover:text-white text-sm p-1"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">File Name *</label>
                  <input
                    type="text"
                    required
                    value={uploadFileName}
                    onChange={(e) => setUploadFileName(e.target.value)}
                    placeholder="e.g. offline_automation_routine"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">File Format / Mime</label>
                  <select
                    value={uploadFileType}
                    onChange={(e) => setUploadFileType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  >
                    <option value="powershell">PowerShell Script (.ps1)</option>
                    <option value="python">Python Automation (.py)</option>
                    <option value="json">Workflow JSON Preset (.json)</option>
                    <option value="markdown">Markdown Documentation (.md)</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-300">File Content / Script Code</label>
                  <textarea
                    rows={5}
                    value={uploadFileContent}
                    onChange={(e) => setUploadFileContent(e.target.value)}
                    placeholder="# Windows PowerShell / Python Script to save to Google Drive..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-mono text-emerald-400 placeholder-slate-600 outline-none font-mono resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload to Google Drive</span>
                </button>
              </div>
            </form>
          )}

          {/* Drive Files Grid */}
          {!currentUser ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <HardDrive className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Connect Google Drive</h4>
              <p className="text-xs text-slate-400 max-w-md">
                Sign in with Google to explore your Drive files, upload offline automation scripts, and select assets with Google Picker.
              </p>
              <button
                onClick={handleSignIn}
                className="mt-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all"
              >
                <span>Sign in with Google to Access Drive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isLoadingDrive ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
              <p className="text-xs text-slate-400">Loading Google Drive files...</p>
            </div>
          ) : filteredDriveFiles.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-2 text-slate-500">
              <HardDrive className="w-8 h-8 text-slate-600" />
              <p className="text-xs font-semibold text-slate-300">No Google Drive files found</p>
              <p className="text-[11px] text-slate-500">Try adjusting your search query or upload a new script above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredDriveFiles.map((file) => {
                const isScript = file.name.endsWith('.ps1') || file.name.endsWith('.py') || file.name.endsWith('.sh') || file.name.endsWith('.json');
                return (
                  <div
                    key={file.id}
                    className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3 transition-all group shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {file.iconLink ? (
                            <img src={file.iconLink} alt="" className="w-4 h-4 flex-shrink-0" />
                          ) : isScript ? (
                            <FileCode className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                          )}
                          <h4 className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors truncate" title={file.name}>
                            {file.name}
                          </h4>
                        </div>
                        <button
                          onClick={() => triggerDeleteDriveFile(file)}
                          title="Delete from Drive"
                          className="text-slate-500 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded transition-colors opacity-60 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                        <span>{file.size ? `${(parseInt(file.size) / 1024).toFixed(1)} KB` : 'Drive Document'}</span>
                        {file.modifiedTime && (
                          <>
                            <span>•</span>
                            <span>{new Date(file.modifiedTime).toLocaleDateString()}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                      <button
                        onClick={() => {
                          if (file.webViewLink) {
                            if (onOpenUrl) onOpenUrl(file.webViewLink);
                            else window.open(file.webViewLink, '_blank', 'noopener,noreferrer');
                          }
                        }}
                        className="text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 transition-colors"
                      >
                        <span>Open in Drive</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => {
                          if (onLogAction) {
                            onLogAction({
                              instruction: `Link Drive file "${file.name}" to Automation`,
                              generatedCommand: `File ID: ${file.id} | Link: ${file.webViewLink || 'drive.google.com'}`,
                              outputMessage: `Attached Drive asset for PC/ADB execution`,
                              status: 'success',
                              target: 'windows'
                            });
                          }
                          showToast(`Attached "${file.name}" to active automation session`);
                        }}
                        className="text-xs text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
                      >
                        Use in Routine
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 2. GOOGLE PICKER & BOOKMARKS VIEW */}
      {/* ==================================================== */}
      {activeSubTab === 'picker' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderSearch className="w-4 h-4 text-purple-400" />
                Google Picker Interactive Selector
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Launch the native Google Picker UI dialog to pick documents, folders, and scripts saved to Firebase Firestore.
              </p>
            </div>

            <button
              id="btn-launch-google-picker-main"
              onClick={handleOpenGooglePicker}
              disabled={!currentUser || isLoadingPicker}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-purple-900/30 transition-all active:scale-95"
            >
              <FolderSearch className="w-4 h-4" />
              <span>{isLoadingPicker ? 'Opening Picker...' : 'Launch Google Picker'}</span>
            </button>
          </div>

          {/* Picked Bookmarks Shelf */}
          {!currentUser ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <FolderSearch className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Sign in to Use Google Picker</h4>
              <p className="text-xs text-slate-400 max-w-md">
                Google Picker allows you to securely select files from your Drive account without manual URL copying.
              </p>
              <button
                onClick={handleSignIn}
                className="mt-1 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all"
              >
                <span>Sign in with Google</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : pickedBookmarks.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3 text-slate-500">
              <FolderSearch className="w-8 h-8 text-purple-400/60" />
              <p className="text-xs font-semibold text-slate-300">No picked Drive documents yet</p>
              <p className="text-[11px] text-slate-500 max-w-md">
                Click "Launch Google Picker" above to select files from your Google Drive. Picked items will be synced to Firestore.
              </p>
              <button
                onClick={handleOpenGooglePicker}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-purple-300 hover:text-white rounded-xl text-xs font-semibold border border-purple-500/30 transition-all flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Pick Files from Drive</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span className="font-semibold text-white">Picked Files Synced to Cloud:</span>
                <span className="font-mono text-purple-400">{pickedBookmarks.length} bookmarked</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {pickedBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="bg-slate-900 hover:bg-slate-850 border border-purple-500/20 hover:border-purple-500/50 rounded-xl p-4 flex flex-col justify-between gap-3 transition-all group shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {bm.iconUrl ? (
                            <img src={bm.iconUrl} alt="" className="w-4 h-4 flex-shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
                          )}
                          <h4 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors truncate" title={bm.name}>
                            {bm.name}
                          </h4>
                        </div>
                        <button
                          onClick={() => triggerDeleteBookmark(bm)}
                          title="Remove bookmark"
                          className="text-slate-500 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded transition-colors opacity-60 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-400 font-mono truncate">
                        ID: {bm.fileId}
                      </p>
                      {bm.sizeBytes && (
                        <p className="text-[10px] text-slate-500">Size: {bm.sizeBytes}</p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                      <a
                        href={bm.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1 transition-colors"
                      >
                        <span>Open Document</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      <button
                        onClick={() => {
                          if (onLogAction) {
                            onLogAction({
                              instruction: `Push Picked File "${bm.name}" to Android Device`,
                              generatedCommand: `adb shell am start -a android.intent.action.VIEW -d "${bm.webViewLink}"`,
                              outputMessage: `Opened document on phone browser via ADB intent`,
                              status: 'success',
                              target: 'phone'
                            });
                          }
                          showToast(`Sent ADB intent: Open "${bm.name}" on Phone`);
                        }}
                        className="text-xs text-slate-400 hover:text-emerald-400 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition-colors flex items-center gap-1"
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>Send to Phone</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 3. GOOGLE CALENDAR VIEW */}
      {/* ==================================================== */}
      {activeSubTab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-cyan-400" />
                Upcoming Calendar Agenda
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time events fetched directly from your Primary Google Calendar.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-refresh-calendar"
                onClick={loadCalendarEvents}
                disabled={!currentUser || isLoadingEvents}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-40 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingEvents ? 'animate-spin text-cyan-400' : ''}`} />
                <span>Sync</span>
              </button>

              <button
                id="btn-open-create-event-modal"
                onClick={() => {
                  if (!currentUser) {
                    showToast('Please sign in with Google to create calendar events.', 'info');
                    return;
                  }
                  setShowCreateEventModal(true);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Event</span>
              </button>
            </div>
          </div>

          {/* Modal / Form to Schedule New Calendar Event */}
          {showCreateEventModal && (
            <form 
              onSubmit={handleCreateEvent}
              className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 shadow-xl space-y-4 animate-fadeIn"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <CalendarCheck2 className="w-4 h-4 text-cyan-400" />
                  Schedule Google Calendar Event
                </h4>
                <button
                  type="button"
                  onClick={() => setShowCreateEventModal(false)}
                  className="text-slate-400 hover:text-white text-sm p-1"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-300">Event Title / Summary *</label>
                  <input
                    type="text"
                    required
                    value={newEventSummary}
                    onChange={(e) => setNewEventSummary(e.target.value)}
                    placeholder="e.g. Offline AI Automation Benchmark"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Start Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={newEventStartDate}
                    onChange={(e) => setNewEventStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">End Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={newEventEndDate}
                    onChange={(e) => setNewEventEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-300">Location (Optional)</label>
                  <input
                    type="text"
                    value={newEventLocation}
                    onChange={(e) => setNewEventLocation(e.target.value)}
                    placeholder="e.g. Google Meet / Lab Workstation"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-300">Description / Agenda Notes</label>
                  <textarea
                    rows={2}
                    value={newEventDescription}
                    onChange={(e) => setNewEventDescription(e.target.value)}
                    placeholder="Agenda details, offline assistant review notes..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateEventModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md transition-all flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Create on Google Calendar</span>
                </button>
              </div>
            </form>
          )}

          {/* Events List */}
          {!currentUser ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <CalendarIcon className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Connect Google Calendar</h4>
              <p className="text-xs text-slate-400 max-w-md">
                Sign in with Google to load your upcoming appointments, schedule events via natural language voice, and automate meeting notifications.
              </p>
              <button
                onClick={handleSignIn}
                className="mt-1 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all"
              >
                <span>Sign in with Google</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isLoadingEvents ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
              <p className="text-xs text-slate-400">Fetching events from Google Calendar...</p>
            </div>
          ) : calendarEvents.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-2 text-slate-500">
              <CalendarIcon className="w-8 h-8 text-slate-600" />
              <p className="text-xs font-semibold text-slate-300">No upcoming events found</p>
              <p className="text-[11px] text-slate-500">You have no upcoming events on your primary Google Calendar.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {calendarEvents.map((evt) => {
                const startTimeStr = evt.start?.dateTime 
                  ? new Date(evt.start.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                  : evt.start?.date || 'All Day';
                const endTimeStr = evt.end?.dateTime 
                  ? new Date(evt.end.dateTime).toLocaleTimeString([], { timeStyle: 'short' })
                  : '';

                return (
                  <div
                    key={evt.id}
                    className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3 transition-all group shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                          {evt.summary || 'Untitled Event'}
                        </h4>
                        <button
                          onClick={() => triggerDeleteEvent(evt)}
                          title="Delete event"
                          className="text-slate-500 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded transition-colors opacity-60 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-cyan-400 font-mono">
                        <Clock className="w-3 h-3 flex-shrink-0" />
                        <span>{startTimeStr} {endTimeStr ? `- ${endTimeStr}` : ''}</span>
                      </div>

                      {evt.location && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <MapPin className="w-3 h-3 flex-shrink-0 text-slate-500" />
                          <span className="line-clamp-1">{evt.location}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">Google Calendar</span>
                      {evt.htmlLink && (
                        <a
                          href={evt.htmlLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-400 hover:text-white flex items-center gap-1"
                        >
                          <span>Open in GCal</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 4. GOOGLE TASKS VIEW */}
      {/* ==================================================== */}
      {activeSubTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Google Tasks Manager</h3>
                <p className="text-xs text-slate-400">
                  Synchronized with your Google Account To-Do Lists.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {taskLists.length > 1 && (
                <select
                  value={selectedTaskListId}
                  onChange={(e) => {
                    setSelectedTaskListId(e.target.value);
                    loadTasks(e.target.value);
                  }}
                  className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1.5 outline-none"
                >
                  {taskLists.map(l => (
                    <option key={l.id} value={l.id}>{l.title}</option>
                  ))}
                </select>
              )}

              <button
                id="btn-refresh-tasks"
                onClick={() => loadTasks(selectedTaskListId)}
                disabled={!currentUser || isLoadingTasks}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-40 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTasks ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Sync Tasks</span>
              </button>
            </div>
          </div>

          {/* Quick Add Task Input */}
          {currentUser && (
            <form onSubmit={handleCreateTask} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-2.5">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a new Google Task (e.g. Test ADB Wi-Fi pairing)..."
                className="flex-1 w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
              />
              <input
                type="text"
                value={newTaskNotes}
                onChange={(e) => setNewTaskNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full sm:w-48 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </form>
          )}

          {/* Task Items List */}
          {!currentUser ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <CheckSquare className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Connect Google Tasks</h4>
              <p className="text-xs text-slate-400 max-w-md">
                Sign in to manage and check off tasks, sync to-dos with offline automation triggers, and organize your backlog.
              </p>
              <button
                onClick={handleSignIn}
                className="mt-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all"
              >
                <span>Sign in with Google</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isLoadingTasks ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
              <p className="text-xs text-slate-400">Loading Google Tasks...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-2 text-slate-500">
              <CheckSquare className="w-8 h-8 text-slate-600" />
              <p className="text-xs font-semibold text-slate-300">No tasks in this list</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => {
                const isCompleted = task.status === 'completed';
                return (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isCompleted
                        ? 'bg-slate-950/60 border-slate-850 text-slate-500'
                        : 'bg-slate-900 hover:bg-slate-850 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        onClick={() => handleToggleTaskStatus(task)}
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                          isCompleted
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'border-slate-700 hover:border-emerald-500 text-transparent hover:text-emerald-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-medium ${isCompleted ? 'line-through text-slate-500' : 'text-white'}`}>
                          {task.title}
                        </p>
                        {task.notes && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{task.notes}</p>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => triggerDeleteTask(task)}
                      className="text-slate-500 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 5. GOOGLE KEEP & QUICK NOTES VIEW */}
      {/* ==================================================== */}
      {activeSubTab === 'keep' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                Google Keep &amp; Automation Notes
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Quick trigger notes, offline instructions, and architecture snippets.
              </p>
            </div>

            <button
              onClick={() => setShowAddNoteForm(!showAddNoteForm)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddNoteForm ? 'Close Form' : 'New Keep Note'}</span>
            </button>
          </div>

          {/* Add Note Form */}
          {showAddNoteForm && (
            <form onSubmit={handleAddKeepNote} className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 space-y-3">
              <input
                type="text"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
              />
              <textarea
                rows={3}
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
                placeholder="Write your note, command shortcut, or prompt..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none resize-none"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {(['yellow', 'green', 'blue', 'purple', 'red', 'gray'] as const).map(c => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setNewNoteColor(c)}
                      className={`w-5 h-5 rounded-full border-2 transition-all ${
                        newNoteColor === c ? 'scale-110 border-white shadow' : 'border-transparent opacity-70 hover:opacity-100'
                      } ${
                        c === 'yellow' ? 'bg-amber-500' :
                        c === 'green' ? 'bg-emerald-500' :
                        c === 'blue' ? 'bg-blue-500' :
                        c === 'purple' ? 'bg-purple-500' :
                        c === 'red' ? 'bg-rose-500' : 'bg-slate-500'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-lg shadow-sm"
                >
                  Save Note
                </button>
              </div>
            </form>
          )}

          {/* Notes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {keepNotes.map((note) => (
              <div
                key={note.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3 shadow-sm hover:border-slate-700 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-white line-clamp-1">{note.title}</h4>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleTogglePinNote(note.id)}
                        className={`p-1 rounded ${note.pinned ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteKeepNote(note.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
                  <span>{note.lastUpdated}</span>
                  <span className="text-amber-400/80 font-mono">Keep Note</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MANDATORY DELETION CONFIRMATION DIALOG */}
      {/* ==================================================== */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl animate-scaleUp">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{confirmDialog.title}</h3>
                <span className="text-[10px] font-mono text-rose-400">Irreversible Action</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmDialog.description}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirmedDeletion}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md shadow-rose-600/30 transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
