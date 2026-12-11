import { useState, useEffect } from 'react';
import { getAllAttachments } from '../db';

interface StorageInfo {
  used: number;
  quota: number;
  percentage: number;
}

export function useStorageQuota() {
  const [storageInfo, setStorageInfo] = useState<StorageInfo>({ used: 0, quota: 0, percentage: 0 });
  const [loading, setLoading] = useState(true);

  const fetchStorage = async () => {
    try {
      const attachments = await getAllAttachments();
      const used = attachments.reduce((sum, a) => sum + (a.size || 0), 0);
      let quota = 0;
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        quota = estimate.quota || 0;
      } else {
        quota = 100 * 1024 * 1024; // fallback 100 MB
      }
      setStorageInfo({ used, quota, percentage: quota ? (used / quota) * 100 : 0 });
    } catch (error) {
      console.error("Failed to estimate storage", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStorage();
  }, []);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return { storageInfo, loading, formatSize, refresh: fetchStorage };
}