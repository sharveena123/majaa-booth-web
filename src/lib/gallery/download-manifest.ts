export interface DownloadManifestFile {
  sessionId: string;
  name: string;
  bucket: string;
  sizeBytes?: number;
  size_bytes?: number;
}

export interface DownloadManifest {
  eventName: string;
  files: DownloadManifestFile[];
  totalBytes?: number;
  archiveVersion?: string;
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
    sizeBytes: f.sizeBytes ?? f.size_bytes,
  }));
  const archiveVersion =
    (raw as { archiveVersion?: string; archive_version?: string }).archiveVersion ??
    (raw as { archive_version?: string }).archive_version;
  return {
    eventName: raw.eventName ?? raw.event_name ?? "Gallery",
    files: files.filter((f) => f.sessionId && f.name && f.bucket),
    totalBytes: (raw as { totalBytes?: number; total_bytes?: number }).totalBytes ??
      (raw as { total_bytes?: number }).total_bytes,
    archiveVersion,
  };
}
