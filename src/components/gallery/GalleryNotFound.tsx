import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GalleryChrome } from "./GalleryChrome";

type Variant = "not_found" | "pending";

export function GalleryNotFound({ variant = "not_found" }: { variant?: Variant }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (variant !== "pending") return;
    const id = window.setInterval(() => setTick((t) => t + 1), 22_000);
    return () => window.clearInterval(id);
  }, [variant]);

  useEffect(() => {
    if (variant === "pending" && tick > 0) window.location.reload();
  }, [tick, variant]);

  const pending = variant === "pending";

  return (
    <GalleryChrome title={pending ? "Your gallery" : "Gallery not found - Please reload "}>
      <div className="mt-6">
        {pending ? (
          <>
            <p className="text-lg font-semibold text-white/90">
              <span className="mr-2 inline-block h-3 w-3 animate-pulse rounded-full bg-[#C084FC] shadow-[0_0_18px_rgba(192,132,252,0.75)]" />
              Still uploading
            </p>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              Your photos are on their way to the cloud.
              <br />
              This page will refresh in about a minute.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-white/60">
              This link may be wrong, the event was removed, or the gallery has not been published yet.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex rounded-full bg-gradient-to-r from-[#9333EA] to-[#C084FC] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Go to MajaaBooth
            </Link>
          </>
        )}
      </div>
    </GalleryChrome>
  );
}
