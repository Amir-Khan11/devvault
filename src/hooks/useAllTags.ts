import { useMemo } from 'react';
import { Document } from '../types';

export function useAllTags(documents: Document[]): string[] {
  return useMemo(() => {
    const tagSet = new Set<string>();
    for (const doc of documents) {
      if (doc.tags && doc.tags.length) {
        for (const tag of doc.tags) {
          if (tag) tagSet.add(tag);
        }
      }
    }
    // Return sorted array for consistent order
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [documents]);
}