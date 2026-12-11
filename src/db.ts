import localforage from 'localforage';
import { Document, Template, VersionSnapshot, Attachment } from './types';

localforage.config({
  name: 'DevVault',
  storeName: 'vault_data',
  description: 'Offline storage for DevVault documents'
});

const DOCS_KEY = 'documents';
const TEMPLATES_KEY = 'templates';
const VERSIONS_KEY = 'versions';

const generateId = () => {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// ---------- Document CRUD ----------
export const getDocuments = async (): Promise<Document[]> => {
  try {
    const docs = await localforage.getItem<Document[]>(DOCS_KEY);
    return docs ? [...docs] : [];
  } catch (error) {
    console.error("Failed to load documents:", error);
    return [];
  }
};

export const createDocument = async (
  title: string,
  content: string,
  doc_type: string,
  tags: string[],
  project: string,
  connections: string[] = []
): Promise<string> => {
  const docs = await getDocuments();
  const newId = generateId();

  const newDoc: Document = {
    id: newId,
    title,
    content,
    doc_type: doc_type as any,
    tags,
    connections,
    project,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted: false,
    deleted_at: null,
  };

  const updatedDocs = [...docs, newDoc];
  await localforage.setItem(DOCS_KEY, updatedDocs);
  return newId;
};

export const updateDocument = async (
  id: string,
  title: string,
  content: string,
  tags: string[],
  project: string,
  connections: string[] = []
): Promise<void> => {
  const docs = await getDocuments();
  const updatedDocs = docs.map(doc =>
    doc.id === id
      ? { ...doc, title, content, tags, connections, project, updated_at: new Date().toISOString() }
      : doc
  );
  await localforage.setItem(DOCS_KEY, updatedDocs);
};

export const softDeleteDocument = async (id: string): Promise<void> => {
  const docs = await getDocuments();
  const updatedDocs = docs.map(doc =>
    doc.id === id
      ? { ...doc, deleted: true, deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      : doc
  );
  await localforage.setItem(DOCS_KEY, updatedDocs);
};

export const restoreDocument = async (id: string): Promise<void> => {
  const docs = await getDocuments();
  const updatedDocs = docs.map(doc =>
    doc.id === id
      ? { ...doc, deleted: false, deleted_at: null, updated_at: new Date().toISOString() }
      : doc
  );
  await localforage.setItem(DOCS_KEY, updatedDocs);
};

export const permanentDeleteDocument = async (id: string): Promise<void> => {
  const docs = await getDocuments();
  const filteredDocs = docs.filter(d => d.id !== id);
  await localforage.setItem(DOCS_KEY, filteredDocs);
  await deleteVersionsForDocument(id); // delete versions as well
};

export const clearAllDocuments = async (): Promise<void> => {
  await localforage.setItem(DOCS_KEY, []);
};

export const bulkCreateDocuments = async (documents: Document[]): Promise<void> => {
  await localforage.setItem(DOCS_KEY, documents);
};

// ---------- Templates CRUD ----------
export const getTemplates = async (): Promise<Template[]> => {
  try {
    const templates = await localforage.getItem<Template[]>(TEMPLATES_KEY);
    return templates ? [...templates] : [];
  } catch (error) {
    console.error("Failed to load templates:", error);
    return [];
  }
};

export const createTemplate = async (
  name: string,
  content: string,
  doc_type: 'NOTE' | 'SNIPPET' | 'JOURNAL',
  tags: string[],
  project: string
): Promise<string> => {
  const templates = await getTemplates();
  const newId = generateId();
  const newTemplate: Template = {
    id: newId,
    name,
    content,
    doc_type,
    tags,
    project,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const updatedTemplates = [...templates, newTemplate];
  await localforage.setItem(TEMPLATES_KEY, updatedTemplates);
  return newId;
};

export const updateTemplate = async (id: string, updates: Partial<Omit<Template, 'id' | 'created_at'>>): Promise<void> => {
  const templates = await getTemplates();
  const updatedTemplates = templates.map(t =>
    t.id === id
      ? { ...t, ...updates, updated_at: new Date().toISOString() }
      : t
  );
  await localforage.setItem(TEMPLATES_KEY, updatedTemplates);
};

export const deleteTemplate = async (id: string): Promise<void> => {
  const templates = await getTemplates();
  const filtered = templates.filter(t => t.id !== id);
  await localforage.setItem(TEMPLATES_KEY, filtered);
};

// ---------- Versions CRUD ----------
export const getVersions = async (documentId: string): Promise<VersionSnapshot[]> => {
  try {
    const allVersions = await localforage.getItem<VersionSnapshot[]>(VERSIONS_KEY);
    if (!allVersions) return [];
    return allVersions.filter(v => v.documentId === documentId).sort((a, b) => b.version - a.version);
  } catch (error) {
    console.error("Failed to load versions:", error);
    return [];
  }
};

export const getLatestVersion = async (documentId: string): Promise<VersionSnapshot | null> => {
  const versions = await getVersions(documentId);
  return versions.length > 0 ? versions[0] : null;
};

export const saveVersion = async (doc: Document): Promise<void> => {
  const latest = await getLatestVersion(doc.id);
  // Compare relevant fields to avoid duplicates
  const isSame = latest && (
    latest.snapshot.title === doc.title &&
    latest.snapshot.content === doc.content &&
    JSON.stringify(latest.snapshot.tags) === JSON.stringify(doc.tags) &&
    latest.snapshot.project === doc.project &&
    JSON.stringify(latest.snapshot.connections) === JSON.stringify(doc.connections)
  );
  if (isSame) return;

  const allVersions = await localforage.getItem<VersionSnapshot[]>(VERSIONS_KEY) || [];
  const nextVersion = latest ? latest.version + 1 : 1;
  const newVersion: VersionSnapshot = {
    id: generateId(),
    documentId: doc.id,
    version: nextVersion,
    snapshot: {
      title: doc.title,
      content: doc.content,
      tags: [...doc.tags],
      project: doc.project,
      connections: [...doc.connections],
      doc_type: doc.doc_type,
    },
    createdAt: new Date().toISOString(),
  };
  await localforage.setItem(VERSIONS_KEY, [...allVersions, newVersion]);
};

// ---------- Attachments CRUD ----------
const ATTACHMENTS_KEY = 'attachments';

export const getAttachments = async (documentId: string): Promise<Attachment[]> => {
  try {
    const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
    return allAttachments.filter(a => a.documentId === documentId && !a.deleted);
  } catch (error) {
    console.error("Failed to load attachments:", error);
    return [];
  }
};

export const getAttachment = async (attachmentId: string): Promise<Attachment | null> => {
  try {
    const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
    return allAttachments.find(a => a.id === attachmentId && !a.deleted) || null;
  } catch (error) {
    console.error("Failed to load attachment:", error);
    return null;
  }
};

export const addAttachment = async (documentId: string, file: File): Promise<string> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const newId = generateId();
  const newAttachment: Attachment = {
    id: newId,
    documentId,
    name: file.name,
    type: file.type,
    size: file.size,
    data: file,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted: false,
    deleted_at: null,
  };
  await localforage.setItem(ATTACHMENTS_KEY, [...allAttachments, newAttachment]);
  return newId;
};

export const softDeleteAttachment = async (attachmentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const updated = allAttachments.map(a =>
    a.id === attachmentId && !a.deleted
      ? { ...a, deleted: true, deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      : a
  );
  await localforage.setItem(ATTACHMENTS_KEY, updated);
};

export const restoreAttachment = async (attachmentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const updated = allAttachments.map(a =>
    a.id === attachmentId && a.deleted
      ? { ...a, deleted: false, deleted_at: null, updated_at: new Date().toISOString() }
      : a
  );
  await localforage.setItem(ATTACHMENTS_KEY, updated);
};

export const hardDeleteAttachment = async (attachmentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const filtered = allAttachments.filter(a => a.id !== attachmentId);
  await localforage.setItem(ATTACHMENTS_KEY, filtered);
};

export const softDeleteAttachmentsForDocument = async (documentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const updated = allAttachments.map(a =>
    a.documentId === documentId && !a.deleted
      ? { ...a, deleted: true, deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      : a
  );
  await localforage.setItem(ATTACHMENTS_KEY, updated);
};

export const restoreAttachmentsForDocument = async (documentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const updated = allAttachments.map(a =>
    a.documentId === documentId && a.deleted
      ? { ...a, deleted: false, deleted_at: null, updated_at: new Date().toISOString() }
      : a
  );
  await localforage.setItem(ATTACHMENTS_KEY, updated);
};

export const permanentlyDeleteAttachmentsForDocument = async (documentId: string): Promise<void> => {
  const allAttachments = await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  const filtered = allAttachments.filter(a => a.documentId !== documentId);
  await localforage.setItem(ATTACHMENTS_KEY, filtered);
};

export const getAllAttachments = async (): Promise<Attachment[]> => {
  try {
    return await localforage.getItem<Attachment[]>(ATTACHMENTS_KEY) || [];
  } catch (error) {
    console.error("Failed to load attachments:", error);
    return [];
  }
};

export const clearAllAttachments = async (): Promise<void> => {
  await localforage.setItem(ATTACHMENTS_KEY, []);
};

export const bulkCreateAttachments = async (attachments: Attachment[]): Promise<void> => {
  await localforage.setItem(ATTACHMENTS_KEY, attachments);
};

export const deleteVersionsForDocument = async (documentId: string): Promise<void> => {
  const allVersions = await localforage.getItem<VersionSnapshot[]>(VERSIONS_KEY) || [];
  const filtered = allVersions.filter(v => v.documentId !== documentId);
  await localforage.setItem(VERSIONS_KEY, filtered);
};

// ---------- Backup / Restore helpers (with optional versions) ----------
export const getFullVaultData = async () => {
  const documents = await getDocuments();
  const templates = await getTemplates();
  return { documents, templates };
};

export const getVaultWithVersions = async () => {
  const documents = await getDocuments();
  const templates = await getTemplates();
  const versions = await localforage.getItem<VersionSnapshot[]>(VERSIONS_KEY) || [];
  return { documents, templates, versions };
};

export const restoreFullVault = async (documents: Document[], templates: Template[], versions?: VersionSnapshot[]) => {
  await clearAllDocuments();
  await localforage.setItem(DOCS_KEY, documents);
  await localforage.setItem(TEMPLATES_KEY, templates);
  if (versions) {
    await localforage.setItem(VERSIONS_KEY, versions);
  }
};