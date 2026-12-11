import { useMemo } from 'react';
import { Document } from '../types';

export interface MostConnected {
  id: string;
  title: string;
  count: number;
}

export interface GraphStats {
  totalNodes: number;
  totalConnections: number;
  totalProjects: number;
  knowledgeHealth: number;
  mostConnected: MostConnected[];
  orphanCount: number;
  orphanExamples: string[];
}

export function useGraphStats(documents: Document[]): GraphStats {
  return useMemo(() => {
    const totalNodes = documents.length;
    if (totalNodes === 0) {
      return {
        totalNodes: 0,
        totalConnections: 0,
        totalProjects: 0,
        knowledgeHealth: 0,
        mostConnected: [],
        orphanCount: 0,
        orphanExamples: [],
      };
    }

    // Deduplicate edges (undirected) and count degrees
    const edgeSet = new Set<string>();
    const degreeMap = new Map<string, number>();

    for (const doc of documents) {
      if (doc.connections && doc.connections.length) {
        for (const targetId of doc.connections) {
          // Only count if target exists in active documents
          if (documents.some(d => d.id === targetId)) {
            const key = [doc.id, targetId].sort().join(':');
            if (!edgeSet.has(key)) {
              edgeSet.add(key);
              degreeMap.set(doc.id, (degreeMap.get(doc.id) || 0) + 1);
              degreeMap.set(targetId, (degreeMap.get(targetId) || 0) + 1);
            }
          }
        }
      }
    }
    const totalConnections = edgeSet.size;

    // Unique projects
    const projectsSet = new Set<string>();
    for (const doc of documents) {
      projectsSet.add(doc.project || 'General');
    }
    const totalProjects = projectsSet.size;

    // Connected notes count
    const connectedCount = Array.from(degreeMap.values()).filter(c => c > 0).length;
    const knowledgeHealth = totalNodes === 0 ? 0 : Math.round((connectedCount / totalNodes) * 100);

    // Top 5 most connected
    const mostConnected = Array.from(degreeMap.entries())
      .map(([id, count]) => {
        const doc = documents.find(d => d.id === id);
        return { id, title: doc?.title || 'Untitled', count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Orphan notes (degree 0)
    const orphanIds = documents.filter(doc => !degreeMap.has(doc.id)).map(doc => doc.id);
    const orphanCount = orphanIds.length;
    const orphanExamples = orphanIds.slice(0, 5).map(id => {
      const doc = documents.find(d => d.id === id);
      return doc?.title || 'Untitled';
    });

    return {
      totalNodes,
      totalConnections,
      totalProjects,
      knowledgeHealth,
      mostConnected,
      orphanCount,
      orphanExamples,
    };
  }, [documents]);
}