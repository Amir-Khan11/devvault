import { useState, useEffect, useRef } from 'react';
import { Search, Plus, Folder, BookOpen, Code, FileText, Save, Clock, ChevronRight, ChevronDown, X } from 'lucide-react';
import { Document, TabType } from '../types';
import { useSearch } from '../hooks/useSearch';

interface DocumentListProps {
  documents: Document[];
  activeTab: TabType;
  selectedId: string | null;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onSelectNote: (doc: Document) => void;
  onNewNote: (tab: TabType) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onTabChange: (tab: TabType) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  onSaveSearch: (query: string, tab: Exclude<TabType, 'GRAPH' | 'ANALYTICS' | 'SETTINGS'>) => void;
}

const DOC_TYPE_CONFIG = {
  NOTE: { icon: <FileText size={12} />, color: 'text-vault-note', bg: 'bg-vault-note/10' },
  SNIPPET: { icon: <Code size={12} />, color: 'text-vault-snippet', bg: 'bg-vault-snippet/10' },
  JOURNAL: { icon: <BookOpen size={12} />, color: 'text-vault-journal', bg: 'bg-vault-journal/10' },
};

function formatRelativeDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function wordCount(content: string) {
  return content.trim() ? content.trim().split(/\s+/).length : 0;
}

function DocCard({ doc, isSelected, onClick }: { doc: Document; isSelected: boolean; onClick: () => void }) {
  const cfg = DOC_TYPE_CONFIG[doc.doc_type];
  const wc = wordCount(doc.content);
  const preview = (doc.content || '').replace(/#{1,6}\s/g, '').replace(/[*_`[\]]/g, '').substring(0, 60);

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 mb-1 rounded-lg cursor-pointer transition-all duration-100 border group ${
        isSelected
          ? 'bg-vault-accent/8 border-vault-accent/40 shadow-sm'
          : 'bg-transparent border-transparent hover:bg-vault-subtle hover:border-vault-border'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className={`text-sm font-medium text-gray-100 truncate leading-snug ${isSelected ? 'text-white' : ''}`}>
          {doc.title || 'Untitled'}
        </span>
        <span className="text-[10px] text-gray-600 whitespace-nowrap pt-0.5">{formatRelativeDate(doc.updated_at)}</span>
      </div>
      {preview && (
        <div className="text-xs text-gray-500 truncate mb-2 leading-relaxed">{preview}</div>
      )}
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium ${cfg.color} ${cfg.bg}`}>
          {cfg.icon} {doc.doc_type}
        </span>
        {doc.project && (
          <span className="inline-flex items-center gap-1 text-[10px] text-gray-600 truncate">
            <Folder size={9} /> {doc.project}
          </span>
        )}
        {wc > 0 && (
          <span className="ml-auto text-[10px] text-gray-700">{wc}w</span>
        )}
      </div>
    </button>
  );
}

export function DocumentList({
  documents,
  activeTab,
  selectedId,
  searchQuery,
  setSearchQuery,
  onSelectNote,
  onNewNote,
  searchInputRef,
  onTabChange,
  recentSearches = [],
  addRecentSearch,
  onSaveSearch,
}: DocumentListProps) {
  const searchResults = useSearch(documents, searchQuery);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedRecentIndex, setSelectedRecentIndex] = useState(0);
  const [previewQuery, setPreviewQuery] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLButtonElement>(null);

  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('devvault-collapsed-projects');
    if (saved) { try { return new Set(JSON.parse(saved)); } catch (e) {} }
    return new Set();
  });

  useEffect(() => {
    localStorage.setItem('devvault-collapsed-projects', JSON.stringify(Array.from(collapsedProjects)));
  }, [collapsedProjects]);

  let filteredDocuments = searchResults;
  if (activeTab !== 'PROJECT') {
    filteredDocuments = searchResults.filter(doc => doc.doc_type === activeTab);
  }

  const groupedProjects = filteredDocuments.reduce((groups, doc) => {
    const p = doc.project || 'General';
    if (!groups[p]) groups[p] = [];
    groups[p].push(doc);
    return groups;
  }, {} as Record<string, Document[]>);

  if (activeTab === 'SETTINGS') return null;

  const showDropdown = isDropdownOpen && !searchQuery.trim() && recentSearches.length > 0;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current && !searchInputRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setPreviewQuery(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchInputRef]);

  useEffect(() => {
    if (selectedItemRef.current) selectedItemRef.current.scrollIntoView({ block: 'nearest' });
  }, [selectedRecentIndex]);

  useEffect(() => {
    if (showDropdown) { setSelectedRecentIndex(0); setPreviewQuery(null); }
    else { setPreviewQuery(null); }
  }, [showDropdown]);

  const handleSaveSearch = () => {
    if (searchQuery.trim()) onSaveSearch(searchQuery, activeTab as any);
  };

  const executeSearch = (query: string, tab?: Exclude<TabType, 'GRAPH' | 'SETTINGS'>) => {
    setSearchQuery(query);
    addRecentSearch(query);
    setIsDropdownOpen(false);
    setPreviewQuery(null);
    if (tab && activeTab !== tab) onTabChange(tab);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const dropdownLength = recentSearches.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (isDropdownOpen && dropdownLength > 0) {
        const ni = (selectedRecentIndex + 1) % dropdownLength;
        setSelectedRecentIndex(ni);
        setPreviewQuery(recentSearches[ni]);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isDropdownOpen && dropdownLength > 0) {
        const ni = (selectedRecentIndex - 1 + dropdownLength) % dropdownLength;
        setSelectedRecentIndex(ni);
        setPreviewQuery(recentSearches[ni]);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isDropdownOpen && dropdownLength > 0 && recentSearches[selectedRecentIndex]) {
        executeSearch(recentSearches[selectedRecentIndex]);
      } else if (searchQuery.trim()) {
        executeSearch(searchQuery);
      }
    } else if (e.key === 'Escape') {
      if (searchQuery) { setSearchQuery(''); setPreviewQuery(null); }
      else { setIsDropdownOpen(false); searchInputRef.current?.blur(); }
    } else {
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) setPreviewQuery(null);
    }
  };

  const displayValue = previewQuery !== null ? previewQuery : searchQuery;
  const isPreviewActive = previewQuery !== null;

  const toggleProject = (projectName: string) => {
    setCollapsedProjects(prev => {
      const n = new Set(prev);
      if (n.has(projectName)) n.delete(projectName); else n.add(projectName);
      return n;
    });
  };

  const tabLabel = activeTab === 'PROJECT' ? 'all' : activeTab.toLowerCase() + 's';

  return (
    <aside className="w-72 flex-shrink-0 border-r border-vault-border bg-vault-dark flex flex-col relative">
      {/* Search bar */}
      <div className="p-3 border-b border-vault-border">
        <div className="flex items-center gap-2 bg-vault-subtle rounded-lg px-3 py-2 border border-vault-border focus-within:border-vault-accent/50 transition-colors">
          <Search size={14} className="text-gray-500 flex-shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={`Search ${tabLabel}...`}
            className={`bg-transparent border-none outline-none text-sm w-full placeholder-gray-600 transition-all ${
              isPreviewActive ? 'text-gray-500' : 'text-gray-200'
            }`}
            value={displayValue}
            onChange={(e) => { setSearchQuery(e.target.value); setPreviewQuery(null); }}
            onKeyDown={handleSearchKeyDown}
            onFocus={() => setIsDropdownOpen(true)}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-gray-600 hover:text-gray-400 flex-shrink-0">
              <X size={13} />
            </button>
          )}
          {searchQuery.trim() && activeTab !== 'GRAPH' && (
            <button onClick={handleSaveSearch} className="text-gray-500 hover:text-vault-accent flex-shrink-0 transition-colors" title="Save as view">
              <Save size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Recent Searches Dropdown */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute top-[58px] left-3 right-3 bg-vault-panel border border-vault-border rounded-xl shadow-2xl z-50 overflow-hidden animate-slide-up"
        >
          <div className="py-2">
            <div className="text-[10px] font-bold text-gray-600 uppercase tracking-wider px-3 mb-1">Recent Searches</div>
            {recentSearches.map((q, idx) => (
              <button
                key={`recent-${idx}`}
                ref={idx === selectedRecentIndex ? selectedItemRef : null}
                onClick={() => executeSearch(q)}
                className={`w-full text-left px-3 py-1.5 text-sm flex items-center gap-2 transition-colors ${
                  idx === selectedRecentIndex ? 'bg-vault-accent/15 text-vault-accent' : 'text-gray-400 hover:bg-vault-subtle'
                }`}
              >
                <Clock size={11} className="text-gray-600" />
                <span className="truncate">{q}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* List header */}
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider">
          {filteredDocuments.length} {filteredDocuments.length === 1 ? 'item' : 'items'}
        </span>
        <button
          onClick={() => onNewNote(activeTab)}
          className="inline-flex items-center gap-1 text-[11px] text-gray-500 hover:text-vault-accent transition-colors py-0.5 px-1.5 rounded hover:bg-vault-accent/10"
          title={`New ${activeTab.toLowerCase()}`}
        >
          <Plus size={13} /> New
        </button>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {activeTab !== 'PROJECT' && filteredDocuments.map((doc) => (
          <DocCard key={doc.id} doc={doc} isSelected={selectedId === doc.id} onClick={() => onSelectNote(doc)} />
        ))}

        {activeTab === 'PROJECT' && Object.entries(groupedProjects).map(([projName, projDocs]) => {
          const isCollapsed = collapsedProjects.has(projName);
          return (
            <div key={projName} className="mb-3">
              <button
                className="w-full text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-2 py-1.5 flex items-center gap-1.5 hover:text-gray-300 transition-colors rounded hover:bg-vault-subtle"
                onClick={() => toggleProject(projName)}
              >
                {isCollapsed ? <ChevronRight size={11} /> : <ChevronDown size={11} />}
                <Folder size={11} />
                <span className="truncate">{projName}</span>
                <span className="ml-auto text-gray-700 font-normal">{projDocs.length}</span>
              </button>
              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {projDocs.map(doc => (
                    <DocCard key={doc.id} doc={doc} isSelected={selectedId === doc.id} onClick={() => onSelectNote(doc)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {filteredDocuments.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Search size={28} className="text-gray-700 mb-3" />
            {searchQuery ? (
              <>
                <div className="text-sm text-gray-500 mb-1">No results for</div>
                <div className="text-sm font-medium text-gray-400">"{searchQuery}"</div>
                <button onClick={() => setSearchQuery('')} className="mt-3 text-xs text-vault-accent hover:underline">Clear search</button>
              </>
            ) : (
              <>
                <div className="text-sm text-gray-500 mb-2">Nothing here yet</div>
                <button onClick={() => onNewNote(activeTab)} className="text-xs text-vault-accent hover:underline">Create your first {activeTab.toLowerCase()}</button>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
