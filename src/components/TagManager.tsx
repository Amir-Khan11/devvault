import { useState, useEffect } from 'react';
import { X, Edit2, Merge, Trash2, AlertCircle } from 'lucide-react';
// import { Document } from '../types';
import { getAllTagsWithCounts, renameTag, mergeTag, deleteTag, TagInfo } from '../hooks/useTagManagement';

interface TagManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void; // callback to refresh UI after changes (fetchDocuments)
}

export function TagManager({ isOpen, onClose, onRefresh }: TagManagerProps) {
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [operationStatus, setOperationStatus] = useState<{ type: 'info' | 'error'; message: string } | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  const loadTags = async () => {
    // Fetch fresh documents from IndexedDB via the hook? Actually we need documents array.
    // We'll use the helper directly; it will read from IndexedDB.
    const { getDocuments } = await import('../db');
    const docs = await getDocuments();
    const activeDocs = docs.filter(d => !d.deleted);
    const tagList = await getAllTagsWithCounts(activeDocs);
    setTags(tagList);
  };

  useEffect(() => {
    if (isOpen) {
      loadTags();
      setOperationStatus(null);
      setProgress(null);
    }
  }, [isOpen]);

  const handleRename = async (oldTag: string) => {
    const newTag = prompt(`Rename "${oldTag}" to:`, oldTag);
    if (!newTag || newTag === oldTag) return;
    if (newTag.trim() === '') {
      setOperationStatus({ type: 'error', message: 'Tag name cannot be empty.' });
      return;
    }
    setLoading(true);
    setProgress({ current: 0, total: 0 });
    setOperationStatus(null);
    try {
      await renameTag(oldTag, newTag.trim(), (curr, total) => {
        setProgress({ current: curr, total });
      });
      setOperationStatus({ type: 'info', message: `Tag "${oldTag}" renamed to "${newTag}".` });
      onRefresh(); // refresh main UI
      await loadTags(); // reload tag list in modal
    } catch (error: any) {
      console.error(error);
      setOperationStatus({ type: 'error', message: `Error: ${error.message || 'Unknown error'}` });
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleMerge = async (sourceTag: string) => {
    const targetTag = prompt(`Merge "${sourceTag}" into which tag?`);
    if (!targetTag || targetTag === sourceTag) return;
    if (targetTag.trim() === '') {
      setOperationStatus({ type: 'error', message: 'Target tag cannot be empty.' });
      return;
    }
    setLoading(true);
    setProgress({ current: 0, total: 0 });
    setOperationStatus(null);
    try {
      await mergeTag(sourceTag, targetTag.trim(), (curr, total) => {
        setProgress({ current: curr, total });
      });
      setOperationStatus({ type: 'info', message: `Merged "${sourceTag}" into "${targetTag}".` });
      onRefresh();
      await loadTags();
    } catch (error: any) {
      console.error(error);
      setOperationStatus({ type: 'error', message: `Error: ${error.message || 'Unknown error'}` });
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleDelete = async (tagToDelete: string) => {
    if (!confirm(`Delete tag "${tagToDelete}" from all documents? This action cannot be undone.`)) return;
    setLoading(true);
    setProgress({ current: 0, total: 0 });
    setOperationStatus(null);
    try {
      await deleteTag(tagToDelete, (curr, total) => {
        setProgress({ current: curr, total });
      });
      setOperationStatus({ type: 'info', message: `Tag "${tagToDelete}" deleted.` });
      onRefresh();
      await loadTags();
    } catch (error: any) {
      console.error(error);
      setOperationStatus({ type: 'error', message: `Error: ${error.message || 'Unknown error'}` });
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-vault-panel rounded-lg w-full max-w-2xl p-4 border border-vault-border shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-100">Manage Tags</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        {operationStatus && (
          <div className={`mb-4 p-2 rounded text-sm flex items-center gap-2 ${
            operationStatus.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-green-900/30 text-green-400'
          }`}>
            <AlertCircle size={14} />
            <span>{operationStatus.message}</span>
          </div>
        )}

        {progress && (
          <div className="mb-4">
            <div className="text-sm text-gray-300 mb-1">Processing... {progress.current} / {progress.total}</div>
            <div className="w-full bg-vault-border rounded-full h-2">
              <div
                className="bg-vault-accent h-2 rounded-full transition-all duration-300"
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {tags.length === 0 ? (
            <div className="text-center text-gray-500 py-8">No tags found. Create tags by adding them to documents.</div>
          ) : (
            <ul className="space-y-2">
              {tags.map(tag => (
                <li key={tag.name} className="flex items-center justify-between border border-vault-border rounded p-2">
                  <div>
                    <span className="text-gray-200">{tag.name}</span>
                    <span className="text-xs text-gray-400 ml-2">({tag.count})</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleRename(tag.name)}
                      className="p-1 text-gray-400 hover:text-gray-200"
                      title="Rename"
                      disabled={loading}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleMerge(tag.name)}
                      className="p-1 text-gray-400 hover:text-gray-200"
                      title="Merge into another tag"
                      disabled={loading}
                    >
                      <Merge size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(tag.name)}
                      className="p-1 text-gray-400 hover:text-red-400"
                      title="Delete"
                      disabled={loading}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-vault-border mt-4 pt-3 text-xs text-gray-500">
          <p>• Rename: changes the tag everywhere (case‑insensitive).</p>
          <p>• Merge: moves all occurrences of this tag into another tag, then deletes it.</p>
          <p>• Delete: removes the tag from all documents.</p>
        </div>
      </div>
    </div>
  );
}