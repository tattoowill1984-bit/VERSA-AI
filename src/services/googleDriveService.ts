import { db, handleFirestoreError, OperationType } from '../lib/firebase.js';
import { doc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  iconLink?: string;
  modifiedTime?: string;
  size?: string;
  thumbnailLink?: string;
}

/**
 * Fetches the user's files from Google Drive API
 */
export async function listDriveFiles(accessToken: string, pageSize = 20): Promise<GoogleDriveFile[]> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?pageSize=${pageSize}&fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime,size,thumbnailLink)&orderBy=modifiedTime%20desc`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Google Drive API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Failed to fetch Google Drive files:', error);
    throw error;
  }
}

/**
 * Search files in Google Drive
 */
export async function searchDriveFiles(accessToken: string, queryText: string): Promise<GoogleDriveFile[]> {
  try {
    const q = encodeURIComponent(`name contains '${queryText.replace(/'/g, "\\'")}' and trashed = false`);
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=20&fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime,size,thumbnailLink)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!response.ok) {
      throw new Error(`Drive Search API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Failed to search Google Drive files:', error);
    throw error;
  }
}

/**
 * Reads file text content from Google Drive
 */
export async function readDriveFileContent(accessToken: string, fileId: string, mimeType: string): Promise<string> {
  try {
    let url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

    // Google Docs / Sheets need export format
    if (mimeType.includes('google-apps.document')) {
      url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain`;
    } else if (mimeType.includes('google-apps.spreadsheet')) {
      url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/csv`;
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      return `[Unable to preview contents for MIME type: ${mimeType}]`;
    }

    const text = await response.text();
    return text.length > 5000 ? text.substring(0, 5000) + '\n... [Truncated]' : text;
  } catch (error) {
    console.error('Error reading drive file content:', error);
    return '[Error loading file content]';
  }
}

/**
 * Creates a new text document in Google Drive (with explicit confirmation prompt)
 */
export async function createDriveTextFile(
  accessToken: string,
  fileName: string,
  content: string,
  userConfirmed: boolean
): Promise<GoogleDriveFile | null> {
  if (!userConfirmed) {
    throw new Error('User confirmation required to create file in Google Drive');
  }

  const metadata = {
    name: fileName.endsWith('.txt') ? fileName : `${fileName}.txt`,
    mimeType: 'text/plain',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', new Blob([content], { type: 'text/plain' }));

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,iconLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!response.ok) {
    throw new Error(`Failed to create Google Drive file: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Deletes/Trashes a file from Google Drive (with MANDATORY explicit user confirmation check)
 */
export async function deleteDriveFile(
  accessToken: string,
  fileId: string,
  fileName: string,
  userConfirmed: boolean
): Promise<boolean> {
  if (!userConfirmed) {
    throw new Error(`User explicitly canceled deletion of file: ${fileName}`);
  }

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return response.ok;
}

/**
 * Imports a Drive file into Versa's Anamnesis Memory Vault in Firestore
 */
export async function importDriveFileToMemoryVault(
  accessToken: string,
  userUid: string,
  file: GoogleDriveFile
) {
  const content = await readDriveFileContent(accessToken, file.id, file.mimeType);

  const nodeId = `drive-${file.id}`;
  const memoryNodeRef = doc(db, 'users', userUid, 'memory_nodes', nodeId);

  const nodePayload = {
    id: nodeId,
    concept: `Google Drive File: ${file.name}`,
    summary: `Content extract from Google Drive [${file.name}]: ${content.substring(0, 300)}...`,
    confidence: 0.95,
    source: `google_drive:${file.mimeType}`,
    ownerUid: userUid,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(memoryNodeRef, nodePayload, { merge: true });

    // Also track in drive_files cache
    const driveCacheRef = doc(db, 'users', userUid, 'drive_files', file.id);
    await setDoc(driveCacheRef, {
      id: file.id,
      name: file.name,
      mimeType: file.mimeType,
      webViewLink: file.webViewLink || '',
      iconLink: file.iconLink || '',
      ownerUid: userUid,
      syncedAt: new Date().toISOString(),
    }, { merge: true });

    return nodePayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userUid}/memory_nodes/${nodeId}`);
  }
}
