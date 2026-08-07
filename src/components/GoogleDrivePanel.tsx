import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  Search,
  FileText,
  Folder,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  Database,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  FileCode,
  ShieldCheck,
  User as UserIcon,
  LogOut,
} from 'lucide-react';
import { googleSignIn, logout, initAuth, getAccessToken, auth, db, handleFirestoreError, OperationType } from '../lib/firebase.js';
import {
  listDriveFiles,
  searchDriveFiles,
  readDriveFileContent,
  createDriveTextFile,
  deleteDriveFile,
  importDriveFileToMemoryVault,
  GoogleDriveFile,
} from '../services/googleDriveService.js';
import { User } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';

export const GoogleDrivePanel: React.FC = () => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(!auth.currentUser || !getAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  const [files, setFiles] = useState<GoogleDriveFile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<GoogleDriveFile | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);

  // Firestore synced items
  const [syncedVaultNodes, setSyncedVaultNodes] = useState<any[]>([]);
  const [importingFileId, setImportingFileId] = useState<string | null>(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // New File Modal state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newFileName, setNewFileName] = useState<string>('');
  const [newFileContent, setNewFileContent] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<GoogleDriveFile | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch Drive Files when logged in
  const fetchFiles = async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      let result: GoogleDriveFile[];
      if (searchQuery.trim()) {
        result = await searchDriveFiles(accessToken, searchQuery);
      } else {
        result = await listDriveFiles(accessToken, 25);
      }
      setFiles(result);
    } catch (err) {
      console.error('Error fetching drive files:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken && !needsAuth) {
      fetchFiles();
    }
  }, [accessToken, needsAuth]);

  // Firestore snapshot listener for synced memory nodes
  useEffect(() => {
    if (!user) {
      setSyncedVaultNodes([]);
      return;
    }

    const memoryNodesRef = collection(db, 'users', user.uid, 'memory_nodes');
    const unsub = onSnapshot(
      memoryNodesRef,
      (snapshot) => {
        const nodes = snapshot.docs.map((doc) => doc.data());
        setSyncedVaultNodes(nodes);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/memory_nodes`);
      }
    );

    return () => unsub();
  }, [user]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error('Sign in failed:', err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setFiles([]);
    setSelectedFile(null);
  };

  const handleSelectFile = async (file: GoogleDriveFile) => {
    setSelectedFile(file);
    if (!accessToken) return;
    setIsPreviewLoading(true);
    setPreviewContent(null);
    try {
      const text = await readDriveFileContent(accessToken, file.id, file.mimeType);
      setPreviewContent(text);
    } catch (err) {
      setPreviewContent('[Error reading file content]');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleImportToVault = async (file: GoogleDriveFile) => {
    if (!accessToken || !user) return;
    setImportingFileId(file.id);
    setImportSuccessMsg(null);
    try {
      await importDriveFileToMemoryVault(accessToken, user.uid, file);
      setImportSuccessMsg(`Successfully imported "${file.name}" into Anamnesis Memory Vault!`);
      setTimeout(() => setImportSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Failed to import file:', err);
    } finally {
      setImportingFileId(null);
    }
  };

  const handleConfirmCreateFile = async () => {
    if (!accessToken || !newFileName.trim()) return;
    setIsCreating(true);
    try {
      // Passes userConfirmed = true because the user clicked Confirm in the modal
      await createDriveTextFile(accessToken, newFileName, newFileContent, true);
      setShowCreateModal(false);
      setNewFileName('');
      setNewFileContent('');
      await fetchFiles();
    } catch (err) {
      console.error('Create file error:', err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDeleteFile = async () => {
    if (!accessToken || !deleteTarget) return;
    setIsDeleting(true);
    try {
      // Passes userConfirmed = true because the user clicked Confirm in the modal
      await deleteDriveFile(accessToken, deleteTarget.id, deleteTarget.name, true);
      setDeleteTarget(null);
      if (selectedFile?.id === deleteTarget.id) {
        setSelectedFile(null);
        setPreviewContent(null);
      }
      await fetchFiles();
    } catch (err) {
      console.error('Delete file error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  if (needsAuth) {
    return (
      <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 space-y-6 text-slate-100 font-mono max-w-2xl mx-auto my-8">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
            <HardDrive className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Google Drive & Workspace Integration</h2>
            <p className="text-xs text-slate-400">
              Connect your Google Workspace to index files into Versa's Anamnesis Memory Vault with Firebase Firestore storage.
            </p>
          </div>
        </div>

        <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-900 mx-auto flex items-center justify-center border border-slate-800 text-blue-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-200">Google Authentication Required</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Grant permission for Versa AI to access Google Drive files. Versa reads documents to construct long-term memory graph nodes without storing raw credentials.
          </p>

          {/* Official Google Sign-In Button */}
          <div className="flex justify-center pt-2">
            <button
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="group relative inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-sans font-medium text-sm shadow-lg shadow-white/5 border border-slate-200 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{isLoggingIn ? 'Connecting to Google...' : 'Sign in with Google'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6 text-slate-100 font-mono">
      {/* Top Bar / Profile Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
            <HardDrive className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-100">Google Drive Workspace</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                CONNECTED
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Browse Google Drive documents and sync them with Firebase Anamnesis Memory Vault
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-5 h-5 rounded-full" />
              ) : (
                <UserIcon className="w-4 h-4 text-slate-400" />
              )}
              <span className="text-slate-300 font-sans font-medium">{user.displayName || user.email}</span>
            </div>
          )}

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 text-xs font-bold transition-all"
          >
            <Plus className="w-4 h-4" /> New Drive Note
          </button>

          <button
            onClick={handleLogout}
            title="Disconnect Google Drive"
            className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Success banner */}
      {importSuccessMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{importSuccessMsg}</span>
        </div>
      )}

      {/* Search & Refresh Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search Google Drive files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchFiles()}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <button
          onClick={fetchFiles}
          disabled={isLoading}
          className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Grid: Files Explorer + Inspector / Synced Firestore Vault */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drive Files List (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Folder className="w-4 h-4 text-blue-400" /> Recent Drive Files ({files.length})
            </span>
            <span>Click to preview & import</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-cyan-400" />
              <p>Fetching files from Google Drive API...</p>
            </div>
          ) : files.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-950 rounded-xl border border-slate-800">
              No files found in Google Drive. Try creating a new Drive Note above!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
              {files.map((file) => {
                const isSelected = selectedFile?.id === file.id;
                const isSynced = syncedVaultNodes.some((node) => node.id === `drive-${file.id}`);

                return (
                  <div
                    key={file.id}
                    onClick={() => handleSelectFile(file)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-2.5 ${
                      isSelected
                        ? 'bg-blue-950/40 border-blue-500/50 shadow-lg shadow-blue-500/10'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {file.mimeType.includes('folder') ? (
                          <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : file.mimeType.includes('document') ? (
                          <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                        ) : (
                          <FileCode className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-slate-200 truncate">{file.name}</span>
                      </div>

                      {isSynced && (
                        <span
                          title="Synced to Anamnesis Memory Vault"
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0 flex items-center gap-1"
                        >
                          <Database className="w-3 h-3" /> VAULT
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-900">
                      <span className="truncate max-w-[120px]">{file.mimeType.split('.').pop()}</span>
                      <div className="flex items-center gap-2">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-cyan-300 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(file);
                          }}
                          className="text-slate-500 hover:text-rose-400 transition-colors"
                          title="Delete File from Drive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected File Inspector & Memory Vault Sync Panel (1 col) */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-400" /> Document Preview
              </span>
              {selectedFile && (
                <button
                  type="button"
                  onClick={() => handleImportToVault(selectedFile)}
                  disabled={importingFileId === selectedFile.id}
                  className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 font-bold transition-all flex items-center gap-1 text-[11px]"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  {importingFileId === selectedFile.id ? 'Importing...' : 'Index into Vault'}
                </button>
              )}
            </div>

            {selectedFile ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-100">{selectedFile.name}</h4>
                  <p className="text-[10px] text-slate-400">ID: {selectedFile.id}</p>
                </div>

                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 max-h-[220px] overflow-y-auto text-[11px] text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                  {isPreviewLoading ? (
                    <div className="text-center py-4 text-slate-500 animate-pulse">Loading content...</div>
                  ) : (
                    previewContent || 'No preview available for this file type.'
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-[11px]">
                Select a file from Google Drive to inspect content and index into Versa Anamnesis Vault.
              </div>
            )}
          </div>

          {/* Firestore Synced Nodes Overview */}
          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-400" /> Firestore Vault Memory ({syncedVaultNodes.length})
              </span>
            </div>

            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {syncedVaultNodes.length === 0 ? (
                <p className="text-[10px] text-slate-500 text-center py-2">
                  No Drive files indexed in Firestore yet.
                </p>
              ) : (
                syncedVaultNodes.map((node, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
                      <span className="truncate">{node.concept}</span>
                      <span className="text-[10px] text-emerald-400">{(node.confidence * 100).toFixed(0)}%</span>
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-2">{node.summary}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CREATE NEW DRIVE NOTE MODAL WITH MANDATORY USER CONFIRMATION */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 font-mono shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Plus className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-slate-100">Create New Note in Google Drive</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">File Name</label>
                <input
                  type="text"
                  placeholder="e.g. Versa_Research_Notes.txt"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Note Content</label>
                <textarea
                  rows={4}
                  placeholder="Enter content to upload to Google Drive..."
                  value={newFileContent}
                  onChange={(e) => setNewFileContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Explicit User Action Confirmation:</strong> Proceeding will create a new file in your personal Google Drive account.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCreateFile}
                disabled={isCreating || !newFileName.trim()}
                className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 text-xs transition-all disabled:opacity-50"
              >
                {isCreating ? 'Creating...' : 'Confirm & Upload to Drive'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL (MANDATORY DESTRUCTIVE ACTION DIALOG) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 font-mono shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold">Confirm Delete Google Drive File</h3>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <p>
                Are you sure you want to delete <strong className="text-slate-100">"{deleteTarget.name}"</strong> from your Google Drive?
              </p>
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px]">
                This action mutates user-owned Google Workspace data and cannot be undone via this interface.
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteFile}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete File'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
