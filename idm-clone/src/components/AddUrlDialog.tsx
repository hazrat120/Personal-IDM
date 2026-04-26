import { useMemo, useState } from "react";

import { selectSaveFolder } from "../api/downloads";

interface AddUrlDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (url: string, description: string, savePath: string) => void | Promise<void>;
}

function extractFilename(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "download.bin";
  const clean = trimmed.split("?")[0].split("#")[0];
  const name = clean.split("/").filter(Boolean).pop();
  return name && name.length > 0 ? name : "download.bin";
}

export function AddUrlDialog({ isOpen, onClose, onAdd }: AddUrlDialogProps) {
  const [url, setUrl] = useState("");
  const [savePath, setSavePath] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filenamePreview = useMemo(() => extractFilename(url), [url]);

  if (!isOpen) return null;

  const validateUrl = (value: string): string => {
    const trimmed = value.trim();
    if (!trimmed) return "URL is required.";
    if (!(trimmed.startsWith("http://") || trimmed.startsWith("https://"))) {
      return "URL must start with http:// or https://";
    }
    return "";
  };

  const handleClose = () => {
    setError("");
    onClose();
  };

  const handleBrowse = async () => {
    const selected = await selectSaveFolder();
    if (selected) {
      setSavePath(selected);
    }
  };

  const handleSubmit = async () => {
    const urlError = validateUrl(url);
    if (urlError) {
      setError(urlError);
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      await onAdd(url.trim(), description.trim(), savePath.trim());
      setUrl("");
      setDescription("");
      setSavePath("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
      <div className="bg-[#1A1A2E] border border-[#2A2A3E] w-[520px] p-0">
        <div className="h-9 bg-[#141420] border-b border-[#2A2A3E] px-3 flex items-center justify-between">
          <span className="text-sm font-bold text-[var(--text-primary)]">Add New Download</span>
          <button
            onClick={handleClose}
            className="h-full px-2 text-slate-400 hover:text-white"
            aria-label="Close dialog"
          >
            X
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <input
              value={url}
              onChange={(e) => {
                setUrl(e.currentTarget.value);
                if (error) setError("");
              }}
              placeholder="https://example.com/file.zip"
              className={`w-full h-9 px-3 font-mono text-sm bg-[#0F0F1A] border text-[var(--text-primary)] placeholder:text-slate-500 focus:outline-none ${
                error ? "border-red-500" : "border-[#2A2A3E]"
              }`}
            />
            <span className="text-xs text-slate-400">Will save as: {filenamePreview}</span>
            {error && <span className="text-xs text-red-400">{error}</span>}
          </div>

          <div className="flex items-center gap-2">
            <input
              value={savePath}
              onChange={(e) => setSavePath(e.currentTarget.value)}
              placeholder="Save location..."
              className="flex-1 h-9 px-3 font-mono text-sm bg-[#0F0F1A] border border-[#2A2A3E] text-[var(--text-primary)] placeholder:text-slate-500 focus:outline-none focus:border-[#6C63FF]"
            />
            <button
              onClick={handleBrowse}
              className="h-9 px-3 border border-[#2A2A3E] bg-[#141420] text-xs font-bold uppercase text-slate-300 hover:bg-[#1A1A2E]"
            >
              Browse
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 uppercase">Description (optional)</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
              placeholder="Short note..."
              className="w-full h-9 px-3 text-sm bg-[#0F0F1A] border border-[#2A2A3E] text-[var(--text-primary)] placeholder:text-slate-500 focus:outline-none focus:border-[#6C63FF]"
            />
          </div>
        </div>

        <div className="h-10 bg-[#0F0F1A] border-t border-[#2A2A3E] flex justify-end gap-2 px-3 items-center">
          <button onClick={handleClose} className="text-slate-400 hover:text-white text-xs uppercase">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="h-7 bg-[#6C63FF] text-white px-4 font-bold uppercase text-xs disabled:opacity-50"
          >
            Start Download
          </button>
        </div>
      </div>
    </div>
  );
}
