import { useState, useEffect, useRef } from 'react';
import { TabType, AppSettings, Document, Template } from './types';
import { Sidebar } from './components/Sidebar';
import { SettingsView } from './components/SettingsView';
import { DocumentList } from './components/DocumentList';
import { useDocuments } from './hooks/useDocuments';
import { EditorPane } from './components/EditorPane';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useRecentItems } from './hooks/useRecentItems';
import { useTemplates } from './hooks/useTemplates';
import { useSavedSearches } from './hooks/useSavedSearches';
import { CommandPalette } from './components/CommandPalette';
import { TrashView } from './components/TrashView';
import { TemplatePicker } from './components/TemplatePicker';
import { TemplateManager } from './components/TemplateManager';
import { DashboardView } from './components/DashboardView';
import { ToastProvider, useToastContext } from './contexts/ToastContext';
import { KeyboardShortcutsHelp } from './components/KeyboardShortcutsHelp';
import { usePWAUpdate } from './hooks/usePWAUpdate';


// Helper to replace placeholders in template content
const replacePlaceholders = (content: string, project?: string): string => {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toLocaleTimeString();
  let result = content.replace(/\{\{date\}\}/g, dateStr);
  result = result.replace(/\{\{time\}\}/g, timeStr);
  if (project) {
    result = result.replace(/\{\{project\}\}/g, project);
  }
  return result;
};

// Inner App component that uses toast context
function AppContent() {
  const { addToast } = useToastContext();
  usePWAUpdate(); // PWA update notification

  const [activeTab, setActiveTab] = useState<TabType>('NOTE');
  const [searchQuery, setSearchQuery] = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('devvault-settings');
    return saved ? JSON.parse(saved) : { fontSize: '14px', fontFamily: 'font-mono' };
  });

  const {
    documents,
    trashedDocuments,
    selectedId,
    title, setTitle,
    content, setContent,
    tags, setTags,
    connections, setConnections,
    project, setProject,
    handleSelectNote,
    handleNewNote,
    handleSave: handleSaveOriginal,
    handleDelete,
    handleRestore,
    handlePermanentDelete,
    handleCopyCode,
    handleExport,
    fetchDocuments,
  } = useDocuments(activeTab);

  const { recentDocuments, recentSearches, addRecentDocument, addRecentSearch, refresh } = useRecentItems();
  const { templates, addTemplate, editTemplate, removeTemplate } = useTemplates();
  const { savedSearches, addSavedSearch, updateSavedSearch, removeSavedSearch } = useSavedSearches();

  // Loading states



  // Wrapped save with toast and loading
  const handleSave = async () => {

    try {
      await handleSaveOriginal();
      addToast('Document saved successfully', 'success');
    } catch (error: any) {
      addToast(`Save failed: ${error.message || 'Unknown error'}`, 'error');
    } finally {

    }
  };

  // Wrapped delete with toast
  const handleDeleteWithToast = async () => {

    try {
      await handleDelete();
      addToast('Document moved to trash', 'success');
    } catch (error: any) {
      addToast(`Delete failed: ${error.message || 'Unknown error'}`, 'error');
    } finally {

    }
  };

  const handleRestoreWithToast = async (id: string) => {
    try {
      await handleRestore(id);
      addToast('Document restored', 'success');
    } catch (error: any) {
      addToast(`Restore failed: ${error.message}`, 'error');
    }
  };

  const handlePermanentDeleteWithToast = async (id: string) => {
    try {
      await handlePermanentDelete(id);
      addToast('Document permanently deleted', 'success');
    } catch (error: any) {
      addToast(`Permanent delete failed: ${error.message}`, 'error');
    }
  };

  // Template picker state
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [templatePickerDocType, setTemplatePickerDocType] = useState<'NOTE' | 'SNIPPET' | 'JOURNAL'>('NOTE');
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);

  const handleSelectNoteWithRecent = (doc: Document) => {
    addRecentDocument(doc.id, doc.title, doc.doc_type);
    handleSelectNote(doc);
  };

  const handlePermanentDeleteAndRefresh = async (id: string) => {
    await handlePermanentDeleteWithToast(id);
    refresh();
  };

  // New document from template flow
  const openTemplatePicker = (docType: 'NOTE' | 'SNIPPET' | 'JOURNAL') => {
    setTemplatePickerDocType(docType);
    setTemplatePickerOpen(true);
  };

  const handleSelectTemplate = (template: Template | null) => {
    if (!template) {
      handleNewNote(templatePickerDocType);
      setActiveTab(templatePickerDocType);
    } else {
      handleNewNote(template.doc_type);
      setTitle(template.name);
      setContent(replacePlaceholders(template.content, template.project));
      setTags([...template.tags]);
      setProject(template.project);
      setActiveTab(template.doc_type);
      setIsPreview(false);
    }
    setTemplatePickerOpen(false);
  };





  const handleNewBlankNote = () => {
    handleNewNote('NOTE');
    setActiveTab('NOTE');
  };
  const handleNewBlankSnippet = () => {
    handleNewNote('SNIPPET');
    setActiveTab('SNIPPET');
  };
  const handleNewBlankJournal = () => {
    handleNewNote('JOURNAL');
    setActiveTab('JOURNAL');
  };

  const handleOpenGraph = () => setActiveTab('GRAPH');
  const handleOpenAnalytics = () => setActiveTab('ANALYTICS');
  const handleOpenSettings = () => setActiveTab('SETTINGS');
  const handleFocusSearch = () => {
    setIsPaletteOpen(false);
    if (activeTab === 'SETTINGS' || activeTab === 'GRAPH') {
      setActiveTab('NOTE');
      setTimeout(() => searchInputRef.current?.focus(), 100);
    } else {
      searchInputRef.current?.focus();
    }
  };
  const handleOpenProject = (projectName: string) => {
    setActiveTab('PROJECT');
    setSearchQuery(projectName);
  };
  const handleSetSearchQuery = (query: string) => setSearchQuery(query);
  const togglePalette = () => setIsPaletteOpen(prev => !prev);
  const toggleHelpModal = () => setIsHelpModalOpen(prev => !prev);

  useKeyboardShortcuts({
    onNewNote: handleNewBlankNote,
    onSave: handleSave,
    onTogglePreview: () => setIsPreview(prev => !prev),
    onFocusSearch: handleFocusSearch,
    onTogglePalette: togglePalette,
    onToggleHelpModal: toggleHelpModal,
    isPaletteOpen,
  });

  useEffect(() => {
    localStorage.setItem('devvault-settings', JSON.stringify(appSettings));
  }, [appSettings]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    // Do NOT call handleNewNote here — switching tabs should not clear the editor
  };

  const updateSetting = (key: string, value: string) => {
    setAppSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSelectDocument = (doc: Document) => {
    if (activeTab === 'GRAPH') setActiveTab('NOTE');
    handleSelectNoteWithRecent(doc);
  };

  const uniqueProjects = [...new Set(documents.map(doc => doc.project || 'General'))];

  return (
    <div className="flex h-screen w-screen bg-vault-dark text-gray-200 overflow-hidden font-sans">
      <Sidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        savedSearches={savedSearches}
        onRenameSavedView={updateSavedSearch}
        onDeleteSavedView={removeSavedSearch}
        onApplySavedView={(query, tab) => {
          setSearchQuery(query);
          if (activeTab !== tab) setActiveTab(tab);
          searchInputRef.current?.focus();
        }}
      />

      {activeTab === 'SETTINGS' ? (
        <SettingsView
          appSettings={appSettings}
          updateSetting={updateSetting}
          documents={documents}
          onRefresh={fetchDocuments}
        />
      ) : activeTab === 'GRAPH' ? (
        <ErrorBoundary componentName="Knowledge Graph">
          <KnowledgeGraph documents={documents} onSelectNode={handleSelectDocument} />
        </ErrorBoundary>
      ) : activeTab === 'TRASH' ? (
        <TrashView
          trashedDocuments={trashedDocuments}
          onRestore={handleRestoreWithToast}
          onPermanentDelete={handlePermanentDeleteAndRefresh}
        />
      ) : activeTab === 'ANALYTICS' ? (
        <DashboardView documents={documents} />
      ) : (
        <>
          <ErrorBoundary componentName="Document List">
            <DocumentList
              documents={documents}
              activeTab={activeTab}
              selectedId={selectedId}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onSelectNote={handleSelectNoteWithRecent}
              onNewNote={handleNewNote}
              searchInputRef={searchInputRef}
              onTabChange={handleTabChange}
              recentSearches={recentSearches}
              addRecentSearch={addRecentSearch}
              onSaveSearch={(query, tab) => {
                        addSavedSearch(query, tab);
                        addToast(`Search "${query}" saved as view`, 'success');
            }}
            />
          </ErrorBoundary>
          <ErrorBoundary componentName="Editor">
            <EditorPane
              title={title}
              setTitle={setTitle}
              content={content}
              setContent={setContent}
              tags={tags}
              setTags={setTags}
              project={project}
              setProject={setProject}
              connections={connections}
              setConnections={setConnections}
              documents={documents}
              isPreview={isPreview}
              setIsPreview={setIsPreview}
              selectedId={selectedId}
              activeTab={activeTab}
              appSettings={appSettings}
              onSave={handleSave}
              onDelete={handleDeleteWithToast}
              onCopyCode={handleCopyCode}
              onExport={handleExport}
              onSelectNote={handleSelectNoteWithRecent}
            />
          </ErrorBoundary>
        </>
      )}

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        documents={documents}
        projects={uniqueProjects}
        recentDocuments={recentDocuments}
        recentSearches={recentSearches}
        onNewNote={handleNewBlankNote}
        onNewSnippet={handleNewBlankSnippet}
        onNewJournal={handleNewBlankJournal}
        onNewNoteFromTemplate={() => openTemplatePicker('NOTE')}
        onNewSnippetFromTemplate={() => openTemplatePicker('SNIPPET')}
        onNewJournalFromTemplate={() => openTemplatePicker('JOURNAL')}
        onOpenGraph={handleOpenGraph}
        onOpenAnalytics={handleOpenAnalytics}
        onOpenSettings={handleOpenSettings}
        onFocusSearch={handleFocusSearch}
        onOpenDocument={handleSelectDocument}
        onOpenProject={handleOpenProject}
        onSetSearchQuery={handleSetSearchQuery}
      />

      <TemplatePicker
        isOpen={templatePickerOpen}
        onClose={() => setTemplatePickerOpen(false)}
        templates={templates}
        docType={templatePickerDocType}
        onSelectTemplate={handleSelectTemplate}
        onManageTemplates={() => {
          setTemplatePickerOpen(false);
          setTemplateManagerOpen(true);
        }}
      />

      <TemplateManager
        isOpen={templateManagerOpen}
        onClose={() => setTemplateManagerOpen(false)}
        templates={templates}
        onAdd={addTemplate}
        onEdit={editTemplate}
        onDelete={removeTemplate}
      />

      <KeyboardShortcutsHelp isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />
    </div>
  );
}

// Wrap the entire app with ToastProvider
export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}