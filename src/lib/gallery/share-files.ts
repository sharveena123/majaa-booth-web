/** Mirrors booth `guest_share_files` — hide operator-only assets on the guest page. */

function isAiPhotoShareSession(files: string[]): boolean {
  return (
    files.includes("ai_print.jpg") &&
    (files.includes("ai_capture.jpg") || files.includes("ai_photo.jpg"))
  );
}

function isLenticularShareSession(files: string[]): boolean {
  return (
    files.some((f) => f.startsWith("lenticular_preview.")) ||
    files.some((f) => /^lenticular_frame_\d+\.jpg$/i.test(f))
  );
}

function isLenticularAiShareSession(files: string[]): boolean {
  return isLenticularShareSession(files) && files.includes("ai_photo.jpg");
}

function isLenticularTwoPoseShareSession(files: string[]): boolean {
  return (
    isLenticularShareSession(files) &&
    files.includes("lenticular_frame_1.jpg") &&
    files.includes("lenticular_frame_2.jpg") &&
    !files.includes("ai_photo.jpg")
  );
}

const LENTICULAR_PREDEFINED_FILE = "lenticular_predefined.jpg";

/** Canonical staged name, or legacy upload basename. */
export function lenticularPredefinedShareName(files: string[]): string | undefined {
  if (!isLenticularShareSession(files) || isLenticularAiShareSession(files) || isLenticularTwoPoseShareSession(files)) {
    return undefined;
  }
  if (files.includes(LENTICULAR_PREDEFINED_FILE)) return LENTICULAR_PREDEFINED_FILE;
  const frames = files.filter((f) => /^lenticular_frame_\d+\.jpg$/i.test(f));
  if (frames.length !== 1) return undefined;
  return files.find(
    (f) =>
      /\.jpe?g$/i.test(f) &&
      !/^lenticular_frame_\d+\.jpg$/i.test(f) &&
      !["ai_photo.jpg", "ai_capture.jpg", "lenticular_print.jpg", "print.jpg", "video_poster.jpg"].includes(f),
  );
}

export function guestShareFileNames(files: string[]): string[] {
  const singlePhoto =
    poseCaptureCount(files) <= 1 &&
    files.includes("composite.jpg") &&
    !files.some((f) => f === "video.mp4" || f.startsWith("boomerang."));
  const aiSession = isAiPhotoShareSession(files);
  const lenticular = isLenticularShareSession(files);

  return files.filter((f) => {
    if (f === "print.jpg" || f === "video_poster.jpg" || f === "lenticular_print.jpg") return false;
    if (f === "ai_photo.jpg" && !aiSession && !isLenticularAiShareSession(files)) return false;
    if (f === "composite.jpg" && aiSession && files.includes("ai_print.jpg")) return false;
    if (lenticular) {
      if (f === "animation.gif" || f === "animation.mp4" || f === "composite.jpg" || f === "ai_print.jpg") return false;
      if (f === "lenticular_frame_2.jpg" && isLenticularAiShareSession(files)) return false;
    }
    if (singlePhoto && (f === "animation.gif" || f === "animation.mp4")) return false;
    return true;
  });
}

/** Same block order as booth `gallery_share_blocks` on static bucket session pages. */
export function orderGuestShareFiles(input: string[]): string[] {
  const files = guestShareFileNames(input);
  const consumed = new Set<string>();
  const out: string[] = [];

  const take = (name: string) => {
    if (!files.includes(name) || consumed.has(name)) return;
    consumed.add(name);
    out.push(name);
  };

  const takeAnimationStems = (stems: string[]) => {
    for (const stem of stems) {
      if (stem !== "video") take(`${stem}.gif`);
      take(stem === "video" ? "video.mp4" : `${stem}.mp4`);
    }
  };

  const takeSortedPoses = () => {
    const poses: { n: number; name: string }[] = [];
    for (const f of files) {
      const cap = numberedStill("capture_", f);
      const lent = numberedStill("lenticular_frame_", f);
      if (cap != null) poses.push({ n: cap, name: f });
      else if (lent != null) poses.push({ n: lent, name: f });
    }
    poses.sort((a, b) => a.n - b.n);
    for (const { name } of poses) take(name);
  };

  const takeStrips = () => {
    take("composite.jpg");
    take("ai_print.jpg");
  };

  const takeRemaining = () => {
    for (const f of files) {
      if (consumed.has(f)) continue;
      const stem = f.includes(".") ? f.slice(0, f.lastIndexOf(".")) : f;
      if (animationGroup(stem)) continue;
      take(f);
    }
  };

  if (isAiPhotoShareSession(files) && !isLenticularShareSession(files)) {
    take("ai_capture.jpg");
    take("ai_photo.jpg");
    take("ai_print.jpg");
    takeRemaining();
    return out;
  }

  if (isLenticularShareSession(files)) {
    takeAnimationStems(["lenticular_preview"]);
    if (isLenticularAiShareSession(files)) {
      take("lenticular_frame_1.jpg");
      take("ai_photo.jpg");
    } else if (isLenticularTwoPoseShareSession(files)) {
      take("lenticular_frame_1.jpg");
      take("lenticular_frame_2.jpg");
    } else {
      take("lenticular_frame_1.jpg");
      const predefined = lenticularPredefinedShareName(files);
      if (predefined) take(predefined);
    }
    takeRemaining();
    return out;
  }

  if (isMultiShotStandardPhoto(files)) {
    takeAnimationStems(["animation"]);
    takeSortedPoses();
    takeStrips();
    takeRemaining();
    return out;
  }

  if (isVideoOnlySession(files)) {
    takeAnimationStems(["video"]);
    takeRemaining();
    return out;
  }

  takeAnimationStems(["lenticular_preview", "boomerang", "video", "animation"]);
  takeSortedPoses();
  takeStrips();
  takeRemaining();
  return out;
}

function poseCaptureCount(files: string[]): number {
  return files.filter((f) => {
    const lower = f.toLowerCase();
    return lower.startsWith("capture_") && lower.endsWith(".jpg");
  }).length;
}

function isMultiShotStandardPhoto(files: string[]): boolean {
  return poseCaptureCount(files) >= 2 && files.includes("composite.jpg");
}

function isVideoOnlySession(files: string[]): boolean {
  return files.includes("video.mp4") && poseCaptureCount(files) === 0;
}

function numberedStill(prefix: string, file: string): number | undefined {
  const lower = file.toLowerCase();
  if (!lower.startsWith(prefix) || !lower.endsWith(".jpg")) return undefined;
  const n = Number(file.slice(prefix.length, file.length - 4));
  return Number.isFinite(n) ? n : undefined;
}

function animationGroup(stem: string): boolean {
  return stem === "video" || stem === "animation" || stem === "lenticular_preview" || stem === "boomerang";
}

export type ShareDisplayItem =
  | { kind: "media"; file: string }
  | { kind: "animation"; stem: string; gif?: string; mp4?: string };

/** Collapse gif+mp4 pairs into one figure (preview GIF + dual downloads), like static bucket pages. */
export function buildGuestShareDisplayItems(input: string[]): ShareDisplayItem[] {
  const ordered = orderGuestShareFiles(input);
  const items: ShareDisplayItem[] = [];
  const consumed = new Set<string>();

  for (const file of ordered) {
    if (consumed.has(file)) continue;
    const stem = file.includes(".") ? file.slice(0, file.lastIndexOf(".")) : file;
    if (animationGroup(stem)) {
      const gif = stem === "video" ? undefined : `${stem}.gif`;
      const mp4 = stem === "video" ? "video.mp4" : `${stem}.mp4`;
      const gifOk = Boolean(gif && ordered.includes(gif));
      const mp4Ok = ordered.includes(mp4);
      if (gifOk && gif) consumed.add(gif);
      if (mp4Ok) consumed.add(mp4);
      if (gifOk || mp4Ok) {
        items.push({
          kind: "animation",
          stem,
          ...(gifOk && gif ? { gif } : {}),
          ...(mp4Ok ? { mp4 } : {}),
        });
      }
      continue;
    }
    items.push({ kind: "media", file });
  }
  return items;
}

export function animationDownloadMp4Label(stem: string): string {
  return stem === "video" ? "Download video" : "Download video (MP4)";
}

/** Same filenames as booth `is_photostrip_share_file` — tall strip layout on guest share pages. */
export function isPhotostripShareFile(file: string): boolean {
  switch (file.toLowerCase()) {
    case "composite.jpg":
    case "ai_print.jpg":
    case "print.jpg":
    case "lenticular_print.jpg":
      return true;
    default:
      return false;
  }
}

export function captionForFile(file: string, allFiles?: string[]): string {
  const stem = file.includes(".") ? file.slice(0, file.lastIndexOf(".")) : file;
  if (stem === "lenticular_predefined") return "Photo";
  if (allFiles && lenticularPredefinedShareName(allFiles) === file) return "Photo";
  if (stem === "ai_capture") return "Original";
  if (stem === "ai_photo") return "AI photo";
  const cap = stem.match(/^capture_(\d+)$/);
  if (cap) return `Photo ${cap[1]}`;
  const lent = stem.match(/^lenticular_frame_(\d+)$/);
  if (lent) return `Pose ${lent[1]}`;
  switch (stem) {
    case "composite":
    case "ai_print":
      return "Photo strip";
    case "video":
      return "Your video";
    case "animation":
    case "lenticular_preview":
      return "Animation";
    case "boomerang":
      return "Boomerang";
    case "lenticular_print":
      return "Print";
    default:
      return "Your photo";
  }
}

/** Same labels as static hub cards (`session_label` in booth Rust). */
export function sessionLabel(sessionId: string): string {
  const parts = sessionId.split("-");
  if (parts.length >= 2) {
    const stamp = `${parts[0]}-${parts[1]}`;
    const m = stamp.match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/);
    if (m) {
      const dt = new Date(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3]),
        Number(m[4]),
        Number(m[5]),
      );
      const month = dt.toLocaleString("en-US", { month: "short" });
      const day = dt.getDate();
      const time = dt.toLocaleString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
      return `${month} ${day} · ${time}`;
    }
  }
  return "Session";
}
