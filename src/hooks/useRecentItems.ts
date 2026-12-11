import { useState, useEffect } from 'react';

const RECENT_DOCS_KEY = 'devvault-recent-docs';
const RECENT_SEARCHES_KEY = 'devvault-recent-searches';
const MAX_ITEMS = 5;

export interface RecentDocument {
  id: string;
  title: string;
  doc_type: string;
}

function loadRecentDocuments(): RecentDocument[] {
  try {
    const stored = localStorage.getItem(RECENT_DOCS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function loadRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

export function useRecentItems() {
  const [recentDocuments, setRecentDocuments] = useState<RecentDocument[]>(loadRecentDocuments);
  const [recentSearches, setRecentSearches] = useState<string[]>(loadRecentSearches);

  useEffect(() => {
    localStorage.setItem(RECENT_DOCS_KEY, JSON.stringify(recentDocuments));
  }, [recentDocuments]);

  useEffect(() => {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
  }, [recentSearches]);

  const addRecentDocument = (id: string, title: string, doc_type: string) => {
    setRecentDocuments(prev => {
      const filtered = prev.filter(doc => doc.id !== id);
      return [{ id, title, doc_type }, ...filtered].slice(0, MAX_ITEMS);
    });
  };

  const addRecentSearch = (query: string) => {
    if (!query.trim()) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(q => q !== query);
      return [query, ...filtered].slice(0, MAX_ITEMS);
    });
  };

  const refresh = () => {
    setRecentDocuments(loadRecentDocuments());
    setRecentSearches(loadRecentSearches());
  };

  return { recentDocuments, recentSearches, addRecentDocument, addRecentSearch, refresh };
}
