import { getAccessToken } from './googleAuth';

// ----------------------------------------------------
// Google Calendar Interfaces & API Functions
// ----------------------------------------------------
export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink?: string;
  attendees?: { email: string; displayName?: string; responseStatus?: string }[];
  hangoutLink?: string;
}

export interface CreateEventPayload {
  summary: string;
  description?: string;
  location?: string;
  startDateTime: string; // ISO 8601
  endDateTime: string; // ISO 8601
}

export const fetchUpcomingCalendarEvents = async (maxResults = 15): Promise<CalendarEvent[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
    now
  )}&singleEvents=true&orderBy=startTime&maxResults=${maxResults}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to fetch calendar events (Status: ${res.status})`);
  }

  const data = await res.json();
  return data.items || [];
};

export const createCalendarEvent = async (payload: CreateEventPayload): Promise<CalendarEvent> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const body = {
    summary: payload.summary,
    description: payload.description || '',
    location: payload.location || '',
    start: {
      dateTime: payload.startDateTime,
    },
    end: {
      dateTime: payload.endDateTime,
    },
  };

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to create calendar event (Status: ${res.status})`);
  }

  return await res.json();
};

export const deleteCalendarEvent = async (eventId: string): Promise<void> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok && res.status !== 404 && res.status !== 204) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to delete calendar event (Status: ${res.status})`);
  }
};

// ----------------------------------------------------
// Google Tasks Interfaces & API Functions
// ----------------------------------------------------
export interface TaskList {
  id: string;
  title: string;
  updated: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
  position?: string;
}

export const fetchTaskLists = async (): Promise<TaskList[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to fetch task lists (Status: ${res.status})`);
  }

  const data = await res.json();
  return data.items || [];
};

export const fetchTasksForList = async (taskListId = '@default'): Promise<GoogleTaskItem[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=true&showHidden=true`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to fetch tasks (Status: ${res.status})`);
  }

  const data = await res.json();
  return data.items || [];
};

export const createGoogleTask = async (
  taskListId = '@default',
  task: { title: string; notes?: string; due?: string }
): Promise<GoogleTaskItem> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const body: Record<string, any> = {
    title: task.title,
    notes: task.notes || '',
  };

  if (task.due) {
    body.due = task.due;
  }

  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to create task (Status: ${res.status})`);
  }

  return await res.json();
};

export const updateGoogleTaskStatus = async (
  taskListId = '@default',
  taskId: string,
  completed: boolean
): Promise<GoogleTaskItem> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const body = {
    id: taskId,
    status: completed ? 'completed' : 'needsAction',
    completed: completed ? new Date().toISOString() : null,
  };

  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to update task status (Status: ${res.status})`);
  }

  return await res.json();
};

export const deleteGoogleTask = async (taskListId = '@default', taskId: string): Promise<void> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google.');
  }

  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok && res.status !== 204 && res.status !== 404) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to delete task (Status: ${res.status})`);
  }
};

// ----------------------------------------------------
// Google Keep & Quick Notes Module
// ----------------------------------------------------
export interface KeepNoteItem {
  id: string;
  title: string;
  content: string;
  color: 'yellow' | 'blue' | 'green' | 'purple' | 'red' | 'gray';
  pinned: boolean;
  tags: string[];
  lastUpdated: string;
}

export const INITIAL_KEEP_NOTES: KeepNoteItem[] = [
  {
    id: 'note_1',
    title: 'Offline AI Architecture Checklist',
    content: '1. Model: Faster-Whisper local quantized INT8\n2. ADB Bridge: Port 5555 wireless daemon\n3. PowerShell Execution Engine: Unrestricted Bypass',
    color: 'yellow',
    pinned: true,
    tags: ['Architecture', 'Offline AI'],
    lastUpdated: 'Just now',
  },
  {
    id: 'note_2',
    title: 'Daily Meeting Standup Items',
    content: 'Review automated workflow test runs, verify Android UI tap coordinates for Pixel 8, confirm local speech synthesis TTS buffer.',
    color: 'green',
    pinned: true,
    tags: ['Work', 'Standup'],
    lastUpdated: 'Today',
  },
  {
    id: 'note_3',
    title: 'Windows PowerShell Shortcuts',
    content: '• Start-Process chrome.exe\n• (New-Object -ComObject WScript.Shell).SendKeys\n• nircmd.exe mutesysvolume 0',
    color: 'blue',
    pinned: false,
    tags: ['Windows', 'Automation'],
    lastUpdated: 'Yesterday',
  },
];
