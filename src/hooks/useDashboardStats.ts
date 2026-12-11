import { useMemo } from 'react';
import { Document } from '../types';
import { useGraphStats } from './useGraphStats';

interface DashboardStats {
  totalDocuments: number;
  totalNotes: number;
  totalSnippets: number;
  totalJournals: number;
  totalProjects: number;
  totalTags: number;
  // Graph metrics (reuse)
  totalNodes: number;
  totalConnections: number;
  knowledgeHealth: number;
  mostConnected: { id: string; title: string; count: number }[];
  orphanCount: number;
  // Activity
  createdLast7Days: number;
  updatedLast7Days: number;
  activeDaysLast7Days: number;
  // Top lists
  topTags: { tag: string; count: number }[];
  topProjects: { project: string; count: number }[];
}

export function useDashboardStats(documents: Document[]): DashboardStats {
  const graphStats = useGraphStats(documents);

  return useMemo(() => {
    // Count by type
    let totalNotes = 0;
    let totalSnippets = 0;
    let totalJournals = 0;
    const projectsSet = new Set<string>();
    const tagsMap = new Map<string, number>();

    // Activity date ranges
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    let createdLast7Days = 0;
    let updatedLast7Days = 0;
    const activeDaysSet = new Set<string>();

    for (const doc of documents) {
      // Type counts
      if (doc.doc_type === 'NOTE') totalNotes++;
      else if (doc.doc_type === 'SNIPPET') totalSnippets++;
      else if (doc.doc_type === 'JOURNAL') totalJournals++;

      // Projects
      const proj = doc.project || 'General';
      projectsSet.add(proj);

      // Tags
      if (doc.tags) {
        for (const tag of doc.tags) {
          tagsMap.set(tag, (tagsMap.get(tag) || 0) + 1);
        }
      }

      // Activity
      const createdAt = new Date(doc.created_at);
      if (createdAt >= sevenDaysAgo) createdLast7Days++;
      const updatedAt = new Date(doc.updated_at);
      if (updatedAt >= sevenDaysAgo) updatedLast7Days++;

      // Active days (based on updated_at)
      const dateStr = updatedAt.toISOString().slice(0, 10);
      activeDaysSet.add(dateStr);
    }

    const totalProjects = projectsSet.size;
    const totalTags = tagsMap.size;

    // Top tags (by count, limit 5)
    const topTags = Array.from(tagsMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top projects (by document count)
    const projectCountMap = new Map<string, number>();
    for (const doc of documents) {
      const proj = doc.project || 'General';
      projectCountMap.set(proj, (projectCountMap.get(proj) || 0) + 1);
    }
    const topProjects = Array.from(projectCountMap.entries())
      .map(([project, count]) => ({ project, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalDocuments: documents.length,
      totalNotes,
      totalSnippets,
      totalJournals,
      totalProjects,
      totalTags,
      totalNodes: graphStats.totalNodes,
      totalConnections: graphStats.totalConnections,
      knowledgeHealth: graphStats.knowledgeHealth,
      mostConnected: graphStats.mostConnected,
      orphanCount: graphStats.orphanCount,
      createdLast7Days,
      updatedLast7Days,
      activeDaysLast7Days: activeDaysSet.size,
      topTags,
      topProjects,
    };
  }, [documents, graphStats]);
}