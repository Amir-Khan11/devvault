import { ArrowLeftRight } from 'lucide-react';
import { Document } from '../types';

interface BacklinksProps {
  currentDocId: string | null;
  documents: Document[];
  onSelectNote: (doc: Document) => void;
}

const DOC_TYPE_COLOR: Record<string, string> = {
  NOTE: 'text-vault-note',
  SNIPPET: 'text-vault-snippet',
  JOURNAL: 'text-vault-journal',
};

export function Backlinks({ currentDocId, documents, onSelectNote }: BacklinksProps) {
  if (!currentDocId) return null;

  const backlinks = documents.filter(doc =>
    doc.connections && doc.connections.includes(currentDocId)
  );

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <ArrowLeftRight size={11} /> Backlinks {backlinks.length > 0 && <span className="text-gray-700">({backlinks.length})</span>}
        </h3>
      </div>

      {backlinks.length === 0 ? (
        <p className="text-xs text-gray-700 italic py-1">No documents link here yet.</p>
      ) : (
        <div className="space-y-1">
          {backlinks.map(doc => (
            <button
              key={doc.id}
              onClick={() => onSelectNote(doc)}
              className="w-full text-left flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-vault-subtle transition-colors group"
            >
              <span className="text-sm text-gray-400 group-hover:text-gray-200 truncate transition-colors">{doc.title || 'Untitled'}</span>
              <span className={`text-[10px] font-medium ml-auto flex-shrink-0 ${DOC_TYPE_COLOR[doc.doc_type] || 'text-gray-600'}`}>{doc.doc_type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
