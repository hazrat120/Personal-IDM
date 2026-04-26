import {
  Archive,
  Download,
  Film,
  FileText,
  HardDrive,
  Terminal,
} from "lucide-react";

import type { Download as DownloadType, DownloadStatus } from "../types/download";

interface DownloadTableProps {
  downloads: DownloadType[];
  selectedIds: string[];
  onSelect: (id: string) => void;
}

const statusBadgeMap: Record<DownloadStatus, string> = {
  Queued: "bg-slate-800 text-slate-400 border border-slate-600",
  Active: "bg-[#6C63FF]/20 text-[#c4c0ff] border border-[#6C63FF]/50",
  Paused: "bg-orange-900/20 text-orange-400 border border-orange-400/50",
  Completed: "bg-green-900/20 text-green-400 border border-green-400/50",
  Failed: "bg-red-900/20 text-red-400 border border-red-400/50",
};

const progressFillMap: Record<DownloadStatus, string> = {
  Queued: "bg-slate-600",
  Active: "bg-[#6C63FF] relative overflow-hidden",
  Paused: "bg-slate-600",
  Completed: "bg-green-500",
  Failed: "bg-red-500",
};

function getFileIcon(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  if (["iso", "img"].includes(extension)) return HardDrive;
  if (["zip", "rar", "7z"].includes(extension)) return Archive;
  if (["mp4", "mkv", "avi"].includes(extension)) return Film;
  if (["exe", "msi"].includes(extension)) return Terminal;
  if (extension === "pdf") return FileText;
  return Download;
}

function formatSize(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function formatSpeed(bps: number): string {
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
  return `${(bps / 1024).toFixed(2)} KB/s`;
}

function formatTime(seconds: number | null): string {
  if (seconds === null || seconds < 0) return "--:--";
  const total = Math.floor(seconds);
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = total % 60;

  const pad = (value: number) => value.toString().padStart(2, "0");
  if (hh > 0) return `${pad(hh)}:${pad(mm)}:${pad(ss)}`;
  return `${pad(mm)}:${pad(ss)}`;
}

export function DownloadTable({ downloads, selectedIds, onSelect }: DownloadTableProps) {
  return (
    <div className="flex-1 overflow-auto custom-scrollbar">
      <table className="w-full border-collapse">
        <thead className="sticky top-0 bg-[#1A1A2E] z-10">
          <tr className="h-8 border-b border-[#2A2A3E]">
            <th className="w-8 px-2" />
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 border-r border-[#2A2A3E]/50">
              Filename
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-24 border-r border-[#2A2A3E]/50">
              Size
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-48 border-r border-[#2A2A3E]/50">
              Progress
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-28 border-r border-[#2A2A3E]/50">
              Speed
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-28 border-r border-[#2A2A3E]/50">
              Time Left
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-32 border-r border-[#2A2A3E]/50">
              Status
            </th>
            <th className="text-left px-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400">
              Description
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#2A2A3E]/30">
          {downloads.map((item) => {
            const Icon = getFileIcon(item.filename);
            const isSelected = selectedIds.includes(item.id);
            const total = item.total_size > 0 ? item.total_size : 1;
            const progressPercent = Math.min(100, (item.downloaded / total) * 100);

            return (
              <tr
                key={item.id}
                className={`h-10 transition-colors hover:bg-[#1A1A2E]/50 cursor-pointer ${
                  isSelected ? "bg-[#1A1A2E]" : ""
                }`}
                onClick={() => onSelect(item.id)}
              >
                <td className="px-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSelect(item.id)}
                    className="h-3 w-3 border border-[#2A2A3E] bg-[#0F0F1A] appearance-none checked:bg-[#6C63FF] checked:border-[#6C63FF]"
                  />
                </td>
                <td className="px-2">
                  <span className="flex items-center gap-2 min-w-0 font-mono text-[12px]">
                    <Icon size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{item.filename}</span>
                  </span>
                </td>
                <td className="px-2 font-mono text-[12px] text-slate-400">
                  {formatSize(item.total_size)}
                </td>
                <td className="px-2">
                  <div className="flex flex-col gap-1">
                    <div className="w-full bg-[#1A1A2E] h-1.5 overflow-hidden">
                      <div
                        className={`h-full ${progressFillMap[item.status]}`}
                        style={{ width: `${progressPercent}%` }}
                      >
                        {item.status === "Active" && (
                          <span className="absolute inset-0 animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>{progressPercent.toFixed(0)}%</span>
                      <span>
                        {formatSize(item.downloaded)} / {formatSize(item.total_size)}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-2 font-mono text-[12px] text-slate-300">
                  {formatSpeed(item.speed)}
                </td>
                <td className="px-2 font-mono text-[12px] text-slate-300">
                  {formatTime(item.time_left)}
                </td>
                <td className="px-2">
                  <span
                    className={`inline-flex h-5 items-center px-2 text-[10px] font-bold uppercase ${statusBadgeMap[item.status]}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="px-2 text-slate-400 text-[11px] truncate">
                  {item.error_message ? item.error_message : item.description}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
