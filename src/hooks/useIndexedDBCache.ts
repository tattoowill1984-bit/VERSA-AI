import { useState, useEffect, useCallback } from 'react';
import { VersaExecutionResult } from '../types.js';
import {
  CachedExecutionRecord,
  getAllCachedExecutionResults,
  saveExecutionResultToDB,
  saveMultipleExecutionResultsToDB,
  deleteCachedExecutionResult,
  clearIndexedDBCache,
} from '../services/indexedDBCache.js';

export function useIndexedDBCache(executionHistory?: VersaExecutionResult[]) {
  const [cachedResults, setCachedResults] = useState<CachedExecutionRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDBReady, setIsDBReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial cached results from IndexedDB
  const refreshCache = useCallback(async () => {
    setIsLoading(true);
    try {
      const records = await getAllCachedExecutionResults();
      setCachedResults(records);
      setIsDBReady(true);
      setError(null);
    } catch (err: any) {
      console.error('IndexedDB load error:', err);
      setError(err?.message || 'Failed to connect to IndexedDB');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCache();
  }, [refreshCache]);

  // Sync executionHistory when new results arrive
  useEffect(() => {
    if (executionHistory && executionHistory.length > 0 && isDBReady) {
      saveMultipleExecutionResultsToDB(executionHistory)
        .then(() => refreshCache())
        .catch((err) => console.error('Failed to sync execution history to IndexedDB:', err));
    }
  }, [executionHistory, isDBReady, refreshCache]);

  // Direct save helper
  const saveResult = useCallback(
    async (result: VersaExecutionResult) => {
      try {
        const savedRecord = await saveExecutionResultToDB(result);
        setCachedResults((prev) => [
          savedRecord,
          ...prev.filter((item) => item.executionId !== result.executionId),
        ]);
        return savedRecord;
      } catch (err: any) {
        console.error('Failed to save to IndexedDB:', err);
        setError(err?.message || 'Failed to save to IndexedDB');
      }
    },
    []
  );

  // Delete single item
  const removeResult = useCallback(async (executionId: string) => {
    try {
      await deleteCachedExecutionResult(executionId);
      setCachedResults((prev) => prev.filter((item) => item.executionId !== executionId));
    } catch (err: any) {
      console.error('Failed to delete from IndexedDB:', err);
    }
  }, []);

  // Clear all
  const purgeCache = useCallback(async () => {
    try {
      await clearIndexedDBCache();
      setCachedResults([]);
    } catch (err: any) {
      console.error('Failed to purge IndexedDB:', err);
    }
  }, []);

  return {
    cachedResults,
    isLoading,
    isDBReady,
    error,
    saveResult,
    removeResult,
    purgeCache,
    refreshCache,
  };
}
