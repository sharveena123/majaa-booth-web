import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { isGalleryReservedPrefix } from "@/lib/gallery/constants";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";

export const Route = createFileRoute("/$eventPrefix")({
  beforeLoad: ({ params }) => {
    if (isGalleryReservedPrefix(params.eventPrefix)) throw notFound();
  },
  notFoundComponent: GalleryNotFound,
  component: () => <Outlet />,
});
