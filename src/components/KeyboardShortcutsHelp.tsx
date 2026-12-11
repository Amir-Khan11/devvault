import { X, Keyboard } from 'lucide-react';

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { group: 'Global', items: [
    { keys: ['Ctrl', 'K'], label: 'Open Command Palette' },
    { keys: ['Ctrl', 'Shift', 'H'], label: 'Keyboard shortcuts' },
    { keys: ['/'], label: 'Focus search' },
  ]},
  { group: 'Document', items: [
    { keys: ['Ctrl', 'N'], label: 'New document' },
    { keys: ['Ctrl', 'S'], label: 'Save document' },
    { keys: ['Ctrl', 'E'], label: 'Toggle Edit / Preview' },
    { keys: ['Alt', 'H'], label: 'Version history' },
    { keys: ['Alt', 'D'], label: 'Delete document' },
  ]},
  { group: 'Editor', items: [
    { keys: ['Tab'], label: 'Indent (2 spaces)' },
    { keys: ['Esc'], label: 'Close modal / blur input' },
  ]},
  { group: 'Search', items: [
    { keys: ['↑', '↓'], label: 'Browse recent searches' },
    { keys: ['Enter'], label: 'Execute search' },
    { keys: ['Esc'], label: 'Clear & dismiss' },
  ]},
];

export function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-vault-panel rounded-2xl w-full max-w-lg border border-vault-border shadow-2xl animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-vault-border">
          <h2 className="text-sm font-semibold text-gray-100 flex items-center gap-2">
            <Keyboard size={16} className="text-vault-accent" /> Keyboard Shortcuts
          </h2>
          <button onClick={onClose} className="btn-ghost p-1">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-2 gap-6">
          {SHORTCUTS.map(group => (
            <div key={group.group}>
              <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-3">{group.group}</div>
              <div className="space-y-2">
                {group.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                      {item.keys.map((k, ki) => (
                        <span key={ki} className="kbd">{k}</span>
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 text-right">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-vault-border text-xs text-gray-600 text-center">
          Press <span className="kbd">Esc</span> to close
        </div>
      </div>
    </div>
  );
}
