import { getDocuments, updateDocument } from '../db';
import { Document } from '../types';

export interface TagInfo {
  name: string;
  count: number;
}

// Get all unique tags with counts from active documents (case‑insensitive, keep first case)
export async function getAllTagsWithCounts(documents: Document[]): Promise<TagInfo[]> {
  const tagMap = new Map<string, { name: string; count: number }>();
  for (const doc of documents) {
    if (doc.tags) {
      for (const tag of doc.tags) {
        const lowerTag = tag.toLowerCase();
        const existing = tagMap.get(lowerTag);
        if (existing) {
          existing.count++;
        } else {
          tagMap.set(lowerTag, { name: tag, count: 1 });
        }
      }
    }
  }
  return Array.from(tagMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function deduplicateTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    const lower = tag.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(tag);
    }
  }
  return result;
}

async function updateAllDocuments(
  docs: Document[],
  updateFn: (doc: Document) => string[],
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const total = docs.length;
  for (let i = 0; i < total; i++) {
    const doc = docs[i];
    const newTags = updateFn(doc);
    const oldTags = doc.tags || [];
    const oldStr = JSON.stringify(oldTags);
    const newStr = JSON.stringify(newTags);
    if (oldStr !== newStr) {
      console.log(`Updating document ${doc.id}: tags ${oldStr} -> ${newStr}`);
      await updateDocument(doc.id, doc.title, doc.content, newTags, doc.project, doc.connections);
    }
    if (onProgress) onProgress(i + 1, total);
  }
}

export async function renameTag(
  oldTag: string,
  newTag: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const oldLower = oldTag.toLowerCase();
  const newLower = newTag.toLowerCase();
  if (oldLower === newLower) {
    console.log('Rename skipped: old and new tags are the same (case-insensitive).');
    return;
  }
  // Fetch fresh documents from IndexedDB
  const docs = await getDocuments();
  const activeDocs = docs.filter(d => !d.deleted);
  console.log(`Renaming "${oldTag}" to "${newTag}" across ${activeDocs.length} documents...`);
  await updateAllDocuments(activeDocs, (doc) => {
    const tags = doc.tags || [];
    const newTags = tags.map(t => t.toLowerCase() === oldLower ? newTag : t);
    return deduplicateTags(newTags);
  }, onProgress);
  console.log('Rename completed.');
}

export async function mergeTag(
  sourceTag: string,
  targetTag: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const sourceLower = sourceTag.toLowerCase();
  const targetLower = targetTag.toLowerCase();
  if (sourceLower === targetLower) {
    console.log('Merge skipped: source and target are the same tag.');
    return;
  }
  const docs = await getDocuments();
  const activeDocs = docs.filter(d => !d.deleted);
  console.log(`Merging "${sourceTag}" into "${targetTag}"...`);
  await updateAllDocuments(activeDocs, (doc) => {
    const tags = doc.tags || [];
    const newTags: string[] = [];
    let targetAdded = false;
    for (const t of tags) {
      const lower = t.toLowerCase();
      if (lower === sourceLower) {
        if (!targetAdded) {
          newTags.push(targetTag);
          targetAdded = true;
        }
      } else if (lower !== targetLower) {
        newTags.push(t);
      } else {
        if (!targetAdded) {
          newTags.push(t);
          targetAdded = true;
        }
      }
    }
    return deduplicateTags(newTags);
  }, onProgress);
  console.log('Merge completed.');
}

export async function deleteTag(
  tagToDelete: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const deleteLower = tagToDelete.toLowerCase();
  const docs = await getDocuments();
  const activeDocs = docs.filter(d => !d.deleted);
  console.log(`Deleting tag "${tagToDelete}"...`);
  await updateAllDocuments(activeDocs, (doc) => {
    const tags = doc.tags || [];
    const newTags = tags.filter(t => t.toLowerCase() !== deleteLower);
    return deduplicateTags(newTags);
  }, onProgress);
  console.log('Delete completed.');
}