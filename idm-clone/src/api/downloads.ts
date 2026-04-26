import { invoke } from "@tauri-apps/api/core";

import type { Download } from "../types/download";

export const addDownload = (
  url: string,
  description: string,
  savePath?: string,
) =>
  invoke<string>("add_download", {
    url,
    description,
    savePath: savePath && savePath.trim().length > 0 ? savePath : null,
  });

export const pauseDownload = (id: string) => invoke("pause_download", { id });

export const resumeDownload = (id: string) => invoke("resume_download", { id });

export const deleteDownload = (id: string) => invoke("delete_download", { id });

export const getDownloads = () => invoke<Download[]>("get_downloads");

export const selectSaveFolder = () =>
  invoke<string | null>("select_save_folder");
