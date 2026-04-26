import { useMemo, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

import { AddUrlDialog } from "./components/AddUrlDialog";
import { DownloadTable } from "./components/DownloadTable";
import { Sidebar, type DownloadFilter } from "./components/Sidebar";
import { SpeedGraph } from "./components/SpeedGraph";
import { useDownloads } from "./hooks/useDownloads";

function App() {
  const { downloads, addDownload, pauseDownload, resumeDownload, deleteDownload } =
    useDownloads();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<"General" | "Speed Graph">(
    "General",
  );
  const [activeFilter, setActiveFilter] = useState<DownloadFilter>("All Downloads");
  const [showAddDialog, setShowAddDialog] = useState(false);

  const selectedDownload = useMemo(
    () => downloads.find((item) => item.id === selectedIds[0]) ?? null,
    [downloads, selectedIds],
  );

  const counts = useMemo(
    () => ({
      active: downloads.filter((item) => item.status === "Active").length,
      paused: downloads.filter((item) => item.status === "Paused").length,
      completed: downloads.filter((item) => item.status === "Completed").length,
      failed: downloads.filter((item) => item.status === "Failed").length,
    }),
    [downloads],
  );

  const queuedCount = useMemo(
    () => downloads.filter((item) => item.status === "Queued").length,
    [downloads],
  );

  const totalSpeed = useMemo(
    () => downloads.reduce((sum, item) => sum + item.speed, 0),
    [downloads],
  );

  const filteredDownloads = useMemo(() => {
    const byFilter = downloads.filter((item) => {
      if (activeFilter === "All Downloads") return true;
      if (activeFilter === "Downloading") return item.status === "Active";
      if (activeFilter === "Finished") return item.status === "Completed";
      if (activeFilter === "Paused") return item.status === "Paused";
      if (activeFilter === "Failed") return item.status === "Failed";
      return true;
    });

    const query = searchInput.trim().toLowerCase();
    if (!query) return byFilter;
    return byFilter.filter(
      (item) =>
        item.filename.toLowerCase().includes(query) ||
        item.url.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query),
    );
  }, [downloads, activeFilter, searchInput]);

  const handleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id]));
  };

  const onPause = async () => {
    if (!selectedDownload) return;
    await pauseDownload(selectedDownload.id);
  };

  const onResume = async () => {
    if (!selectedDownload) return;
    await resumeDownload(selectedDownload.id);
  };

  const onDelete = async () => {
    if (!selectedDownload) return;
    await deleteDownload(selectedDownload.id);
    setSelectedIds([]);
  };

  const onAddFromDialog = async (
    url: string,
    description: string,
    savePath: string,
  ) => {
    await addDownload(url, description || "New download", savePath);
  };

  const windowApi = getCurrentWindow();

  const toolbarButtonClass =
    "flex flex-col items-center justify-center gap-0.5 group hover:bg-[#1A1A2E] px-3 py-1 transition-colors text-[9px] uppercase font-bold tracking-tighter text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="h-screen w-full bg-[#13121b] text-[#e4e1ee] overflow-hidden flex flex-col font-['Segoe_UI',system-ui,sans-serif]">
      <div
        data-tauri-drag-region
        className="h-8 bg-[#08080F] border-b border-[#2A2A3E] flex items-center justify-between px-3 select-none drag-region"
      >
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold tracking-widest text-slate-400">IDM</span>
          <span className="text-[10px] text-slate-600">v1.0.0 (64-bit)</span>
        </div>
        <div className="flex items-center h-full no-drag">
          <button
            type="button"
            className="h-full px-4 flex items-center justify-center text-slate-400 hover:bg-[#2A2A3E] hover:text-white transition-colors"
            onClick={() => windowApi.minimize()}
            aria-label="Minimize"
          >
            <span className="material-symbols-outlined text-[14px]">minimize</span>
          </button>
          <button
            type="button"
            className="h-full px-4 flex items-center justify-center text-slate-400 hover:bg-[#2A2A3E] hover:text-white transition-colors"
            onClick={() => windowApi.toggleMaximize()}
            aria-label="Maximize"
          >
            <span className="material-symbols-outlined text-[14px]">
              check_box_outline_blank
            </span>
          </button>
          <button
            type="button"
            className="h-full px-4 flex items-center justify-center text-slate-400 hover:bg-red-600 hover:text-white transition-colors"
            onClick={() => windowApi.close()}
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>
        </div>
      </div>

      <header className="flex flex-col w-full h-20 bg-[#141420] border-b border-[#2A2A3E]">
        <nav className="flex items-center h-7 px-2 gap-4 text-xs uppercase tracking-tight">
          <span className="text-white font-bold border-b-2 border-[#6C63FF]">File</span>
          <span className="text-slate-400 hover:text-slate-200">Downloads</span>
          <span className="text-slate-400 hover:text-slate-200">View</span>
          <span className="text-slate-400 hover:text-slate-200">Options</span>
          <span className="text-slate-400 hover:text-slate-200">Help</span>
        </nav>
        <div className="flex items-center h-[52px] px-4 gap-2 bg-[#1A1A2E]/30">
          <button type="button" className={toolbarButtonClass} onClick={() => setShowAddDialog(true)}>
            <span className="material-symbols-outlined text-[#6C63FF] text-[18px]">add</span>
            <span className="group-hover:text-white">Add URL</span>
          </button>
          <button type="button" className={toolbarButtonClass} onClick={onResume} disabled={!selectedDownload}>
            <span className="material-symbols-outlined text-green-400 text-[18px]">
              play_arrow
            </span>
            <span className="group-hover:text-white">Resume</span>
          </button>
          <button type="button" className={toolbarButtonClass} onClick={onPause} disabled={!selectedDownload}>
            <span className="material-symbols-outlined text-orange-400 text-[18px]">pause</span>
            <span className="group-hover:text-white">Pause</span>
          </button>
          <button type="button" className={toolbarButtonClass} onClick={onDelete} disabled={!selectedDownload}>
            <span className="material-symbols-outlined text-red-400 text-[18px]">delete</span>
            <span className="group-hover:text-white">Delete</span>
          </button>
          <div className="h-8 w-px bg-[#2A2A3E]" />
          <button type="button" className={toolbarButtonClass}>
            <span className="material-symbols-outlined text-slate-400 group-hover:text-white text-[18px]">
              settings
            </span>
            <span className="group-hover:text-white">Settings</span>
          </button>

          <div className="ml-auto flex items-center bg-[#0F0F1A] border border-[#2A2A3E] px-2 py-1 gap-2 w-[240px]">
            <span className="material-symbols-outlined text-slate-500 text-sm">search</span>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.currentTarget.value)}
              className="bg-transparent border-none focus:ring-0 text-xs w-full text-[#e4e1ee] focus:outline-none"
              placeholder="Search Downloads..."
              type="text"
            />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeFilter={activeFilter} onFilterChange={setActiveFilter} counts={counts} />

        <main className="flex-1 flex flex-col bg-[#13121b] overflow-hidden">
          <div className="h-10 bg-[#141420] flex items-center px-2 border-b border-[#2A2A3E] gap-1">
            {(["General", "Speed Graph"] as const).map((tab) => (
              <button
                type="button"
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                className={`px-4 h-full text-[11px] uppercase tracking-wide ${
                  activeSubTab === tab
                    ? "border-b-2 border-[#6C63FF] text-[#c4c0ff] font-bold"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeSubTab === "Speed Graph" ? (
            <SpeedGraph downloads={filteredDownloads} />
          ) : (
            <DownloadTable
              downloads={filteredDownloads}
              selectedIds={selectedIds}
              onSelect={handleSelect}
            />
          )}
        </main>
      </div>

      <footer className="h-7 bg-[#08080F] border-t border-[#2A2A3E] flex items-center justify-between px-4 text-[10px] uppercase font-bold tracking-tighter">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-green-500" />
            <span className="text-[#6C63FF]">System Ready</span>
          </div>
          <div className="h-3 w-px bg-[#2A2A3E]" />
          <span className="text-slate-500">Active: {counts.active}</span>
          <span className="text-slate-500">Queued: {queuedCount}</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-slate-500">Total Speed: {(totalSpeed / 1024).toFixed(1)} KB/s</span>
          <span className="text-slate-500">Free Disk: -- GB</span>
        </div>
      </footer>

      <AddUrlDialog
        isOpen={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        onAdd={onAddFromDialog}
      />
    </div>
  );
}

export default App;
