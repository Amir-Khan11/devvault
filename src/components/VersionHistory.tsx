import { X, RotateCcw, Clock, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { VersionSnapshot } from '../types';

interface VersionHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  versions: VersionSnapshot[];
  onRestore: (version: VersionSnapshot) => void;
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const diffMins = Math.floor(diff / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday · ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getPreview(content: string) {
  return content.replace(/#{1,6}\s/g, '').replace(/[*_`[\]>-]/g, '').trim().slice(0, 100);
}

export function VersionHistory({ isOpen, onClose, versions, onRestore }: VersionHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  if (!isOpen) return null;

  const latestId = versions[0]?.id;

  const handleRestoreClick = (version: VersionSnapshot) => {
    setConfirmRestoreId(version.id);
  };

  const handleConfirmRestore = (version: VersionSnapshot) => {
    setConfirmRestoreId(null);
    onRestore(version);
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-vault-panel rounded-2xl w-full max-w-lg border border-vault-border shadow-2xl max-h-[80vh] flex flex-col animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-vault-border flex-shrink-0">
          <h2 className="text-sm font-semibold text-gray-100 flex items-center gap-2">
            <Clock size={15} className="text-vault-accent" /> Version History
          </h2>
          <button onClick={onClose} className="btn-ghost p-1">
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-2 px-3">
          {versions.length === 0 ? (
            <div className="text-center py-12">
              <Clock size={32} className="mx-auto text-gray-700 mb-3" />
              <div className="text-sm text-gray-500">No versions yet</div>
              <div className="text-xs text-gray-700 mt-1">Save the document to create version 1</div>
            </div>
          ) : (
            <div className="space-y-1">
              {versions.map((version) => {
                const isCurrent = version.id === latestId;
                const isExpanded = expandedId === version.id;
                const isConfirming = confirmRestoreId === version.id;
                const preview = getPreview(version.snapshot.content);

                return (
                  <div
                    key={version.id}
                    className={`rounded-xl border transition-colors ${
                      isCurrent
                        ? 'border-vault-accent/30 bg-vault-accent/5'
                        : 'border-vault-border hover:border-vault-border2'
                    }`}
                  >
                    <div className="flex items-center gap-3 px-3 py-2.5">
                      <button
                        className="flex-shrink-0 text-gray-700 hover:text-gray-400"
                        onClick={() => setExpandedId(isExpanded ? null : version.id)}
                      >
                        {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-400">v{version.version}</span>
                          {isCurrent && (
                            <span className="text-[10px] bg-vault-accent/20 text-vault-accent px-1.5 py-0.5 rounded font-medium">
                              Current
                            </span>
                          )}
                          <span className="text-[11px] text-gray-600">{formatDate(version.createdAt)}</span>
                        </div>
                        <div className="text-xs text-gray-500 truncate mt-0.5">
                          {version.snapshot.title || 'Untitled'}
                        </div>
                      </div>
                      {!isCurrent && (
                        isConfirming ? (
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <AlertTriangle size={12} className="text-amber-400" />
                            <span className="text-[10px] text-amber-400">Overwrite?</span>
                            <button
                              onClick={() => handleConfirmRestore(version)}
                              className="text-[11px] px-2 py-1 rounded bg-vault-accent/20 text-vault-accent hover:bg-vault-accent/30 border border-vault-accent/30 transition-colors"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setConfirmRestoreId(null)}
                              className="text-[11px] px-2 py-1 rounded text-gray-500 hover:text-gray-300 transition-colors"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleRestoreClick(version)}
                            className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-vault-accent/10 text-vault-accent hover:bg-vault-accent/20 border border-vault-accent/20 transition-colors flex-shrink-0"
                          >
                            <RotateCcw size={11} /> Restore
                          </button>
                        )
                      )}
                    </div>

                    {isExpanded && (
                      <div className="px-9 pb-3">
                        <div className="text-[11px] text-gray-600 bg-vault-subtle rounded-lg p-2.5 font-mono leading-relaxed">
                          {preview || '(empty)'}
                          {preview.length >= 100 && '…'}
                        </div>
                        {version.snapshot.tags.length > 0 && (
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {version.snapshot.tags.map(t => (
                              <span key={t} className="text-[10px] text-vault-accent bg-vault-accent/10 px-1.5 py-0.5 rounded">
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-vault-border text-[11px] text-gray-600">
          Restoring creates a new version — nothing is lost permanently.
        </div>
      </div>
    </div>
  );
}
