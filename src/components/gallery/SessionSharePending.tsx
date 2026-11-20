import { GalleryChrome } from "./GalleryChrome";

export function SessionSharePending() {
  return (
    <GalleryChrome title="Your photos">
      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-purple-400/30 border-t-purple-300" />
        <p className="text-sm text-white/60">Loading your session…</p>
      </div>
    </GalleryChrome>
  );
}