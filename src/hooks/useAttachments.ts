import { useState, useEffect } from 'react';
import { getAttachments, addAttachment, softDeleteAttachment, getAttachment } from '../db';
import { Attachment } from '../types';

export function useAttachments(documentId: string | null) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAttachments = async () => {
    if (!documentId) {
      setAttachments([]);
      setLoading(false);
      return;
    }
    const data = await getAttachments(documentId);
    setAttachments(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchAttachments();
  }, [documentId]);

  const uploadAttachment = async (file: File) => {
    if (!documentId) return null;
    const id = await addAttachment(documentId, file);
    await fetchAttachments();
    return id;
  };

  const deleteAttachment = async (attachmentId: string) => {
    await softDeleteAttachment(attachmentId);
    await fetchAttachments();
  };

  const downloadAttachment = async (attachmentId: string) => {
    const attachment = await getAttachment(attachmentId);
    if (!attachment) return;
    const url = URL.createObjectURL(attachment.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return { attachments, loading, uploadAttachment, deleteAttachment, downloadAttachment, refresh: fetchAttachments };
}