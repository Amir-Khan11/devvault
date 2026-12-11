import JSZip from 'jszip';
import { getDocuments, getTemplates, getFullVaultData, getVaultWithVersions, restoreFullVault, getAllAttachments, clearAllAttachments, bulkCreateAttachments } from '../db';
import { AppSettings, VersionSnapshot, Document, Template, Attachment } from '../types';

export interface VaultExport {
  version: string;
  exportedAt: string;
  documents: Document[];
  templates: Template[];
  settings: AppSettings;
  versions?: VersionSnapshot[];
}

// ---------- JSON export (no attachments) ----------
export async function exportVault(settings: AppSettings, includeVersions: boolean = false): Promise<void> {
  let exportData: VaultExport;
  if (includeVersions) {
    const { documents, templates, versions } = await getVaultWithVersions();
    exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      documents,
      templates,
      settings,
      versions,
    };
  } else {
    const { documents, templates } = await getFullVaultData();
    exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      documents,
      templates,
      settings,
    };
  }
  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `devvault-backup-${new Date().toISOString().slice(0, 19)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- ZIP export (includes attachments) ----------
export async function exportVaultAsZip(settings: AppSettings): Promise<void> {
  const zip = new JSZip();
  const documents = await getDocuments();
  const templates = await getTemplates();
  const attachments = await getAllAttachments();

  // Prepare metadata (without blob data)
  const attachmentsMeta = attachments.map(({ data, ...rest }) => rest);

  const vaultData = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    documents,
    templates,
    settings,
    attachments: attachmentsMeta,
  };
  zip.file('vault.json', JSON.stringify(vaultData, null, 2));

  // Add attachments folder
  const attachmentsFolder = zip.folder('attachments');
  for (const att of attachments) {
    const ext = att.name.split('.').pop() || 'bin';
    attachmentsFolder?.file(`${att.id}.${ext}`, att.data);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `devvault-backup-${new Date().toISOString().slice(0, 19)}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- ZIP import (restores everything) ----------
export async function importVaultFromZip(
  file: File,
  onProgress?: (message: string) => void
): Promise<void> {
  onProgress?.('Reading ZIP file...');
  const zip = await JSZip.loadAsync(file);
  const vaultFile = zip.file('vault.json');
  if (!vaultFile) throw new Error('Missing vault.json in ZIP');

  onProgress?.('Parsing vault data...');
  const vaultJson = JSON.parse(await vaultFile.async('string'));
  const { documents, templates, settings, attachments: attachmentsMeta } = vaultJson;

  onProgress?.('Restoring documents and templates...');
  await restoreFullVault(documents, templates);
  onProgress?.('Restoring settings...');
  localStorage.setItem('devvault-settings', JSON.stringify(settings));

  // Clear existing attachments
  await clearAllAttachments();

  if (attachmentsMeta && attachmentsMeta.length) {
    onProgress?.('Restoring attachments...');
    const attachmentsFolder = zip.folder('attachments');
    if (!attachmentsFolder) throw new Error('Missing attachments folder in ZIP');

    const restoredAttachments: Attachment[] = [];
    for (const meta of attachmentsMeta) {
      const ext = meta.name.split('.').pop() || 'bin';
      const fileInfo = attachmentsFolder.file(`${meta.id}.${ext}`);
      if (!fileInfo) {
        console.warn(`Attachment ${meta.id} (${meta.name}) missing in ZIP, skipping.`);
        continue;
      }
      const blob = await fileInfo.async('blob');
      restoredAttachments.push({
        ...meta,
        data: blob,
      });
    }
    await bulkCreateAttachments(restoredAttachments);
  }

  onProgress?.('Restore complete.');
}

// ---------- JSON import (legacy, without attachments) ----------
function sanitiseDocument(doc: any): Document | null {
  if (!doc.id || typeof doc.id !== 'string') return null;
  if (!doc.title || typeof doc.title !== 'string') return null;
  if (typeof doc.content !== 'string') return null;
  if (!['NOTE', 'SNIPPET', 'JOURNAL'].includes(doc.doc_type)) return null;
  if (!doc.created_at || typeof doc.created_at !== 'string') return null;
  if (!doc.updated_at || typeof doc.updated_at !== 'string') return null;

  let tags: string[] = [];
  if (Array.isArray(doc.tags)) {
    tags = doc.tags;
  } else if (typeof doc.tags === 'string') {
    tags = doc.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t !== '');
  }

  let connections: string[] = [];
  if (Array.isArray(doc.connections)) {
    connections = doc.connections;
  }

  const project = typeof doc.project === 'string' ? doc.project : 'General';

  return {
    id: doc.id,
    title: doc.title,
    content: doc.content,
    doc_type: doc.doc_type,
    tags,
    connections,
    project,
    created_at: doc.created_at,
    updated_at: doc.updated_at,
    deleted: doc.deleted ?? false,
    deleted_at: doc.deleted_at ?? null,
  };
}

function sanitiseTemplate(tpl: any): Template | null {
  if (!tpl.id || !tpl.name || typeof tpl.content !== 'string') return null;
  return {
    id: tpl.id,
    name: tpl.name,
    content: tpl.content,
    doc_type: tpl.doc_type,
    tags: Array.isArray(tpl.tags) ? tpl.tags : [],
    project: tpl.project || 'General',
    created_at: tpl.created_at || new Date().toISOString(),
    updated_at: tpl.updated_at || new Date().toISOString(),
  };
}

function validateAndSanitiseExportData(data: any): VaultExport | null {
  if (!data || typeof data !== 'object') return null;
  if (data.version !== '1.0') return null;
  if (!Array.isArray(data.documents)) return null;
  if (!Array.isArray(data.templates)) return null;
  if (!data.settings || typeof data.settings !== 'object') return null;

  const sanitisedDocs = data.documents.map(sanitiseDocument).filter(Boolean);
  const sanitisedTemplates = data.templates.map(sanitiseTemplate).filter(Boolean);

  return {
    version: data.version,
    exportedAt: data.exportedAt || new Date().toISOString(),
    documents: sanitisedDocs,
    templates: sanitisedTemplates,
    settings: data.settings,
  };
}

export async function importVault(
  file: File,
  onSuccess: () => void,
  onError: (msg: string) => void
): Promise<void> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const sanitised = validateAndSanitiseExportData(data);
    if (!sanitised) {
      onError('Invalid backup file: wrong format or missing fields.');
      return;
    }
    // Proceed with restore - caller is responsible for confirming with user
    await restoreFullVault(sanitised.documents, sanitised.templates);
    localStorage.setItem('devvault-settings', JSON.stringify(sanitised.settings));
    onSuccess();
  } catch (err) {
    console.error('Import error:', err);
    onError('Failed to import backup.');
  }
}

// ---------- Markdown export ----------
function sanitizeFilename(title: string): string {
  if (!title) return 'untitled';
  let cleaned = title.replace(/[\\/:*?"<>|]/g, '_');
  cleaned = cleaned.substring(0, 200);
  return cleaned.trim() || 'untitled';
}

function generateMarkdownContent(doc: Document): string {
  const lines = ['---'];
  lines.push(`title: "${doc.title.replace(/"/g, '\\"')}"`);
  if (doc.tags && doc.tags.length > 0) {
    lines.push('tags:');
    doc.tags.forEach(tag => lines.push(`  - "${tag.replace(/"/g, '\\"')}"`));
  } else {
    lines.push('tags: []');
  }
  lines.push(`project: "${doc.project.replace(/"/g, '\\"')}"`);
  lines.push(`doc_type: "${doc.doc_type}"`);
  lines.push(`created_at: "${doc.created_at}"`);
  lines.push(`updated_at: "${doc.updated_at}"`);
  lines.push('---');
  lines.push('');
  lines.push(doc.content || '');
  return lines.join('\n');
}

export async function exportDocumentAsMarkdown(doc: Document): Promise<void> {
  const content = generateMarkdownContent(doc);
  const filename = `${sanitizeFilename(doc.title)}.md`;
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportAllAsMarkdown(documents: Document[]): Promise<void> {
  const zip = new JSZip();

  const addFileWithUniqueName = (folder: JSZip, baseName: string, content: string) => {
    let finalName = baseName;
    let counter = 1;
    while (folder.file(finalName)) {
      const ext = finalName.includes('.md') ? '.md' : '';
      const nameWithoutExt = finalName.slice(0, -ext.length);
      finalName = `${nameWithoutExt} (${counter})${ext}`;
      counter++;
    }
    folder.file(finalName, content);
  };

  const notes = documents.filter(d => d.doc_type === 'NOTE');
  const snippets = documents.filter(d => d.doc_type === 'SNIPPET');
  const journals = documents.filter(d => d.doc_type === 'JOURNAL');

  const addDocumentsToFolder = (docs: Document[], folderName: string) => {
    if (docs.length === 0) return;
    const folder = zip.folder(folderName);
    if (!folder) return;
    docs.forEach(doc => {
      const content = generateMarkdownContent(doc);
      const baseName = `${sanitizeFilename(doc.title)}.md`;
      addFileWithUniqueName(folder, baseName, content);
    });
  };

  addDocumentsToFolder(notes, 'Notes');
  addDocumentsToFolder(snippets, 'Snippets');
  addDocumentsToFolder(journals, 'Journals');

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `devvault-export-${new Date().toISOString().slice(0, 19)}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}