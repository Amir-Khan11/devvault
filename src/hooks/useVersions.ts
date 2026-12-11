import { useState, useEffect } from 'react';
import { getVersions, saveVersion, getDocuments, updateDocument } from '../db';
import { VersionSnapshot, Document } from '../types';

export function useVersions(documentId: string | null) {
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchVersions = async () => {
    if (!documentId) {
      setVersions([]);
      setLoading(false);
      return;
    }
    const data = await getVersions(documentId);
    setVersions(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchVersions();
  }, [documentId]);

  const restoreVersion = async (version: VersionSnapshot): Promise<Document | null> => {
    if (!documentId) return null;

    const docs = await getDocuments();
    const doc = docs.find(d => d.id === documentId);
    if (!doc) return null;

    await updateDocument(
      doc.id,
      version.snapshot.title,
      version.snapshot.content,
      version.snapshot.tags,
      version.snapshot.project,
      version.snapshot.connections
    );

    const updatedDocs = await getDocuments();
    const updatedDoc = updatedDocs.find(d => d.id === documentId);
    if (updatedDoc) {
      await saveVersion(updatedDoc);
      return updatedDoc;
    }
    return null;
  };

  return { versions, loading, restoreVersion, refresh: fetchVersions };
}
