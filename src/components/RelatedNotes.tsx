import { Sparkles } from 'lucide-react';
import { Document } from '../types';

interface RelatedNotesProps {
  currentDocId: string | null;
  documents: Document[];
  onSelectNote: (doc: Document) => void;
  currentDoc: Document | undefined;
}

interface ScoredDoc {
  doc: Document;
  score: number;
  reasons: string[];
}

const DOC_TYPE_COLOR: Record<string, string> = {
  NOTE: 'text-vault-note',
  SNIPPET: 'text-vault-snippet',
  JOURNAL: 'text-vault-journal',
};

export function RelatedNotes({ currentDocId, documents, onSelectNote, currentDoc }: RelatedNotesProps) {
  if (!currentDocId || !currentDoc) return null;

  const others = documents.filter(doc => doc.id !== currentDocId && !doc.deleted);
  const scored: ScoredDoc[] = [];

  for (const other of others) {
    let score = 0;
    const reasons: string[] = [];

    if (currentDoc.connections?.includes(other.id)) {
      score += 100;
      reasons.push('linked');
    }

    const currentTags = currentDoc.tags || [];
    const otherTags = other.tags || [];
    const commonTags = currentTags.filter(tag => otherTags.includes(tag));
    if (commonTags.length > 0) {
      score += commonTags.length * 10;
      reasons.push(`${commonTags.length} shared tag${commonTags.length > 1 ? 's' : ''}`);
    }

    const currentProj = currentDoc.project || 'General';
    const otherProj = other.project || 'General';
    if (currentProj !== 'General' && currentProj === otherProj) {
      score += 5;
      reasons.push('same project');
    }

    if (score > 0) scored.push({ doc: other, score, reasons });
  }

  const top5 = scored.sort((a, b) => b.score - a.score).slice(0, 5);

  if (top5.length === 0) return null;

  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider flex items-center gap-1.5 mb-2">
        <Sparkles size={11} /> Related Notes
      </h3>
      <div className="space-y-1">
        {top5.map(({ doc, reasons }) => (
          <button
            key={doc.id}
            onClick={() => onSelectNote(doc)}
            className="w-full text-left flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-vault-subtle transition-colors group"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-400 group-hover:text-gray-200 truncate transition-colors">{doc.title || 'Untitled'}</div>
              <div className="text-[10px] text-gray-700 mt-0.5">{reasons.join(' · ')}</div>
            </div>
            <span className={`text-[10px] font-medium flex-shrink-0 ${DOC_TYPE_COLOR[doc.doc_type] || 'text-gray-600'}`}>{doc.doc_type}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
