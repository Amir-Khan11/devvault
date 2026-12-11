import { useMemo } from 'react';
import { Index } from 'flexsearch';
import { Document } from '../types';

export function useSearch(documents: Document[], query: string) {
  const index = useMemo(() => {
    const idx = new Index({
      tokenize: 'forward',
      resolution: 9,
      cache: 100,
    });

    documents.forEach(doc => {
      const searchableText = [
        doc.title,
        doc.title,
        doc.content || '',
        (doc.tags || []).join(' '),
        doc.project || 'General',
      ].join(' ').toLowerCase();

      idx.add(doc.id, searchableText);
    });

    return idx;
  }, [documents]);

  const results = useMemo(() => {
    if (!query.trim()) return documents;
    const matchedIds = index.search(query.toLowerCase()) as string[];
    return matchedIds
      .map(id => documents.find(doc => doc.id === id))
      .filter((doc): doc is Document => doc !== undefined);
  }, [documents, query, index]);

  return results;
}