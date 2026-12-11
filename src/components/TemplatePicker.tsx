import { useState, useEffect, useRef } from 'react';
import { X, Settings, Search, Plus } from 'lucide-react';
import { Template } from '../types';

interface TemplatePickerProps {
  isOpen: boolean;
  onClose: () => void;
  templates: Template[];
  docType: 'NOTE' | 'SNIPPET' | 'JOURNAL';
  onSelectTemplate: (template: Template | null) => void;
  onManageTemplates: () => void;
}

const DOC_TYPE_LABEL: Record<string, string> = {
  NOTE: 'Note',
  SNIPPET: 'Snippet',
  JOURNAL: 'Journal Entry',
};

export function TemplatePicker({ isOpen, onClose, templates, docType, onSelectTemplate, onManageTemplates }: TemplatePickerProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) { setSearch(''); setSelectedIndex(0); setTimeout(() => inputRef.current?.focus(), 10); }
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered = templates.filter(t =>
    t.doc_type === docType &&
    (t.name.toLowerCase().includes(search.toLowerCase()) ||
     t.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase())))
  );

  const allItems = [null, ...filtered]; // null = blank

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, allItems.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); onSelectTemplate(allItems[selectedIndex] as Template | null); onClose(); }
    else if (e.key === 'Escape') onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-vault-panel rounded-2xl w-full max-w-sm border border-vault-border shadow-2xl overflow-hidden animate-scale-in">
        <div className="px-4 py-3 border-b border-vault-border flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-200">New {DOC_TYPE_LABEL[docType]}</span>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-400"><X size={15} /></button>
        </div>

        {templates.filter(t => t.doc_type === docType).length > 0 && (
          <div className="px-4 py-2 border-b border-vault-border">
            <div className="flex items-center gap-2 bg-vault-subtle rounded-lg px-3 py-1.5">
              <Search size={12} className="text-gray-600" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Filter templates…"
                className="bg-transparent outline-none text-xs text-gray-300 placeholder-gray-600 w-full"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setSelectedIndex(0); }}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>
        )}

        <div className="max-h-64 overflow-y-auto py-2">
          {/* Blank option */}
          <button
            onClick={() => { onSelectTemplate(null); onClose(); }}
            className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors ${selectedIndex === 0 ? 'bg-vault-accent/15' : 'hover:bg-vault-subtle'}`}
          >
            <Plus size={14} className="text-gray-500" />
            <span className="text-sm text-gray-300">Blank {DOC_TYPE_LABEL[docType]}</span>
          </button>

          {filtered.map((template, idx) => (
            <button
              key={template.id}
              onClick={() => { onSelectTemplate(template); onClose(); }}
              className={`w-full text-left px-4 py-2.5 transition-colors ${idx + 1 === selectedIndex ? 'bg-vault-accent/15' : 'hover:bg-vault-subtle'}`}
            >
              <div className="text-sm text-gray-200 font-medium">{template.name}</div>
              <div className="flex items-center gap-2 mt-0.5">
                {template.project && template.project !== 'General' && (
                  <span className="text-[10px] text-gray-600">{template.project}</span>
                )}
                {template.tags.slice(0, 3).map(tag => (
                  <span key={tag} className="text-[10px] text-vault-accent/70">#{tag}</span>
                ))}
              </div>
            </button>
          ))}

          {filtered.length === 0 && search && (
            <div className="text-center text-xs text-gray-600 py-4">No templates match "{search}"</div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-vault-border flex items-center justify-between">
          <button onClick={onManageTemplates} className="text-[11px] text-gray-600 hover:text-vault-accent transition-colors flex items-center gap-1">
            <Settings size={11} /> Manage templates
          </button>
          <div className="text-[10px] text-gray-700 flex gap-2">
            <span>↑↓</span><span>↵ select</span>
          </div>
        </div>
      </div>
    </div>
  );
}
