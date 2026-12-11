import { X, Search, ExternalLink, FileText, Code, BookOpen } from 'lucide-react';
import { Document } from '../types';
import { useState, useEffect, useRef } from 'react';

interface LinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: Document[];
  currentDocId: string | null;
  existingConnections: string[];
  onSelect: (targetId: string) => void;
}

const DOC_ICONS: Record<string, React.ReactNode> = {
  NOTE: <FileText size={13} className="text-vault-note" />,
  SNIPPET: <Code size={13} className="text-vault-snippet" />,
  JOURNAL: <BookOpen size={13} className="text-vault-journal" />,
};

export function LinkModal({ isOpen, onClose, documents, currentDocId, existingConnections, onSelect }: LinkModalProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) { setSearch(''); setSelectedIndex(0); setTimeout(() => inputRef.current?.focus(), 10); }
  }, [isOpen]);

  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen) onClose(); };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const available = documents.filter(doc =>
    doc.id !== currentDocId &&
    !existingConnections.includes(doc.id) &&
    !doc.deleted
  );

  const filtered = available.filter(doc =>
    (doc.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (doc.project || '').toLowerCase().includes(search.toLowerCase()) ||
    (doc.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && filtered[selectedIndex]) { onSelect(filtered[selectedIndex].id); onClose(); setSearch(''); }
  };

  useEffect(() => { setSelectedIndex(0); }, [search]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-vault-panel rounded-2xl w-full max-w-md border border-vault-border shadow-2xl overflow-hidden animate-scale-in">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-vault-border">
          <Search size={14} className="text-gray-500 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search documents to link…"
            className="flex-1 bg-transparent outline-none text-sm text-gray-200 placeholder-gray-600"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={onClose} className="text-gray-600 hover:text-gray-400"><X size={15} /></button>
        </div>

        <div className="max-h-72 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-600">
              {search ? `No results for "${search}"` : 'No documents available to link'}
            </div>
          ) : (
            filtered.map((doc, idx) => (
              <button
                key={doc.id}
                id={`link-item-${idx}`}
                onClick={() => { onSelect(doc.id); onClose(); setSearch(''); }}
                className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors ${idx === selectedIndex ? 'bg-vault-accent/15' : 'hover:bg-vault-subtle'}`}
              >
                <span className="flex-shrink-0">{DOC_ICONS[doc.doc_type] || <FileText size={13} />}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-200 truncate">{doc.title || 'Untitled'}</div>
                  <div className="text-[10px] text-gray-600">{doc.project || 'General'}{doc.tags?.length ? ' · ' + doc.tags.slice(0, 2).map(t => '#' + t).join(' ') : ''}</div>
                </div>
                <ExternalLink size={11} className="text-gray-700 flex-shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-vault-border text-[10px] text-gray-600 flex gap-3">
          <span>↑↓ navigate</span><span>↵ link</span><span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
