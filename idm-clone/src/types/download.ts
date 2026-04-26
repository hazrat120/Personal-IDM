export type DownloadStatus =
  | "Queued"
  | "Active"
  | "Paused"
  | "Completed"
  | "Failed";

export interface Download {
  id: string;
  url: string;
  filename: string;
  save_path: string;
  description: string;
  total_size: number;
  downloaded: number;
  speed: number;
  status: DownloadStatus;
  time_left: number | null;
  added_at: string;
  error_message: string | null;
}
