import { useState, useEffect, useRef, useCallback } from 'react';
import { Save, Eye, Trash2, Copy, Hash, Folder, Download, History, AlignLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { AppSettings, TabType, Document } from '../types';
import { LinkedDocuments } from './LinkedDocuments';
import { LinkModal } from './LinkModal';
import { Backlinks } from './Backlinks';
import { RelatedNotes } from './RelatedNotes';
import { useAllTags } from '../hooks/useAllTags';
import { useVersions } from '../hooks/useVersions';
import { VersionHistory } from './VersionHistory';
import { useAttachments } from '../hooks/useAttachments';
import { useStorageQuota } from '../hooks/useStorageQuota';
import { AttachmentList } from './AttachmentList';
import { AttachmentUploader } from './AttachmentUploader';

interface EditorPaneProps {
  title: string;
  setTitle: (val: string) => void;
  content: string;
  setContent: (val: string) => void;
  tags: string[];
  setTags: (val: string[]) => void;
  project: string;
  setProject: (val: string) => void;
  connections: string[];
  setConnections: (val: string[]) => void;
  documents: Document[];
  isPreview: boolean;
  setIsPreview: (val: boolean) => void;
  selectedId: string | null;
  activeTab: TabType;
  appSettings: AppSettings;
  onSave: () => void;
  onDelete: () => void;
  onCopyCode: () => void;
  onExport: () => void;
  onSelectNote: (doc: Document) => void;
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function readTime(text: string) {
  const wpm = 200;
  const mins = Math.ceil(wordCount(text) / wpm);
  return mins < 1 ? '<1 min' : `${mins} min`;
}

export function EditorPane({
  title, setTitle,
  content, setContent,
  tags, setTags,
  project, setProject,
  connections, setConnections,
  documents,
  isPreview, setIsPreview,
  selectedId,
  activeTab,
  appSettings,
  onSave,
  onDelete,
  onCopyCode,
  onExport,
  onSelectNote,
}: EditorPaneProps) {
  const [tagInputValue, setTagInputValue] = useState(() =>
    Array.isArray(tags) ? tags.join(', ') : ''
  );
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const allTags = useAllTags(documents);

  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const { versions, restoreVersion, refresh: refreshVersions } = useVersions(selectedId);
  const { attachments, uploadAttachment, deleteAttachment, downloadAttachment } = useAttachments(selectedId);
  const { storageInfo } = useStorageQuota();

  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [hasUnsaved, setHasUnsaved] = useState(false);

  useEffect(() => {
    setTagInputValue(Array.isArray(tags) ? tags.join(', ') : '');
  }, [tags]);

  useEffect(() => {
    if (selectedId) { refreshVersions(); setHasUnsaved(false); }
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) setHasUnsaved(true);
  }, [title, content, tags, project]);

  // Tab key inserts spaces in textarea
  const handleTextareaKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newVal = content.substring(0, start) + '  ' + content.substring(end);
      setContent(newVal);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  }, [content, setContent]);

  const getCurrentPartial = (value: string): string => {
    const parts = value.split(',');
    return parts[parts.length - 1].trim();
  };

  useEffect(() => {
    const partial = getCurrentPartial(tagInputValue);
    if (partial.length > 0 && allTags.length > 0) {
      const existing = new Set(tags.map(t => t.toLowerCase()));
      const filtered = allTags
        .filter(tag => !existing.has(tag.toLowerCase()) && tag.toLowerCase().startsWith(partial.toLowerCase()))
        .slice(0, 8);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setSelectedSuggestionIndex(0);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  }, [tagInputValue, allTags, tags]);

  const applySuggestion = (suggestion: string) => {
    const existing = new Set(tags.map(t => t.toLowerCase()));
    if (existing.has(suggestion.toLowerCase())) { setShowSuggestions(false); return; }
    const parts = tagInputValue.split(',');
    parts[parts.length - 1] = suggestion;
    const newValue = parts.join(', ');
    setTagInputValue(newValue);
    const newTags = newValue.split(',').map(t => t.trim()).filter(t => t !== '');
    setTags(newTags);
    setShowSuggestions(false);
    tagInputRef.current?.focus();
  };

  const commitTagInput = () => {
    const newTags = tagInputValue.split(',').map(t => t.trim()).filter(t => t !== '');
    setTags(newTags);
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedSuggestionIndex(prev => Math.min(prev + 1, suggestions.length - 1)); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedSuggestionIndex(prev => Math.max(prev - 1, 0)); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (suggestions[selectedSuggestionIndex]) { applySuggestion(suggestions[selectedSuggestionIndex]); return; } }
      if (e.key === 'Escape') { setShowSuggestions(false); return; }
    }
    if (e.key === 'Enter') { e.preventDefault(); commitTagInput(); tagInputRef.current?.blur(); }
  };

  const handleTagInputBlur = () => {
    setTimeout(() => { setShowSuggestions(false); commitTagInput(); }, 150);
  };

  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const currentDocument = documents.find(doc => doc.id === selectedId);
  const isSnippet = (currentDocument?.doc_type ?? activeTab) === 'SNIPPET';

  const handleAddLink = (targetId: string) => {
    if (!connections.includes(targetId)) setConnections([...connections, targetId]);
  };
  const handleRemoveLink = (targetId: string) => {
    setConnections(connections.filter(id => id !== targetId));
  };


  const handleRestoreVersion = async (version: any) => {
    const restoredDoc = await restoreVersion(version);
    if (restoredDoc) {
      setTitle(restoredDoc.title);
      setContent(restoredDoc.content);
      setTags(restoredDoc.tags);
      setProject(restoredDoc.project);
      setConnections(restoredDoc.connections);
      setIsVersionHistoryOpen(false);
      refreshVersions();
    }
  };

  const handleSaveWithTimestamp = () => {
    onSave();
    setLastSavedAt(new Date());
    setHasUnsaved(false);
  };

  const wc = wordCount(content);

  const DOC_TYPE_COLOR = { NOTE: 'text-vault-note', SNIPPET: 'text-vault-snippet', JOURNAL: 'text-vault-journal', PROJECT: 'text-gray-400', GRAPH: 'text-gray-400', ANALYTICS: 'text-gray-400', TRASH: 'text-gray-400', SETTINGS: 'text-gray-400' };

  return (
    <main className="flex-1 bg-vault-dark relative flex flex-col min-w-0">
      {/* Toolbar */}
      <header className="h-12 border-b border-vault-border flex items-center justify-between px-4 bg-vault-panel/40 flex-shrink-0">
        <div className="flex items-center gap-3 text-[11px] text-gray-600">
          {selectedId && (
            <>
              <span className={`font-semibold uppercase tracking-wider text-[10px] ${DOC_TYPE_COLOR[activeTab]}`}>{activeTab}</span>
              <span className="text-gray-700">·</span>
              <span>{wc.toLocaleString()} words</span>
              <span className="text-gray-700">·</span>
              <span>{readTime(content)} read</span>
              {lastSavedAt && !hasUnsaved && (
                <>
                  <span className="text-gray-700">·</span>
                  <span className="text-green-600">Saved {lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </>
              )}
              {hasUnsaved && (
                <>
                  <span className="text-gray-700">·</span>
                  <span className="text-amber-600/80">Unsaved changes</span>
                </>
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          {isSnippet && selectedId && (
            <button onClick={onCopyCode} className="btn-ghost text-xs" title="Copy code">
              <Copy size={14} /> Copy
            </button>
          )}
          {selectedId && (
            <>
              <button onClick={onExport} className="btn-ghost text-xs" title="Export as JSON">
                <Download size={14} />
              </button>
              <button onClick={() => setIsVersionHistoryOpen(true)} className="btn-ghost" title="Version History (Alt+H)">
                <History size={14} />
              </button>
              <button onClick={onDelete} className="btn-ghost hover:text-red-400 hover:bg-red-400/10" title="Delete (Alt+D)">
                <Trash2 size={14} />
              </button>
            </>
          )}

          {/* Edit/Preview toggle */}
          <div className="flex bg-vault-subtle rounded-lg p-0.5 mx-1 border border-vault-border">
            <button
              onClick={() => setIsPreview(false)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${!isPreview ? 'bg-vault-panel text-gray-200 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <AlignLeft size={12} /> Edit
            </button>
            <button
              onClick={() => setIsPreview(true)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${isPreview ? 'bg-vault-panel text-gray-200 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Eye size={12} /> Preview
            </button>
          </div>

          <button
            onClick={handleSaveWithTimestamp}
            className="btn-primary text-xs py-1 px-3"
            title="Save (Ctrl+S)"
          >
            <Save size={13} /> {selectedId ? 'Save' : 'Create'}
          </button>
        </div>
      </header>

      {/* Editor body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto w-full px-12 pt-10 pb-32">
          {/* Title */}
          <input
            className="text-[2rem] font-bold mb-3 text-gray-50 bg-transparent outline-none w-full placeholder-gray-700 leading-tight"
            placeholder="Untitled"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          {/* Metadata row */}
          <div className="relative mb-8">
            <div className="flex items-center gap-0 border border-vault-border rounded-lg overflow-hidden bg-vault-panel/30 mb-0">
              <div className="flex items-center gap-2 flex-1 px-3 py-2 border-r border-vault-border">
                <Hash size={13} className="text-vault-accent flex-shrink-0" />
                <input
                  ref={tagInputRef}
                  className="bg-transparent border-none outline-none text-xs w-full text-vault-accent/90 placeholder-gray-600"
                  placeholder="Add tags (comma separated)"
                  value={tagInputValue}
                  onChange={(e) => setTagInputValue(e.target.value)}
                  onBlur={handleTagInputBlur}
                  onKeyDown={handleTagInputKeyDown}
                />
              </div>
              <div className="flex items-center gap-2 px-3 py-2" style={{ minWidth: '160px' }}>
                <Folder size={13} className="text-gray-500 flex-shrink-0" />
                <input
                  className="bg-transparent border-none outline-none text-xs w-full text-gray-400 placeholder-gray-600"
                  placeholder="Project"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                />
              </div>
            </div>

            {/* Tag suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 w-56 bg-vault-panel border border-vault-border rounded-xl shadow-2xl overflow-hidden animate-slide-up" style={{ top: '100%', left: '2rem', marginTop: '4px' }}>
                {suggestions.map((suggestion, idx) => (
                  <button
                    key={suggestion}
                    className={`block w-full text-left px-3 py-2 text-xs transition-colors ${idx === selectedSuggestionIndex ? 'bg-vault-accent/20 text-vault-accent' : 'text-gray-400 hover:bg-vault-subtle'}`}
                    onMouseDown={(e) => { e.preventDefault(); applySuggestion(suggestion); }}
                  >
                    #{suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Editor / Preview */}
          {!isPreview ? (
            <textarea
              ref={textareaRef}
              className={`text-gray-300 leading-[1.8] bg-transparent outline-none w-full resize-none min-h-[60vh] ${appSettings.fontFamily}`}
              style={{ fontSize: appSettings.fontSize }}
              placeholder={isSnippet ? '// Paste your snippet here...' : 'Start writing in Markdown...'}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
            />
          ) : (
            <div className="pb-20 markdown-body">
              <ReactMarkdown
                components={{
                  code({ inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <div className="rounded-xl overflow-hidden my-4 border border-vault-border">
                        <div className="bg-vault-panel px-4 py-1.5 text-[10px] text-gray-500 font-mono border-b border-vault-border flex items-center justify-between">
                          <span>{match[1]}</span>
                        </div>
                        <SyntaxHighlighter style={vscDarkPlus as any} language={match[1]} PreTag="div" customStyle={{ margin: 0, background: '#0d0d0d', padding: '1rem' }}>
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      </div>
                    ) : (
                      <code className="bg-vault-border/50 text-vault-accent px-1.5 py-0.5 rounded text-[0.85em] font-mono" {...props}>
                        {children}
                      </code>
                    );
                  },
                  h1: ({ node, ...props }) => <h1 className="text-3xl font-bold mt-10 mb-4 text-gray-50 border-b border-vault-border pb-3" {...props} />,
                  h2: ({ node, ...props }) => <h2 className="text-2xl font-bold mt-8 mb-3 text-gray-100" {...props} />,
                  h3: ({ node, ...props }) => <h3 className="text-xl font-semibold mt-6 mb-2 text-gray-200" {...props} />,
                  p: ({ node, ...props }) => <p className={`mb-4 text-gray-300 leading-[1.85] ${appSettings.fontFamily}`} style={{ fontSize: appSettings.fontSize }} {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-6 mb-4 text-gray-300 space-y-1" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-6 mb-4 text-gray-300 space-y-1" {...props} />,
                  a: ({ node, ...props }) => <a className="text-vault-accent hover:underline cursor-pointer" {...props} />,
                  blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-vault-accent pl-4 italic text-gray-400 bg-vault-accent/5 py-2 mb-4 rounded-r" {...props} />,
                  table: ({ node, ...props }) => <div className="overflow-x-auto mb-4"><table className="w-full text-sm border-collapse" {...props} /></div>,
                  th: ({ node, ...props }) => <th className="border border-vault-border px-3 py-2 text-left text-gray-300 bg-vault-subtle font-medium" {...props} />,
                  td: ({ node, ...props }) => <td className="border border-vault-border px-3 py-2 text-gray-400" {...props} />,
                  hr: () => <hr className="border-vault-border my-8" />,
                }}
              >
                {content || '*No content yet. Switch to Edit mode to start writing.*'}
              </ReactMarkdown>
            </div>
          )}

          {/* Linked docs / backlinks / related / attachments */}
          <div className="mt-12 space-y-6 border-t border-vault-border pt-8">
            <LinkedDocuments
              currentDocId={selectedId}
              connections={connections}
              documents={documents}
              onRemoveLink={handleRemoveLink}
              onOpenModal={() => setIsLinkModalOpen(true)}
            />
            <Backlinks currentDocId={selectedId} documents={documents} onSelectNote={onSelectNote} />
            <RelatedNotes currentDocId={selectedId} documents={documents} onSelectNote={onSelectNote} currentDoc={currentDocument} />
            <AttachmentList attachments={attachments} onDownload={downloadAttachment} onDelete={deleteAttachment} />
            <AttachmentUploader onUpload={async (file) => { await uploadAttachment(file); }} quotaPercentage={storageInfo.percentage} disabled={!selectedId} />
          </div>
        </div>
      </div>

      <LinkModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        documents={documents}
        currentDocId={selectedId}
        existingConnections={connections}
        onSelect={handleAddLink}
      />

      <VersionHistory
        isOpen={isVersionHistoryOpen}
        onClose={() => setIsVersionHistoryOpen(false)}
        versions={versions}
        onRestore={handleRestoreVersion}
      />
    </main>
  );
}
