import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";

import {
  addDownload,
  deleteDownload,
  getDownloads,
  pauseDownload,
  resumeDownload,
} from "../api/downloads";
import type { Download } from "../types/download";

export function useDownloads() {
  const [downloads, setDownloads] = useState<Download[]>([]);

  const refreshDownloads = async () => {
    const latest = await getDownloads();
    setDownloads(latest);
  };

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        const initial = await getDownloads();
        if (isMounted) {
          setDownloads(initial);
        }
      } catch (error) {
        console.error("Failed to load downloads:", error);
      }
    };

    init();

    const unlistenProgress = listen<Partial<Download> & { id: string }>(
      "download-progress",
      (event) => {
        const payload = event.payload;
        setDownloads((prev) =>
          prev.map((download) =>
            download.id === payload.id ? { ...download, ...payload } : download,
          ),
        );
      },
    );

    const unlistenUpdated = listen<Download>("download-updated", (event) => {
      const payload = event.payload;
      setDownloads((prev) =>
        prev.map((download) =>
          download.id === payload.id ? { ...download, ...payload } : download,
        ),
      );
    });

    const unlistenDeleted = listen<string>("download-deleted", (event) => {
      const deletedId = event.payload;
      setDownloads((prev) => prev.filter((download) => download.id !== deletedId));
    });

    return () => {
      isMounted = false;
      Promise.all([unlistenProgress, unlistenUpdated, unlistenDeleted])
        .then((unlisteners) => unlisteners.forEach((unlisten) => unlisten()))
        .catch((error) => console.error("Failed to unlisten download events:", error));
    };
  }, []);

  const add = async (url: string, description: string, savePath?: string) => {
    const id = await addDownload(url, description, savePath);
    await refreshDownloads();
    return id;
  };

  const pause = async (id: string) => {
    await pauseDownload(id);
    await refreshDownloads();
  };

  const resume = async (id: string) => {
    await resumeDownload(id);
    await refreshDownloads();
  };

  const remove = async (id: string) => {
    await deleteDownload(id);
    await refreshDownloads();
  };

  return {
    downloads,
    addDownload: add,
    pauseDownload: pause,
    resumeDownload: resume,
    deleteDownload: remove,
    refreshDownloads,
  };
}
