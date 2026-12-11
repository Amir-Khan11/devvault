import { useState } from 'react';
import { Download, Upload, AlertCircle, Package, Keyboard, History, Tags, HardDrive, Info, Palette } from 'lucide-react';
import { AppSettings } from '../types';
import { exportVault, exportVaultAsZip, importVault, importVaultFromZip, exportAllAsMarkdown } from '../hooks/useExport';
import { useStorageQuota } from '../hooks/useStorageQuota';
import { TagManager } from './TagManager';

interface SettingsViewProps {
  appSettings: AppSettings;
  updateSetting: (key: string, value: string) => void;
  documents: any[];
  onRefresh: () => void;
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-vault-panel border border-vault-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-vault-border">
        <span className="text-vault-accent">{icon}</span>
        <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
      </div>
      <div className="px-5 py-4 space-y-4">{children}</div>
    </div>
  );
}

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm text-gray-300">{label}</div>
        {sub && <div className="text-xs text-gray-600 mt-0.5">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

const SELECT_CLS = "bg-vault-subtle border border-vault-border rounded-lg px-3 py-1.5 text-sm text-gray-200 outline-none focus:border-vault-accent/50 transition-colors";
const BTN_PRIMARY = "flex items-center justify-center gap-2 bg-vault-accent hover:bg-vault-accent/90 active:bg-vault-accent-dim text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full";
const BTN_GHOST = "flex items-center justify-center gap-2 bg-vault-subtle hover:bg-vault-border text-gray-300 hover:text-gray-100 px-4 py-2 rounded-lg text-sm transition-colors w-full cursor-pointer";

export function SettingsView({ appSettings, updateSetting, documents, onRefresh }: SettingsViewProps) {
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [includeVersions, setIncludeVersions] = useState(false);
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isImportingJson, setIsImportingJson] = useState(false);
  const { storageInfo, formatSize, refresh: refreshStorage } = useStorageQuota();

  const handleExportJSON = () => exportVault(appSettings, includeVersions).catch((e: Error) => setImportStatus({ type: 'error', message: `Export failed: ${e?.message || 'unknown error'}` }));
  const handleExportZip = () => exportVaultAsZip(appSettings).catch((e: Error) => setImportStatus({ type: 'error', message: `ZIP export failed: ${e?.message || 'unknown error'}` }));
  const handleExportMarkdown = async () => { await exportAllAsMarkdown(documents); };

  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!window.confirm('This will replace ALL existing notes, snippets, journals, templates, and settings. Are you sure?')) {
      event.target.value = '';
      return;
    }
    setIsImportingJson(true); setImportStatus(null);
    importVault(file,
      () => { setImportStatus({ type: 'success', message: 'Restored! Reloading...' }); setTimeout(() => window.location.reload(), 1500); },
      (msg) => { setImportStatus({ type: 'error', message: msg }); }
    ).finally(() => setIsImportingJson(false));
    event.target.value = '';
  };

  const handleImportZip = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!window.confirm('This will replace ALL existing notes, snippets, journals, templates, and settings. Are you sure?')) {
      event.target.value = '';
      return;
    }
    setIsImporting(true); setImportStatus(null);
    importVaultFromZip(file, () => {})
      .then(() => { setImportStatus({ type: 'success', message: 'ZIP restored! Reloading...' }); setTimeout(() => window.location.reload(), 1500); })
      .catch((err: Error) => { setImportStatus({ type: 'error', message: err.message }); })
      .finally(() => setIsImporting(false));
    event.target.value = '';
  };

  const pct = Math.min(storageInfo.percentage, 100);
  const storageColor = pct > 80 ? 'bg-red-400' : pct > 60 ? 'bg-amber-400' : 'bg-vault-accent';

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-vault-dark">
      <div className="max-w-xl mx-auto space-y-5">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Preferences, backup & system info</p>
        </div>

        {/* Editor Appearance */}
        <Section title="Editor Appearance" icon={<Palette size={15} />}>
          <Row label="Font Size">
            <select value={appSettings.fontSize} onChange={(e) => updateSetting('fontSize', e.target.value)} className={SELECT_CLS}>
              <option value="12px">12px</option>
              <option value="14px">14px</option>
              <option value="16px">16px</option>
              <option value="18px">18px</option>
              <option value="20px">20px</option>
            </select>
          </Row>
          <Row label="Typography">
            <select value={appSettings.fontFamily} onChange={(e) => updateSetting('fontFamily', e.target.value)} className={SELECT_CLS}>
              <option value="font-sans">Sans-serif</option>
              <option value="font-mono">Monospace</option>
              <option value="font-serif">Serif</option>
            </select>
          </Row>
        </Section>

        {/* Storage */}
        <Section title="Storage" icon={<HardDrive size={15} />}>
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Attachments</span>
              <span>{formatSize(storageInfo.used)} / {formatSize(storageInfo.quota)}</span>
            </div>
            <div className="w-full bg-vault-subtle rounded-full h-2 overflow-hidden">
              <div className={`${storageColor} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
            </div>
            {pct > 80 && (
              <div className="text-xs text-amber-400 flex items-center gap-1.5 bg-amber-400/5 border border-amber-400/20 rounded-lg px-3 py-2">
                <AlertCircle size={12} /> Storage nearly full — consider removing unused attachments.
              </div>
            )}
            <button onClick={refreshStorage} className="text-xs text-vault-accent hover:underline">Refresh usage</button>
          </div>
        </Section>

        {/* Tags */}
        <Section title="Tag Management" icon={<Tags size={15} />}>
          <button onClick={() => setIsTagManagerOpen(true)} className={BTN_GHOST}>
            <Tags size={15} /> Manage Tags (Rename, Merge, Delete)
          </button>
        </Section>

        {/* Backup */}
        <Section title="Backup & Restore" icon={<Download size={15} />}>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox" id="includeVersions"
              checked={includeVersions}
              onChange={(e) => setIncludeVersions(e.target.checked)}
              className="rounded bg-vault-dark border-vault-border accent-vault-accent"
            />
            <label htmlFor="includeVersions" className="text-xs text-gray-400 flex items-center gap-1 cursor-pointer select-none">
              <History size={12} /> Include version history in JSON export
            </label>
          </div>

          <div className="space-y-2">
            <button onClick={handleExportJSON} className={BTN_PRIMARY}>
              <Download size={15} /> Export JSON backup
            </button>
            <button onClick={handleExportZip} className={BTN_PRIMARY}>
              <Download size={15} /> Export full ZIP (with attachments)
            </button>
            <button onClick={handleExportMarkdown} className={BTN_GHOST}>
              <Package size={15} /> Export all as Markdown (ZIP)
            </button>

            <div className="border-t border-vault-border my-3" />

            <label className={`${BTN_GHOST} ${isImportingJson ? 'opacity-50 pointer-events-none' : ''}`}>
              <Upload size={15} /> Restore from JSON backup
              <input type="file" accept=".json" onChange={handleImportJson} disabled={isImportingJson} className="hidden" />
            </label>
            <label className={`${BTN_GHOST} ${isImporting ? 'opacity-50 pointer-events-none' : ''}`}>
              <Upload size={15} /> Restore from ZIP backup
              <input type="file" accept=".zip" onChange={handleImportZip} disabled={isImporting} className="hidden" />
            </label>

            {importStatus && (
              <div className={`flex items-center gap-2 text-xs p-3 rounded-lg border ${
                importStatus.type === 'success'
                  ? 'bg-green-900/20 text-green-400 border-green-400/20'
                  : 'bg-red-900/20 text-red-400 border-red-400/20'
              }`}>
                <AlertCircle size={13} />
                <span>{importStatus.message}</span>
              </div>
            )}
          </div>
        </Section>

        {/* Keyboard Shortcuts */}
        <Section title="Keyboard Shortcuts" icon={<Keyboard size={15} />}>
          <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {[
              ['Ctrl+N', 'New document'],
              ['Ctrl+S', 'Save'],
              ['Ctrl+K', 'Command palette'],
              ['Ctrl+E', 'Toggle preview'],
              ['Ctrl+Shift+H', 'Shortcuts help'],
              ['/', 'Focus search'],
              ['Esc', 'Close / dismiss'],
            ].map(([key, desc]) => (
              <>
                <span key={`k-${key}`} className="kbd w-fit">{key}</span>
                <span key={`d-${key}`} className="text-gray-500 text-xs self-center">{desc}</span>
              </>
            ))}
          </div>
        </Section>

        {/* System Info */}
        <Section title="System Info" icon={<Info size={15} />}>
          <div className="text-xs text-gray-600 space-y-1.5">
            <div className="flex justify-between"><span>Version</span><span className="text-gray-500">1.0.0 (PWA)</span></div>
            <div className="flex justify-between"><span>Storage engine</span><span className="text-gray-500">IndexedDB (localforage)</span></div>
            <div className="flex justify-between"><span>Documents</span><span className="text-gray-500">{documents.length}</span></div>
          </div>
        </Section>
      </div>

      <TagManager isOpen={isTagManagerOpen} onClose={() => setIsTagManagerOpen(false)} onRefresh={onRefresh} />
    </div>
  );
}
