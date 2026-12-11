import { useState, useEffect, useRef } from 'react';
import { Search, FileText, Code, BookOpen, FolderKanban, Settings, Network, Focus, Clock, BarChart3 } from 'lucide-react';
import { Document } from '../types';
import { RecentDocument } from '../hooks/useRecentItems';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  documents: Document[];
  projects: string[];
  recentDocuments: RecentDocument[];
  recentSearches: string[];
  onNewNote: () => void;
  onNewSnippet: () => void;
  onNewJournal: () => void;
  onNewNoteFromTemplate: () => void;
  onNewSnippetFromTemplate: () => void;
  onNewJournalFromTemplate: () => void;
  onOpenGraph: () => void;
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
  onFocusSearch: () => void;
  onOpenDocument: (doc: Document) => void;
  onOpenProject: (projectName: string) => void;
  onSetSearchQuery: (query: string) => void;
}

const DOC_ICONS: Record<string, React.ReactNode> = {
  NOTE: <FileText size={14} className="text-vault-note" />,
  SNIPPET: <Code size={14} className="text-vault-snippet" />,
  JOURNAL: <BookOpen size={14} className="text-vault-journal" />,
};

export function CommandPalette({
  isOpen, onClose, documents, projects, recentDocuments, recentSearches,
  onNewNote, onNewSnippet, onNewJournal,
  onNewNoteFromTemplate, onNewSnippetFromTemplate, onNewJournalFromTemplate,
  onOpenGraph, onOpenAnalytics, onOpenSettings, onFocusSearch,
  onOpenDocument, onOpenProject, onSetSearchQuery,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) { setQuery(''); setSelectedIndex(0); setTimeout(() => inputRef.current?.focus(), 10); }
  }, [isOpen]);

  const hasQuery = query.trim().length > 0;

  const createActions = [
    { id: 'new-note', label: 'New Note', hint: 'note', icon: <FileText size={14} className="text-vault-note" />, action: () => { onNewNote(); onClose(); } },
    { id: 'new-snippet', label: 'New Snippet', hint: 'snippet', icon: <Code size={14} className="text-vault-snippet" />, action: () => { onNewSnippet(); onClose(); } },
    { id: 'new-journal', label: 'New Journal Entry', hint: 'journal', icon: <BookOpen size={14} className="text-vault-journal" />, action: () => { onNewJournal(); onClose(); } },
    { id: 'new-note-template', label: 'New Note from Template', hint: 'template', icon: <FileText size={14} className="text-gray-500" />, action: () => { onNewNoteFromTemplate(); onClose(); } },
    { id: 'new-snippet-template', label: 'New Snippet from Template', hint: 'template', icon: <Code size={14} className="text-gray-500" />, action: () => { onNewSnippetFromTemplate(); onClose(); } },
    { id: 'new-journal-template', label: 'New Journal from Template', hint: 'template', icon: <BookOpen size={14} className="text-gray-500" />, action: () => { onNewJournalFromTemplate(); onClose(); } },
  ];

  const navigateActions = [
    { id: 'open-graph', label: 'Open Knowledge Graph', hint: 'view', icon: <Network size={14} className="text-purple-400" />, action: () => { onOpenGraph(); onClose(); } },
    { id: 'open-analytics', label: 'Open Analytics', hint: 'view', icon: <BarChart3 size={14} className="text-blue-400" />, action: () => { onOpenAnalytics(); onClose(); } },
    { id: 'open-settings', label: 'Open Settings', hint: 'view', icon: <Settings size={14} className="text-gray-400" />, action: () => { onOpenSettings(); onClose(); } },
    { id: 'focus-search', label: 'Focus Search Bar', hint: '/', icon: <Focus size={14} className="text-gray-400" />, action: () => { onFocusSearch(); onClose(); } },
  ];

  const filteredDocs = documents.filter(doc =>
    doc.title.toLowerCase().includes(query.toLowerCase()) ||
    (doc.tags || []).some(t => t.toLowerCase().includes(query.toLowerCase())) ||
    (doc.project || '').toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);

  const filteredProjects = projects.filter(proj =>
    proj.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 4);

  type Item = { id: string; label: string; subtitle?: string; hint?: string; icon: React.ReactNode; action: () => void; header?: false } | { id: string; label: string; header: true; action: () => void };

  let items: Item[] = [];

  if (!hasQuery) {
    items = [
      { id: 'create-header', label: 'Create', header: true, action: () => {} },
      ...createActions,
      { id: 'navigate-header', label: 'Navigate', header: true, action: () => {} },
      ...navigateActions,
    ];
    if (recentDocuments.length > 0) {
      items.push({ id: 'recent-docs-header', label: 'Recent', header: true, action: () => {} });
      recentDocuments.slice(0, 5).forEach(doc => {
        items.push({
          id: `recent-doc-${doc.id}`,
          label: doc.title || 'Untitled',
          subtitle: doc.doc_type,
          icon: DOC_ICONS[doc.doc_type] || <FileText size={14} />,
          action: () => { onClose(); const fullDoc = documents.find(d => d.id === doc.id); if (fullDoc) onOpenDocument(fullDoc); },
        });
      });
    }
    if (recentSearches.length > 0) {
      items.push({ id: 'recent-searches-header', label: 'Recent Searches', header: true, action: () => {} });
      recentSearches.slice(0, 4).forEach((search, idx) => {
        items.push({
          id: `recent-search-${idx}`,
          label: search,
          icon: <Clock size={14} className="text-gray-500" />,
          action: () => { onClose(); onSetSearchQuery(search); onFocusSearch(); },
        });
      });
    }
  } else {
    if (filteredDocs.length > 0) {
      items.push({ id: 'docs-header', label: 'Documents', header: true, action: () => {} });
      filteredDocs.forEach(doc => {
        items.push({
          id: `doc-${doc.id}`,
          label: doc.title || 'Untitled',
          subtitle: `${doc.project || 'General'} · ${(doc.tags || []).slice(0, 2).map(t => '#' + t).join(' ')}`,
          icon: DOC_ICONS[doc.doc_type] || <FileText size={14} />,
          action: () => { onClose(); onOpenDocument(doc); },
        });
      });
    }
    if (filteredProjects.length > 0) {
      items.push({ id: 'projects-header', label: 'Projects', header: true, action: () => {} });
      filteredProjects.forEach(proj => {
        items.push({
          id: `proj-${proj}`,
          label: proj,
          icon: <FolderKanban size={14} className="text-gray-400" />,
          action: () => { onClose(); onOpenProject(proj); },
        });
      });
    }
    if (items.length === 0) {
      items = [{ id: 'no-results', label: 'No results found', header: true, action: () => {} }];
    }
  }

  const selectableItems = items.filter((item): item is Exclude<Item, { header: true }> => !('header' in item && item.header));
  const selectedItem = selectableItems[selectedIndex];

  useEffect(() => { setSelectedIndex(0); }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(prev => Math.min(prev + 1, selectableItems.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(prev => Math.max(0, prev - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (selectedItem) selectedItem.action(); }
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectableItems, selectedItem, onClose]);

  useEffect(() => {
    if (selectedItem) document.getElementById(selectedItem.id)?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, selectedItem]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 pt-[15vh]" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-xl bg-vault-panel rounded-2xl shadow-2xl border border-vault-border overflow-hidden animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-vault-border flex items-center gap-3">
          <Search size={16} className="text-gray-500 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search or type a command..."
            className="flex-1 bg-transparent outline-none text-gray-200 text-base placeholder-gray-600"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-gray-600 hover:text-gray-400 text-xs">Clear</button>
          )}
        </div>

        <div ref={listRef} className="max-h-[380px] overflow-y-auto py-2">
          {items.map((item: any) => {
            const isHeader = item.header;
            const isSelected = !isHeader && selectableItems.indexOf(item) === selectedIndex;
            if (isHeader) {
              return (
                <div key={item.id} className="px-4 pt-3 pb-1 text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                  {item.label}
                </div>
              );
            }
            return (
              <button
                key={item.id}
                id={item.id}
                onClick={() => item.action()}
                className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors rounded-lg mx-1 ${isSelected ? 'bg-vault-accent/15 text-white' : 'text-gray-300 hover:bg-vault-subtle'}`}
                style={{ width: 'calc(100% - 8px)' }}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{item.label}</div>
                  {item.subtitle && <div className="text-[11px] text-gray-600 truncate">{item.subtitle}</div>}
                </div>
                {item.hint && (
                  <span className="kbd text-[10px] flex-shrink-0">{item.hint}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-2.5 border-t border-vault-border flex items-center justify-between">
          <div className="flex items-center gap-3 text-[10px] text-gray-600">
            <span>↑↓ navigate</span>
            <span>↵ select</span>
            <span>Esc close</span>
          </div>
          <span className="kbd">⌘K</span>
        </div>
      </div>
    </div>
  );
}
