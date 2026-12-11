import { Link, X, Plus, ExternalLink } from 'lucide-react';
import { Document } from '../types';

interface LinkedDocumentsProps {
  currentDocId: string | null;
  connections: string[];
  documents: Document[];
  onRemoveLink: (targetId: string) => void;
  onOpenModal: () => void;
}

const DOC_TYPE_COLOR: Record<string, string> = {
  NOTE: 'text-vault-note',
  SNIPPET: 'text-vault-snippet',
  JOURNAL: 'text-vault-journal',
};

export function LinkedDocuments({ currentDocId, connections, documents, onRemoveLink, onOpenModal }: LinkedDocumentsProps) {
  const connectedDocs = connections
    .map(id => documents.find(doc => doc.id === id))
    .filter((doc): doc is Document => doc !== undefined);

  if (!currentDocId) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <Link size={11} /> Linked Documents {connectedDocs.length > 0 && <span className="text-gray-700">({connectedDocs.length})</span>}
        </h3>
        <button
          onClick={onOpenModal}
          className="text-[11px] text-gray-600 hover:text-vault-accent transition-colors flex items-center gap-1"
        >
          <Plus size={11} /> Add
        </button>
      </div>

      {connectedDocs.length === 0 ? (
        <button
          onClick={onOpenModal}
          className="w-full text-left text-xs text-gray-700 italic hover:text-gray-500 transition-colors py-1"
        >
          Link a related document…
        </button>
      ) : (
        <div className="space-y-1">
          {connectedDocs.map(doc => (
            <div key={doc.id} className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-vault-subtle group">
              <div className="flex items-center gap-2 min-w-0">
                <ExternalLink size={11} className="text-vault-accent flex-shrink-0" />
                <span className="text-sm text-gray-300 truncate">{doc.title || 'Untitled'}</span>
                <span className={`text-[10px] font-medium ${DOC_TYPE_COLOR[doc.doc_type] || 'text-gray-600'}`}>{doc.doc_type}</span>
              </div>
              <button
                onClick={() => onRemoveLink(doc.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all flex-shrink-0 ml-2"
                title="Remove link"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
