import { useRef, useState } from 'react';
import api from '../api/client';
import { optimizeReceiptFile } from '../utils/imageOptimize';

export default function ReceiptUploader({ attachments = [], onChange, disabled }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError('');
    setBusy(true);
    try {
      const prepared = [];
      for (const f of files) {
        const { file, optimized } = await optimizeReceiptFile(f);
        prepared.push({ file, optimized });
      }
      const form = new FormData();
      prepared.forEach(({ file, optimized }) => {
        form.append('files', file);
        form.append('optimized', String(optimized));
      });
      // multer reads body fields; set optimized once for simplicity
      form.set('optimized', String(prepared.some((p) => p.optimized)));

      const { data } = await api.post('/uploads', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onChange([...(attachments || []), ...data.files]);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function removeAt(idx) {
    onChange(attachments.filter((_, i) => i !== idx));
  }

  return (
    <div>
      <div
        className={`dropzone ${dragOver ? 'dragover' : ''}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
      >
        {busy
          ? 'Optimizing & uploading…'
          : 'Tap to take photo / choose files, or drag & drop (JPEG, PNG, HEIC, PDF)'}
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif,application/pdf"
          capture="environment"
          multiple
          hidden
          disabled={disabled || busy}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {error && <div className="alert alert-error" style={{ marginTop: 8 }}>{error}</div>}
      {!!attachments?.length && (
        <div className="receipts">
          {attachments.map((att, idx) => {
            const isPdf =
              att.mimeType === 'application/pdf' || /\.pdf$/i.test(att.originalName || '');
            return (
              <div key={att.filename || idx} style={{ position: 'relative' }}>
                {isPdf ? (
                  <a className="receipt-file" href={att.path} target="_blank" rel="noreferrer">
                    PDF
                    <br />
                    {(att.originalName || 'file').slice(0, 10)}
                  </a>
                ) : (
                  <a href={att.path} target="_blank" rel="noreferrer">
                    <img className="receipt-thumb" src={att.path} alt={att.originalName || 'receipt'} />
                  </a>
                )}
                {!disabled && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ position: 'absolute', top: -6, right: -6, padding: '0 6px' }}
                    onClick={() => removeAt(idx)}
                    aria-label="Remove attachment"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
