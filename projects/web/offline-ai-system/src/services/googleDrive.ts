import { getAccessToken } from './googleAuth';
import firebaseConfig from '../../firebase-applet-config.json';

// Global declaration for Google API and Picker client libraries
declare global {
  interface Window {
    gapi?: any;
    google?: any;
  }
}

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  thumbnailLink?: string;
  shared?: boolean;
  owners?: { displayName?: string; emailAddress?: string; photoLink?: string }[];
}

export interface PickedDriveDoc {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  sizeBytes?: number;
  lastEditedUtc?: number;
  iconUrl?: string;
  description?: string;
}

/**
 * Fetch files from Google Drive
 */
export const fetchDriveFiles = async (
  query = "trashed = false",
  pageSize = 25
): Promise<GoogleDriveFile[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google Drive.');
  }

  const fields = 'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,iconLink,thumbnailLink,shared,owners)';
  const url = `https://www.googleapis.com/drive/v3/files?pageSize=${pageSize}&fields=${encodeURIComponent(
    fields
  )}&q=${encodeURIComponent(query)}&orderBy=modifiedTime desc`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to fetch Google Drive files (Status: ${res.status})`);
  }

  const data = await res.json();
  return data.files || [];
};

/**
 * Search Google Drive files by keyword
 */
export const searchDriveFiles = async (searchTerm: string): Promise<GoogleDriveFile[]> => {
  const cleanTerm = searchTerm.replace(/'/g, "\\'");
  const q = `trashed = false and (name contains '${cleanTerm}' or fullText contains '${cleanTerm}')`;
  return fetchDriveFiles(q, 30);
};

/**
 * Create / Upload a file (like script, text, json workflow) to Google Drive
 */
export const uploadFileToDrive = async (
  name: string,
  content: string,
  mimeType = 'text/plain'
): Promise<GoogleDriveFile> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google Drive.');
  }

  const metadata = {
    name,
    mimeType,
    description: 'Created by Offline AI System & Phone Controller',
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\n\r\n` +
    content +
    closeDelimiter;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to upload file to Google Drive (Status: ${res.status})`);
  }

  return await res.json();
};

/**
 * Delete a file from Google Drive
 */
export const deleteDriveFile = async (fileId: string): Promise<void> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google Drive.');
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok && res.status !== 204 && res.status !== 404) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to delete file from Google Drive (Status: ${res.status})`);
  }
};

/**
 * Ensure Google Picker API is loaded
 */
export const loadGooglePickerScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (window.google?.picker) {
      resolve();
      return;
    }

    if (window.gapi) {
      window.gapi.load('picker', {
        callback: () => resolve(),
        onerror: () => reject(new Error('Failed to load Google Picker via gapi.load')),
      });
      return;
    }

    // Load api.js dynamically if not already loaded
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.gapi) {
        window.gapi.load('picker', {
          callback: () => resolve(),
          onerror: () => reject(new Error('Failed to load Google Picker library')),
        });
      } else {
        reject(new Error('window.gapi is not available after script load'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load Google API script'));
    document.body.appendChild(script);
  });
};

/**
 * Launch Google Picker dialog
 */
export const launchGooglePicker = async (
  onPicked: (docs: PickedDriveDoc[]) => void,
  onCancel?: () => void
): Promise<void> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('User is not authenticated with Google. Please sign in first.');
  }

  await loadGooglePickerScript();

  if (!window.google || !window.google.picker) {
    throw new Error('Google Picker API is unavailable.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  const docsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
    .setIncludeFolders(true)
    .setSelectFolderEnabled(false);

  const uploadView = new window.google.picker.DocsUploadView();

  const pickerBuilder = new window.google.picker.PickerBuilder()
    .addView(docsView)
    .addView(uploadView)
    .setOAuthToken(token)
    .setOrigin(pickerOrigin)
    .setTitle('Select Google Drive File for Automation')
    .setCallback((data: any) => {
      if (data.action === window.google.picker.Action.PICKED) {
        const pickedDocs: PickedDriveDoc[] = (data.docs || []).map((doc: any) => ({
          id: doc.id,
          name: doc.name,
          mimeType: doc.mimeType,
          url: doc.url || `https://drive.google.com/file/d/${doc.id}/view`,
          sizeBytes: doc.sizeBytes,
          lastEditedUtc: doc.lastEditedUtc,
          iconUrl: doc.iconUrl,
          description: doc.description,
        }));
        onPicked(pickedDocs);
      } else if (data.action === window.google.picker.Action.CANCEL) {
        if (onCancel) onCancel();
      }
    });

  if (firebaseConfig.appId) {
    pickerBuilder.setAppId(firebaseConfig.appId);
  }

  const picker = pickerBuilder.build();
  picker.setVisible(true);
};
