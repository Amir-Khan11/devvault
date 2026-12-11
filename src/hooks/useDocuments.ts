import { softDeleteAttachmentsForDocument, restoreAttachmentsForDocument, permanentlyDeleteAttachmentsForDocument } from '../db';
import { useState, useEffect, useMemo } from 'react';
import { getDocuments, createDocument, updateDocument, softDeleteDocument, restoreDocument, permanentDeleteDocument, saveVersion } from '../db';
import { Document } from '../types';

export function useDocuments(activeTab: string) {
  const [allDocuments, setAllDocuments] = useState<Document[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [project, setProject] = useState('General');
  const [connections, setConnections] = useState<string[]>([]);

  const documents = useMemo(() => allDocuments.filter(doc => !doc.deleted), [allDocuments]);
  const trashedDocuments = useMemo(() => allDocuments.filter(doc => doc.deleted), [allDocuments]);

  const fetchDocuments = async () => {
    try {
      const docs = await getDocuments();
      const docsWithDefaults = docs.map(doc => ({
        ...doc,
        connections: doc.connections || [],
        deleted: doc.deleted ?? false,
        deleted_at: doc.deleted_at ?? null,
      }));
      setAllDocuments(docsWithDefaults);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleSelectNote = (doc: Document) => {
    setSelectedId(doc.id);
    setTitle(doc.title);
    setContent(doc.content);
    setTags(Array.isArray(doc.tags) ? doc.tags : []);
    setProject(doc.project || 'General');
    setConnections(doc.connections || []);
  };

  const handleNewNote = (targetTab = activeTab) => {
    if (targetTab === 'SETTINGS' || targetTab === 'GRAPH' || targetTab === 'ANALYTICS' || targetTab === 'TRASH') return;
    setSelectedId(null);
    setTags([]);
    setProject('General');
    setConnections([]);
    if (targetTab === 'JOURNAL') {
      const today = new Date().toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
      });
      setTitle(`Daily Log: ${today}`);
      setContent('### Yesterday\n- \n\n### Today\n- \n\n### Blockers\n- None');
    } else {
      setTitle('');
      setContent('');
    }
  };

  const extractWikiLinks = (text: string): string[] => {
    const regex = /\[\[(.*?)\]\]/g;
    const titles = new Set<string>();
    for (const match of text.matchAll(regex)) {
      const t = match[1].trim();
      if (t) titles.add(t);
    }
    return Array.from(titles);
  };

  const findDocumentByTitle = (docTitle: string, currentDocId: string | null): Document | undefined => {
    const normalized = docTitle.trim().toLowerCase();
    return documents.find(doc =>
      doc.id !== currentDocId &&
      doc.title &&
      doc.title.trim().toLowerCase() === normalized
    );
  };

  const handleSave = async () => {
    const safeTags = tags;

    const wikiTitles = extractWikiLinks(content);
    const newConnectionIds: string[] = [];

    for (const wikiTitle of wikiTitles) {
      const targetDoc = findDocumentByTitle(wikiTitle, selectedId);
      if (targetDoc && !connections.includes(targetDoc.id) && targetDoc.id !== selectedId) {
        newConnectionIds.push(targetDoc.id);
      }
    }

    const mergedConnections = [...connections];
    for (const id of newConnectionIds) {
      if (!mergedConnections.includes(id)) mergedConnections.push(id);
    }

    if (selectedId) {
      await updateDocument(selectedId, title, content, safeTags, project, mergedConnections);
      const updatedDoc = allDocuments.find(d => d.id === selectedId);
      if (updatedDoc) {
        const newDocState: Document = {
          ...updatedDoc,
          title,
          content,
          tags: safeTags,
          project,
          connections: mergedConnections,
          updated_at: new Date().toISOString(),
        };
        await saveVersion(newDocState);
      }
    } else {
      const saveType =
        activeTab === 'PROJECT' || activeTab === 'SETTINGS' || activeTab === 'GRAPH' ||
        activeTab === 'ANALYTICS' || activeTab === 'TRASH'
          ? 'NOTE'
          : activeTab;
      const newId = await createDocument(title, content, saveType, safeTags, project, mergedConnections);
      setSelectedId(newId);
      const newDoc: Document = {
        id: newId,
        title,
        content,
        doc_type: saveType as Document['doc_type'],
        tags: safeTags,
        connections: mergedConnections,
        project,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deleted: false,
        deleted_at: null,
      };
      await saveVersion(newDoc);
    }
    await fetchDocuments();
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    await softDeleteDocument(selectedId);
    await softDeleteAttachmentsForDocument(selectedId);
    setSelectedId(null);
    setTitle('');
    setContent('');
    setTags([]);
    setProject('General');
    setConnections([]);
    await fetchDocuments();
  };

  const handleRestore = async (id: string) => {
    await restoreDocument(id);
    await restoreAttachmentsForDocument(id);
    await fetchDocuments();
  };

  const handlePermanentDelete = async (id: string) => {
    await permanentDeleteDocument(id);
    await permanentlyDeleteAttachmentsForDocument(id);
    try {
      const stored = localStorage.getItem('devvault-recent-docs');
      if (stored) {
        const recentDocs = JSON.parse(stored);
        const filtered = recentDocs.filter((doc: { id: string }) => doc.id !== id);
        localStorage.setItem('devvault-recent-docs', JSON.stringify(filtered));
      }
    } catch (e) {}
    if (selectedId === id) {
      setSelectedId(null);
      setTitle('');
      setContent('');
      setTags([]);
      setProject('General');
      setConnections([]);
    }
    await fetchDocuments();
  };

  const handleCopyCode = async () => {
    if (content) await navigator.clipboard.writeText(content);
  };

  const handleExport = () => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'devvault-export'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return {
    allDocuments,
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
    handleSave,
    handleDelete,
    handleRestore,
    handlePermanentDelete,
    handleCopyCode,
    handleExport,
    fetchDocuments,
  };
}
