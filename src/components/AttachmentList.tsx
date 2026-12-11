import { useState, useEffect } from 'react';
import { File, Image, FileText, Download, Trash2, Eye, X, Paperclip } from 'lucide-react';
import { Attachment } from '../types';

interface AttachmentListProps {
  attachments: Attachment[];
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getIcon(type: string) {
  if (type.startsWith('image/')) return <Image size={13} className="text-blue-400" />;
  if (type === 'application/pdf') return <FileText size={13} className="text-red-400" />;
  return <File size={13} className="text-gray-400" />;
}

function ImagePreviewModal({ attachment, onClose }: { attachment: Attachment; onClose: () => void }) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(attachment.data);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [attachment]);

  if (!objectUrl) return null;

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative max-w-5xl max-h-[90vh] p-4" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute top-2 right-2 btn-ghost bg-black/50 rounded-full p-1.5"
        >
          <X size={16} />
        </button>
        <img
          src={objectUrl}
          alt={attachment.name}
          className="max-w-full max-h-[88vh] object-contain rounded-lg"
        />
        <div className="text-center mt-2 text-xs text-gray-500">
          {attachment.name} · {formatSize(attachment.size)}
        </div>
      </div>
    </div>
  );
}

export function AttachmentList({ attachments, onDownload, onDelete }: AttachmentListProps) {
  const [previewImage, setPreviewImage] = useState<Attachment | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (attachments.length === 0) return null;

  const handlePreview = (att: Attachment) => {
    if (att.type === 'application/pdf') {
      const blob = new Blob([att.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } else if (att.type.startsWith('image/')) {
      setPreviewImage(att);
    }
  };

  return (
    <>
      <div>
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider flex items-center gap-1.5 mb-2">
          <Paperclip size={11} /> Attachments ({attachments.length})
        </h3>
        <div className="space-y-1">
          {attachments.map(att => (
            <div
              key={att.id}
              className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-vault-subtle group"
            >
              <div className="flex items-center gap-2 min-w-0">
                {getIcon(att.type)}
                <span className="text-xs text-gray-300 truncate">{att.name}</span>
                <span className="text-[10px] text-gray-600 flex-shrink-0">{formatSize(att.size)}</span>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                {(att.type.startsWith('image/') || att.type === 'application/pdf') && (
                  <button
                    onClick={() => handlePreview(att)}
                    className="p-1 text-gray-500 hover:text-gray-200 transition-colors"
                    title="Preview"
                  >
                    <Eye size={12} />
                  </button>
                )}
                <button
                  onClick={() => onDownload(att.id)}
                  className="p-1 text-gray-500 hover:text-vault-accent transition-colors"
                  title="Download"
                >
                  <Download size={12} />
                </button>
                {confirmDeleteId === att.id ? (
                  <>
                    <button
                      onClick={() => { onDelete(att.id); setConfirmDeleteId(null); }}
                      className="text-[10px] text-red-400 hover:text-red-300 px-1"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-[10px] text-gray-600 hover:text-gray-400 px-1"
                    >
                      No
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(att.id)}
                    className="p-1 text-gray-600 hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {previewImage && (
        <ImagePreviewModal attachment={previewImage} onClose={() => setPreviewImage(null)} />
      )}
    </>
  );
}
