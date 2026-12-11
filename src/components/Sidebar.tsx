import { LayoutDashboard, Code, BookOpen, FolderKanban, Settings, Network, Trash2, BarChart3, BookMarked } from 'lucide-react';
import { TabType, SavedSearch } from '../types';
import { SavedViewsList } from './SavedViewsList';

interface SidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  savedSearches: SavedSearch[];
  onRenameSavedView: (id: string, newName: string) => void;
  onDeleteSavedView: (id: string) => void;
  onApplySavedView: (query: string, tab: Exclude<TabType, 'GRAPH' | 'SETTINGS'>) => void;
}

const PRIMARY_TABS: { id: TabType; label: string; icon: React.ReactNode; color?: string }[] = [
  { id: 'NOTE', label: 'Notes', icon: <LayoutDashboard size={17} />, color: 'text-vault-note' },
  { id: 'SNIPPET', label: 'Snippets', icon: <Code size={17} />, color: 'text-vault-snippet' },
  { id: 'JOURNAL', label: 'Journal', icon: <BookOpen size={17} />, color: 'text-vault-journal' },
  { id: 'PROJECT', label: 'Projects', icon: <FolderKanban size={17} /> },
];

const UTIL_TABS: { id: TabType; label: string; icon: React.ReactNode }[] = [
  { id: 'GRAPH' as TabType, label: 'Graph', icon: <Network size={17} /> },
  {id: 'ANALYTICS' as TabType, label: 'Analytics', icon: <BarChart3 size={17} /> },
  { id: 'TRASH', label: 'Trash', icon: <Trash2 size={17} /> },
  { id: 'SETTINGS', label: 'Settings', icon: <Settings size={17} /> },
];

function NavItem({ tab, isActive, onClick }: { tab: (typeof PRIMARY_TABS)[0]; isActive: boolean; onClick: () => void }) {
  return (
    <button
      key={tab.id}
      onClick={onClick}
      className={`sidebar-item ${isActive ? 'sidebar-item-active' : 'sidebar-item-inactive'}`}
    >
      <span className={isActive ? 'text-vault-accent' : (tab.color || 'text-gray-500')}>
        {tab.icon}
      </span>
      <span>{tab.label}</span>
    </button>
  );
}

export function Sidebar({
  activeTab,
  onTabChange,
  savedSearches,
  onRenameSavedView,
  onDeleteSavedView,
  onApplySavedView,
}: SidebarProps) {
  return (
    <aside className="w-56 flex-shrink-0 bg-vault-panel border-r border-vault-border flex flex-col">
      {/* Logo */}
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-2.5 mb-5 px-1">
          <div className="w-7 h-7 bg-vault-accent rounded-lg flex items-center justify-center shadow-lg shadow-vault-accent/20">
            <BookMarked size={14} className="text-white" />
          </div>
          <span className="text-gray-100 font-semibold tracking-tight">DevVault</span>
        </div>

        {/* Primary Nav */}
        <nav className="space-y-0.5">
          {PRIMARY_TABS.map(tab => (
            <NavItem key={tab.id} tab={tab} isActive={activeTab === tab.id} onClick={() => onTabChange(tab.id)} />
          ))}
        </nav>

        <div className="my-3 border-t border-vault-border" />

        {/* Utility Nav */}
        <nav className="space-y-0.5">
          {UTIL_TABS.map(tab => (
            <NavItem key={tab.id} tab={{ ...tab }} isActive={activeTab === tab.id} onClick={() => onTabChange(tab.id)} />
          ))}
        </nav>
      </div>

      {/* Saved Views */}
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <SavedViewsList
          savedSearches={savedSearches}
          onRename={onRenameSavedView}
          onDelete={onDeleteSavedView}
          onApply={onApplySavedView}
        />
      </div>

      {/* Footer hint */}
      <div className="px-4 py-2.5 border-t border-vault-border">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-gray-600">Command Palette</span>
          <span className="kbd">⌘K</span>
        </div>
      </div>
    </aside>
  );
}
