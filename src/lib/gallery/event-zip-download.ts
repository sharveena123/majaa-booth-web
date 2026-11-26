const EVENT_ZIPS_FOLDER = "event-zips";

export function safeZipStem(name: string): string {
  const s = name.replace(/[^\w.-]+/g, "_").slice(0, 80);
  const trimmed = s.replace(/^_+|_+$/g, "");
  return trimmed || "event";
}

export function eventAllZipVolumeFromFilename(file: string): number {
  const m = /^event-all(?:-(\d+))?\.zip$/i.exec(file);
  if (!m) return 1;
  return m[1] ? Number.parseInt(m[1], 10) : 1;
}

export function eventZipDownloadFilename(eventName: string, volume: number): string {
  const stem = safeZipStem(eventName.trim() || "event");
  if (volume <= 1) return `${stem}.zip`;
  return `${stem} (${volume}).zip`;
}

export function attachmentContentDisposition(filename: string): string {
  const escaped = filename.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `attachment; filename="${escaped}"`;
}

export function eventAllMetaObjectPath(prefix: string, volume: number): string {
  const file = volume <= 1 ? "event-all.meta.json" : `event-all-${volume}.meta.json`;
  return `/${EVENT_ZIPS_FOLDER}/${prefix}/${file}`;
}

/** Older booth copies stored next to gallery HTML under `/{prefix}/`. */
export function eventAllLegacyMetaObjectPath(prefix: string, volume: number): string | null {
  if (volume > 1) return null;
  return `/${prefix}/event-all.meta.json`;
}

type EventAllMetaJson = {
  eventName?: string;
  volume?: number;
};