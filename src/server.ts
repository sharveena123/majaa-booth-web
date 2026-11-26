import "./lib/error-capture";

import { consumeLastCapturedError, isBenignClientDisconnect } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { isGalleryObjectPath } from "./lib/gallery/object-path";
import { fetchEphemeralDownloadStatus, startEphemeralDownloadBuild } from "./lib/gallery/ephemeral-download";
import {
  attachmentContentDisposition,
  eventAllZipVolumeFromFilename,
  eventAllLegacyMetaObjectPath,
  eventAllMetaObjectPath,
  eventZipDownloadFilename,
} from "./lib/gallery/event-zip-download";
import {
  fetchPlatformGalleryObject,
  mergeGalleryWorkerEnv,
  resolveGalleryDelivery,
  type GalleryDelivery,
  type GalleryWorkerEnv,
} from "./lib/gallery/resolve-asset-origin";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/** QR codes from the booth still use *.html paths; map them to TanStack routes. */
function galleryLegacyPathRewrite(pathname: string): string | null {
  const hub = pathname.match(/^\/([^/]+)\/index\.html$/i);
  if (hub) return `/${hub[1]}/`;
  const operator = pathname.match(/^\/([^/]+)\/operator\.html$/i);
  if (operator) return `/${operator[1]}/operator`;
  const album = pathname.match(/^\/([^/]+)\/album\.html$/i);
  if (album) return `/${album[1]}/album`;
  const session = pathname.match(/^\/([^/]+)\/([^/]+)\/index\.html$/i);
  if (session) return `/${session[1]}/${session[2]}/`;
  return null;
}

type WorkerEnv = GalleryWorkerEnv;

function workerBindings(env?: WorkerEnv): WorkerEnv {
  const fromGlobal = (globalThis as { __env__?: WorkerEnv }).__env__;
  return mergeGalleryWorkerEnv({ ...fromGlobal, ...env });
}

function eventPrefixFromGalleryPath(pathname: string): string | null {
  const seg = pathname.match(/^\/([^/]+)\//)?.[1];
  return seg ?? null;
}

async function handleDownloadAllApi(request: Request, env?: WorkerEnv): Promise<Response | null> {
  const url = new URL(request.url);
  const statusMatch = url.pathname.match(/^\/([^/]+)\/download-all\/status$/i);
  const startMatch = url.pathname.match(/^\/([^/]+)\/download-all\/start$/i);
  if (!statusMatch?.[1] && !startMatch?.[1]) return null;
  const prefix = (statusMatch?.[1] ?? startMatch?.[1])!;
  const bindings = workerBindings(env);

  if (statusMatch && request.method === "GET") {
    const delivery = await resolveGalleryDelivery(prefix, bindings);
    if (!delivery) {
      return Response.json({ status: "missing", error: "No gallery storage for this event." }, { status: 404 });
    }
    const manifestPath = `/${encodeURIComponent(prefix)}/download-manifest.json`;
    const manifestRes =
      delivery.mode === "platform"
        ? await fetchPlatformGalleryObject(prefix, manifestPath, bindings, { cf: { cacheTtl: 30 } })
        : await fetch(`${delivery.origin}${manifestPath}`, { cf: { cacheTtl: 30 } });
    if (!manifestRes.ok) {
      return Response.json({ status: "missing", error: "Download manifest not found." }, { status: 404 });
    }
    const manifest = (await manifestRes.json()) as object;
    const { normalizeDownloadManifest } = await import("./lib/gallery/download-manifest");
    const normalized = normalizeDownloadManifest(manifest as Parameters<typeof normalizeDownloadManifest>[0]);
    const status = await fetchEphemeralDownloadStatus(prefix, normalized, bindings);
    return Response.json(status, { headers: { "cache-control": "no-store" } });
  }

  if (startMatch && request.method === "POST") {
    const started = await startEphemeralDownloadBuild(prefix, bindings);
    if (!started.ok) {
      return Response.json({ status: "error", message: started.error }, { status: 503 });
    }
    return Response.json({ status: started.status ?? "building" });
  }

  return new Response("Method not allowed", { status: 405 });
}

const EVENT_ZIPS_FOLDER = "event-zips";

/** Public URL `/{prefix}/event-all.zip` or `event-all-2.zip`; durable copy under `event-zips/{prefix}/`. */
function eventAllZipUpstreamPaths(pathname: string): { publicPath: string; durablePath: string; legacyPath: string } | null {
  const m = pathname.match(/^\/([^/]+)\/(event-all(?:-\d+)?\.zip)$/i);
  if (!m) return null;
  const prefix = m[1];
  const file = m[2];
  return {
    publicPath: pathname,
    durablePath: `/${EVENT_ZIPS_FOLDER}/${prefix}/${file}`,
    legacyPath: `/${prefix}/${file}`,
  };
}

async function fetchGalleryUpstream(
  request: Request,
  upstreamBase: string,
  upstreamPath: string,
  method?: string,
): Promise<Response> {
  const url = new URL(request.url);
  const m = method ?? request.method;
  return fetch(`${upstreamBase}${upstreamPath}${url.search}`, { method: m, redirect: "follow" });
}

async function applyEventZipDownloadFilename(
  zipFile: string,
  prefix: string,
  delivery: GalleryDelivery,
  bindings: GalleryWorkerEnv,
  request: Request,
  headers: Headers,
): Promise<void> {
  if (headers.has("content-disposition")) return;
  const volume = eventAllZipVolumeFromFilename(zipFile);
  const metaPaths = [
    eventAllMetaObjectPath(prefix, volume),
    eventAllLegacyMetaObjectPath(prefix, volume),
  ].filter((p): p is string => Boolean(p));

  let metaRes: Response | null = null;
  for (const metaPath of metaPaths) {
    const res =
      delivery.mode === "platform"
        ? await fetchPlatformGalleryObject(prefix, metaPath, bindings, { method: "GET" })
        : await fetchGalleryUpstream(request, delivery.origin, metaPath, "GET");
    if (res.ok) {
      metaRes = res;
      break;
    }
  }
  if (!metaRes?.ok) return;
  try {
    const meta = (await metaRes.json()) as { eventName?: string; volume?: number };
    const eventName = meta.eventName?.trim() || "event";
    const vol = meta.volume ?? volume;
    const filename = eventZipDownloadFilename(eventName, vol);
    headers.set("content-disposition", attachmentContentDisposition(filename));
  } catch {
    /* keep upstream response */
  }
}

async function proxyGalleryObject(request: Request, env?: WorkerEnv): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (!isGalleryObjectPath(url.pathname)) return null;
  const prefix = eventPrefixFromGalleryPath(url.pathname);
  if (!prefix) return null;
  const bindings = workerBindings(env);
  const delivery = await resolveGalleryDelivery(prefix, bindings);
  if (!delivery) return null;

  const zipPaths = eventAllZipUpstreamPaths(url.pathname);
  let res: Response;
  if (delivery.mode === "platform") {
    if (zipPaths) {
      res = await fetchPlatformGalleryObject(prefix, zipPaths.durablePath, bindings, {
        method: request.method,
      });
      if (res.status === 404) {
        res = await fetchPlatformGalleryObject(prefix, zipPaths.legacyPath, bindings, {
          method: request.method,
        });
      }
    } else {
      res = await fetchPlatformGalleryObject(prefix, url.pathname, bindings, { method: request.method });
    }
  } else if (zipPaths) {
    res = await fetchGalleryUpstream(request, delivery.origin, zipPaths.durablePath);
    if (res.status === 404) {
      res = await fetchGalleryUpstream(request, delivery.origin, zipPaths.legacyPath);
    }
  } else {
    res = await fetchGalleryUpstream(request, delivery.origin, url.pathname);
  }

  const headers = new Headers(res.headers);
  headers.set("access-control-allow-origin", "*");
  if (zipPaths && res.ok) {
    const zipFile = zipPaths.publicPath.split("/").pop() ?? "event-all.zip";
    await applyEventZipDownloadFilename(zipFile, prefix, delivery, bindings, request, headers);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const bindings = (env ?? {}) as WorkerEnv | undefined;
      const downloadAllApi = await handleDownloadAllApi(request, bindings);
      if (downloadAllApi) return downloadAllApi;

      const proxied = await proxyGalleryObject(request, bindings);
      if (proxied) return proxied;

      const url = new URL(request.url);
      const rewritten = galleryLegacyPathRewrite(url.pathname);
      const req =
        rewritten != null
          ? new Request(new URL(rewritten + url.search, url.origin), request)
          : request;
      const handler = await getServerEntry();
      const response = await handler.fetch(req, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      if (isBenignClientDisconnect(error)) {
        return new Response(null, { status: 499 });
      }
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
