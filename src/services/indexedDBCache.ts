import { VersaExecutionResult } from '../types.js';

export interface CachedExecutionRecord extends VersaExecutionResult {
  savedAt: number;
}

const DB_NAME = 'VersaMemoryVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'execution_results';

/**
 * Initializes and returns the IndexedDB connection for Versa Memory Vault
 */
export function openVersaIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'executionId' });
        store.createIndex('savedAt', 'savedAt', { unique: false });
        store.createIndex('userPrompt', 'userPrompt', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });
}

/**
 * Saves or updates a VersaExecutionResult entry in IndexedDB
 */
export async function saveExecutionResultToDB(
  result: VersaExecutionResult
): Promise<CachedExecutionRecord> {
  const db = await openVersaIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    const record: CachedExecutionRecord = {
      ...result,
      savedAt: Date.now(),
    };

    const request = store.put(record);

    request.onsuccess = () => resolve(record);
    request.onerror = () => reject(request.error || new Error('Failed to save record to IndexedDB'));
  });
}

/**
 * Saves multiple VersaExecutionResult entries to IndexedDB
 */
export async function saveMultipleExecutionResultsToDB(
  results: VersaExecutionResult[]
): Promise<void> {
  if (!results.length) return;
  const db = await openVersaIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    const now = Date.now();
    results.forEach((res, idx) => {
      const record: CachedExecutionRecord = {
        ...res,
        savedAt: now - idx,
      };
      store.put(record);
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed bulk save to IndexedDB'));
  });
}

/**
 * Retrieves all cached VersaExecutionResult records from IndexedDB sorted by savedAt descending
 */
export async function getAllCachedExecutionResults(): Promise<CachedExecutionRecord[]> {
  const db = await openVersaIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const records = (request.result || []) as CachedExecutionRecord[];
      records.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
      resolve(records);
    };

    request.onerror = () => reject(request.error || new Error('Failed to fetch records from IndexedDB'));
  });
}

/**
 * Deletes a single execution result from IndexedDB
 */
export async function deleteCachedExecutionResult(executionId: string): Promise<void> {
  const db = await openVersaIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(executionId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Failed to delete item from IndexedDB'));
  });
}

/**
 * Clears all cached execution results from IndexedDB
 */
export async function clearIndexedDBCache(): Promise<void> {
  const db = await openVersaIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error('Failed to clear IndexedDB store'));
  });
}
