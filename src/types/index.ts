export interface Document {
  id: string;
  title: string;
  content: string;
  doc_type: 'NOTE' | 'SNIPPET' | 'JOURNAL';
  tags: string[];
  connections: string[];
  project: string;
  created_at: string;
  updated_at: string;
  deleted: boolean;
  deleted_at: string | null;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  tags: string[];
  project: string;
  doc_type: 'NOTE' | 'SNIPPET' | 'JOURNAL';
  created_at: string;
  updated_at: string;
}

export interface VersionSnapshot {
  id: string;               // unique UUID
  documentId: string;
  version: number;          // auto‑increment per document (1,2,3...)
  snapshot: {
    title: string;
    content: string;
    tags: string[];
    project: string;
    connections: string[];
    doc_type: 'NOTE' | 'SNIPPET' | 'JOURNAL';
  };
  createdAt: string;        // ISO timestamp
}

export interface Attachment {
  id: string;
  documentId: string;
  name: string;
  type: string;
  size: number;
  data: Blob;
  created_at: string;
  updated_at: string;
  deleted: boolean;
  deleted_at: string | null;
}

export type TabType = 'NOTE' | 'SNIPPET' | 'JOURNAL' | 'PROJECT' | 'GRAPH' | 'ANALYTICS' | 'TRASH' | 'SETTINGS';

export interface AppSettings {
  fontSize: string;
  fontFamily: string;
}

export interface SavedSearch {
  id: string;
  query: string;
  tab: Exclude<TabType, 'GRAPH' | 'ANALYTICS' | 'SETTINGS'>;
  name?: string;
  createdAt: string;
}