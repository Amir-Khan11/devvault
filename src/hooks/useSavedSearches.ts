import { useState, useEffect } from 'react';
import { SavedSearch, TabType } from '../types';

const STORAGE_KEY = 'devvault-saved-searches';

const loadInitialSearches = (): SavedSearch[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (e) {
      console.error('Failed to parse saved searches', e);
    }
  }
  return [];
};

export function useSavedSearches() {
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(loadInitialSearches);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSearches));
  }, [savedSearches]);

  const addSavedSearch = (query: string, tab: Exclude<TabType, 'GRAPH' | 'ANALYTICS' | 'SETTINGS'>) => {
    if (!query.trim()) return;
    const existing = savedSearches.find(s => s.query === query && s.tab === tab);
    if (existing) return;

    const newSearch: SavedSearch = {
      id: Date.now().toString(),
      query: query.trim(),
      tab,
      name: query.trim(), // default name is the query itself
      createdAt: new Date().toISOString(),
    };
    // Sort by newest first (so newest appears at top)
    setSavedSearches(prev => [newSearch, ...prev]);
  };

  const updateSavedSearch = (id: string, name: string) => {
    setSavedSearches(prev =>
      prev.map(s => (s.id === id ? { ...s, name: name.trim() } : s))
    );
  };

  const removeSavedSearch = (id: string) => {
    setSavedSearches(prev => prev.filter(s => s.id !== id));
  };

  return { savedSearches, addSavedSearch, updateSavedSearch, removeSavedSearch };
}