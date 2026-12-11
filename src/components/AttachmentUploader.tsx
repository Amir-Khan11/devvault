import { useState, useRef } from 'react';
import { Upload, AlertCircle } from 'lucide-react';

interface AttachmentUploaderProps {
  onUpload: (file: File) => Promise<void>;
  quotaPercentage: number;
  disabled?: boolean;
  disabledMessage?: string;
}

export function AttachmentUploader({
  onUpload,
  quotaPercentage,
  disabled = false,
  disabledMessage = 'Save the document first to add attachments',
}: AttachmentUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      if (quotaPercentage >= 95) throw new Error(`Storage almost full (${quotaPercentage.toFixed(0)}%). Cannot upload.`);
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') throw new Error('Only images and PDFs are supported.');
      await onUpload(file);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      setIsDragOver(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); if (!disabled && !uploading) setIsDragOver(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed transition-all ${
        isDragOver ? 'border-vault-accent bg-vault-accent/5' : 'border-vault-border/50'
      } p-3`}
    >
      <div className="flex items-center gap-3">
        <label className={`flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 cursor-pointer transition-colors py-0.5 ${uploading || disabled ? 'opacity-40 pointer-events-none' : ''}`}>
          <Upload size={12} />
          {uploading ? 'Uploading…' : 'Attach file'}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileChange}
            disabled={uploading || disabled}
            className="hidden"
          />
        </label>
        {!disabled && !uploading && (
          <span className="text-[10px] text-gray-700">images & PDFs · drag & drop</span>
        )}
        {disabled && !uploading && (
          <span className="text-[10px] text-gray-700">{disabledMessage}</span>
        )}
        {isDragOver && (
          <span className="text-xs text-vault-accent font-medium ml-auto">Drop to attach</span>
        )}
      </div>
      {error && (
        <div className="mt-2 text-xs text-red-400 flex items-center gap-1.5 bg-red-400/5 rounded px-2 py-1">
          <AlertCircle size={11} /> {error}
        </div>
      )}
    </div>
  );
}
