import { useState } from 'react';
import { Trash2, RotateCcw, FileText, Code, BookOpen, AlertTriangle } from 'lucide-react';
import { Document } from '../types';

interface TrashViewProps {
  trashedDocuments: Document[];
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}

const DOC_ICONS: Record<string, React.ReactNode> = {
  SNIPPET: <Code size={15} className="text-vault-snippet" />,
  JOURNAL: <BookOpen size={15} className="text-vault-journal" />,
  NOTE: <FileText size={15} className="text-vault-note" />,
};

function formatRelative(dateStr: string | null) {
  if (!dateStr) return 'Unknown';
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function TrashView({ trashedDocuments, onRestore, onPermanentDelete }: TrashViewProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (trashedDocuments.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-vault-dark">
        <div className="text-center">
          <Trash2 size={40} className="mx-auto mb-3 text-gray-700" />
          <div className="text-gray-500 font-medium">Trash is empty</div>
          <div className="text-xs text-gray-700 mt-1">Deleted documents will appear here</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-vault-dark">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-100 flex items-center gap-2">
            <Trash2 size={20} className="text-gray-500" /> Trash
          </h1>
          <p className="text-xs text-gray-600 mt-1">{trashedDocuments.length} deleted document{trashedDocuments.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="space-y-2">
          {trashedDocuments.map(doc => (
            <div key={doc.id} className="bg-vault-panel border border-vault-border rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex-shrink-0">{DOC_ICONS[doc.doc_type] || <FileText size={15} className="text-gray-500" />}</span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-200 truncate">{doc.title || 'Untitled'}</div>
                  <div className="text-xs text-gray-600 mt-0.5">
                    {doc.doc_type} · {doc.project || 'General'} · Deleted {formatRelative(doc.deleted_at)}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => onRestore(doc.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-green-600/10 text-green-400 hover:bg-green-600/20 rounded-lg border border-green-600/20 transition-colors"
                >
                  <RotateCcw size={12} /> Restore
                </button>

                {confirmId === doc.id ? (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-red-400 flex items-center gap-1">
                      <AlertTriangle size={12} /> Sure?
                    </span>
                    <button
                      onClick={() => { onPermanentDelete(doc.id); setConfirmId(null); }}
                      className="px-2 py-1.5 text-xs bg-red-600/20 text-red-400 hover:bg-red-600/40 rounded-lg border border-red-600/20 transition-colors"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmId(null)}
                      className="px-2 py-1.5 text-xs text-gray-500 hover:text-gray-300 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmId(doc.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-600 hover:text-red-400 hover:bg-red-400/5 rounded-lg border border-transparent hover:border-red-400/20 transition-colors"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
