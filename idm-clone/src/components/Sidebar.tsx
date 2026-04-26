type DownloadFilter =
  | "All Downloads"
  | "Downloading"
  | "Finished"
  | "Paused"
  | "Failed";

interface SidebarProps {
  activeFilter: DownloadFilter;
  onFilterChange: (filter: DownloadFilter) => void;
  counts: {
    active: number;
    paused: number;
    completed: number;
    failed: number;
  };
}

const navItems: DownloadFilter[] = [
  "All Downloads",
  "Downloading",
  "Finished",
  "Paused",
  "Failed",
];

export function Sidebar({ activeFilter, onFilterChange, counts }: SidebarProps) {
  const iconMap: Record<DownloadFilter, string> = {
    "All Downloads": "list",
    Downloading: "download",
    Finished: "check_circle",
    Paused: "pause_circle",
    Failed: "error",
  } as const;

  const getCount = (item: DownloadFilter): number | null => {
    if (item === "Downloading") return counts.active;
    if (item === "Finished") return counts.completed;
    if (item === "Paused") return counts.paused;
    if (item === "Failed") return counts.failed;
    return null;
  };

  return (
    <aside className="w-[200px] flex flex-col bg-[#0F0F1A] border-r border-[#2A2A3E] select-none z-40">
      <div className="p-4">
        <div className="text-[10px] font-bold text-[#6C63FF] tracking-widest uppercase opacity-80">
          Library
        </div>
        <div className="text-[12px] font-extrabold text-slate-100 mt-1 uppercase">
          Management
        </div>
      </div>

      <div className="flex flex-col overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isActive = item === activeFilter;
          const count = getCount(item);

          return (
            <button
              type="button"
              key={item}
              onClick={() => onFilterChange(item)}
              className={`w-full h-8 px-4 flex items-center justify-between text-[11px] font-semibold tracking-wide ${
                isActive
                  ? "bg-[#1A1A2E] border-l-4 border-[#6C63FF] text-white"
                  : "text-slate-500 hover:bg-[#1A1A2E]/50 hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">{iconMap[item]}</span>
                {item}
              </span>
              {count !== null && <span className="text-[10px] font-bold">{count}</span>}
            </button>
          );
        })}

        <div className="mt-6 px-4 mb-2">
          <div className="text-[10px] font-bold text-slate-600 tracking-widest uppercase">
            Categories
          </div>
        </div>
        <button
          type="button"
          className="w-full h-8 px-4 text-slate-500 flex items-center gap-2 hover:bg-[#1A1A2E]/50 text-[11px] font-semibold tracking-wide hover:text-slate-200"
        >
          <span className="material-symbols-outlined text-[16px]">folder</span>
          File Types
        </button>
        <button
          type="button"
          className="w-full h-8 px-4 text-slate-500 flex items-center gap-2 hover:bg-[#1A1A2E]/50 text-[11px] font-semibold tracking-wide hover:text-slate-200"
        >
          <span className="material-symbols-outlined text-[16px]">public</span>
          Sites
        </button>
      </div>
    </aside>
  );
}

export type { DownloadFilter };
