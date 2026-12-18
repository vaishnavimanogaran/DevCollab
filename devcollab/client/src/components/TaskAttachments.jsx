import { useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileText,
  LoaderCircle,
  Paperclip,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as taskService from '../services/task.service.js';
import { formatFileSize } from '../utils/files.js';

const ACCEPTED_FILES = '.png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.csv,.md';
const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 5;

export default function TaskAttachments({ workspaceId, projectId, task }) {
  const inputRef = useRef(null);
  const [attachments, setAttachments] = useState(task.attachments || []);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`Files must be ${MAX_UPLOAD_MB} MB or smaller.`);
      return;
    }

    setUploading(true);
    setError('');
    try {
      const updated = await taskService.uploadAttachment(
        workspaceId,
        projectId,
        task._id,
        file,
      );
      setAttachments(updated.attachments || []);
      toast.success('File attached');
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not upload this file.');
    } finally {
      setUploading(false);
    }
  };

  const download = async (attachment) => {
    setDownloading(attachment.filename);
    setError('');
    try {
      const blob = await taskService.downloadAttachment(attachment.url);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = attachment.originalName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not download this file.');
    } finally {
      setDownloading('');
    }
  };

  return (
    <section className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Paperclip className="h-4 w-4 text-slate-500" /> Attachments{' '}
          <span className="text-xs font-normal text-slate-400">{attachments.length}</span>
        </h3>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_FILES}
          className="sr-only"
          onChange={upload}
          aria-label="Choose attachment file"
        />
        <button
          type="button"
          className="btn-secondary !px-3 !py-1.5 text-xs"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {uploading ? 'Uploading...' : 'Attach file'}
        </button>
      </div>
      {attachments.length ? (
        <ul className="mt-3 space-y-2">
          {attachments.map((attachment) => (
            <li
              key={attachment.filename}
              className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60"
            >
              <FileText className="h-4 w-4 shrink-0 text-brand-600" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                {attachment.originalName}
              </span>
              <span className="shrink-0 text-[10px] text-slate-400">
                {formatFileSize(attachment.size)}
              </span>
              <button
                type="button"
                className="icon-button !h-7 !w-7"
                onClick={() => download(attachment)}
                disabled={downloading === attachment.filename}
                aria-label={`Download ${attachment.originalName}`}
              >
                {downloading === attachment.filename ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Share a reference file with this task.
        </p>
      )}
      {error && (
        <p className="mt-2 flex items-center gap-1 text-xs text-red-600" role="alert">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
      <p className="mt-2 text-[10px] text-slate-400">
        PNG, JPG, GIF, WEBP, PDF, TXT, CSV, MD · Max {MAX_UPLOAD_MB} MB
      </p>
    </section>
  );
}
