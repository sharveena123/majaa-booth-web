export interface DownloadManifestFile {
  sessionId: string;
  name: string;
  bucket: string;
  sizeBytes?: number;
}

export interface DownloadManifest {
  eventName: string;
  files: DownloadManifestFile[];
  totalBytes?: number;
}

export function normalizeDownloadManifest(raw: {
  eventName?: string;
  event_name?: string;
  files?: (DownloadManifestFile & { session_id?: string })[];
}): DownloadManifest {
  const files = (raw.files ?? []).map((f) => ({
    sessionId: f.sessionId ?? f.session_id ?? "",
    name: f.name,
    bucket: f.bucket,
  }));
  return {
    eventName: raw.eventName ?? raw.event_name ?? "Gallery",
    files: files.filter((f) => f.sessionId && f.name && f.bucket),
  };
}
