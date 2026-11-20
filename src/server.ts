import "./lib/error-capture";

import { consumeLastCapturedError, isBenignClientDisconnect } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { isGalleryObjectPath } from "./lib/gallery/object-path";
import { buildDownloadAllZipResponse, canBuildDownloadAllZip } from "./lib/gallery/download-all-zip";
import {
  resolveGalleryAssetOrigin,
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
  return { ...fromGlobal, ...env };
}

function eventPrefixFromGalleryPath(pathname: string): string | null {
  const seg = pathname.match(/^\/([^/]+)\//)?.[1];
  return seg ?? null;
}

/** Serve hub.json + session media from each org's gallery bucket public domain (resolved per event prefix). */
async function handleDownloadAllZip(request: Request, env?: WorkerEnv): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const match = new URL(request.url).pathname.match(/^\/([^/]+)\/download-all\.zip$/i);
  if (!match?.[1]) return null;
  const bindings = workerBindings(env);
  if (request.method === "HEAD") {
    const ok = await canBuildDownloadAllZip(match[1], bindings);
    return new Response(null, {
      status: ok ? 200 : 404,
      headers: { "content-type": "application/zip", "cache-control": "no-store" },
    });
  }
  return buildDownloadAllZipResponse(match[1], bindings);
}

async function proxyGalleryObject(request: Request, env?: WorkerEnv): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (!isGalleryObjectPath(url.pathname)) return null;
  const prefix = eventPrefixFromGalleryPath(url.pathname);
  if (!prefix) return null;
  const bindings = workerBindings(env);
  const upstreamBase = await resolveGalleryAssetOrigin(prefix, bindings);
  if (!upstreamBase) return null;
  const upstream = `${upstreamBase}${url.pathname}${url.search}`;
  const res = await fetch(upstream, { method: request.method, redirect: "follow" });
  const headers = new Headers(res.headers);
  headers.set("access-control-allow-origin", "*");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const bindings = (env ?? {}) as WorkerEnv | undefined;
      const downloadAll = await handleDownloadAllZip(request, bindings);
      if (downloadAll) return downloadAll;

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
