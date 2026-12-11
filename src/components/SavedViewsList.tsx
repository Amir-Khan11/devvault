import { useState } from 'react';
import { Edit2, Trash2, Bookmark, ChevronDown, ChevronRight } from 'lucide-react';
import { SavedSearch, TabType } from '../types';

interface SavedViewsListProps {
  savedSearches: SavedSearch[];
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onApply: (query: string, tab: Exclude<TabType, 'GRAPH' | 'SETTINGS'>) => void;
}

const TAB_COLORS: Record<string, string> = {
  NOTE: 'text-vault-note',
  SNIPPET: 'text-vault-snippet',
  JOURNAL: 'text-vault-journal',
  PROJECT: 'text-gray-400',
};

export function SavedViewsList({ savedSearches, onRename, onDelete, onApply }: SavedViewsListProps) {
  const [collapsed, setCollapsed] = useState(false);

  const handleRename = (id: string, currentName: string) => {
    const newName = prompt('Rename saved view:', currentName);
    if (newName && newName.trim()) onRename(id, newName.trim());
  };

  return (
    <div className="mt-2">
      <button
        onClick={() => setCollapsed(v => !v)}
        className="w-full flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold text-gray-600 uppercase tracking-widest hover:text-gray-400 transition-colors"
      >
        {collapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
        <Bookmark size={10} />
        Saved Views
        <span className="ml-auto text-gray-700 font-normal">{savedSearches.length}</span>
      </button>

      {!collapsed && (
        <div className="space-y-0.5 mt-1">
          {savedSearches.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-gray-700 italic">
              Save a search (disk icon) to pin a view here.
            </div>
          ) : (
            savedSearches.map(view => (
              <div key={view.id} className="flex items-center justify-between group rounded-lg hover:bg-vault-subtle px-2 py-1.5 mx-1">
                <button
                  onClick={() => onApply(view.query, view.tab)}
                  className="flex-1 text-left min-w-0 flex items-center gap-2"
                  title={`${view.query} (${view.tab})`}
                >
                  <span className={`text-[9px] font-bold uppercase ${TAB_COLORS[view.tab] || 'text-gray-600'}`}>{view.tab[0]}</span>
                  <span className="text-[12px] text-gray-400 hover:text-gray-200 truncate transition-colors">{view.name || view.query}</span>
                </button>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button onClick={() => handleRename(view.id, view.name || view.query)} className="text-gray-600 hover:text-gray-300 p-0.5 rounded" title="Rename">
                    <Edit2 size={11} />
                  </button>
                  <button onClick={() => onDelete(view.id)} className="text-gray-600 hover:text-red-400 p-0.5 rounded" title="Delete">
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
