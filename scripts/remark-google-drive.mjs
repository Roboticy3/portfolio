// Embeds media hosted on Google Drive with ordinary Markdown image syntax:
//
//   ![My video](https://drive.google.com/file/d/FILE_ID/view?usp=sharing)
//
// The file's MIME type is read from Google's direct download endpoint during
// the build, then the image node is rewritten to the matching <img>, <video>,
// or <audio> element. Only public "anyone with the link" files are supported.

const allowedHosts = new Set([
  "drive.google.com",
  "drive.usercontent.google.com",
  "docs.google.com",
]);

const fileIdPattern = /^[\w-]{10,}$/;
const defaultCache = new Map();

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const identifierKey = (identifier) => String(identifier ?? "").trim().toLowerCase();

const directUrl = ({ id, resourceKey }) => {
  const params = new URLSearchParams({ id, export: "view" });
  if (resourceKey) params.set("resourcekey", resourceKey);
  return `https://drive.usercontent.google.com/download?${params}`;
};

function parseDriveFileUrl(url) {
  if (typeof url !== "string" || !url) return null;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!allowedHosts.has(host)) return null;

  // Folder links are intentionally not expanded; only single files are embedded.
  if (/\/(?:folders|folderview)\b/i.test(parsed.pathname)) return null;

  const segments = parsed.pathname.split("/").filter(Boolean);
  let id = null;

  if (segments[0] === "file" && segments[1] === "d") {
    id = segments[2] ?? null;
  } else if (["open", "uc", "download", "thumbnail"].includes(segments[0])) {
    id = parsed.searchParams.get("id");
  }

  if (!id || !fileIdPattern.test(id)) return null;

  return { id, resourceKey: parsed.searchParams.get("resourcekey") };
}

async function mediaTypeFor(file, fetchImpl, cache, warn) {
  const key = `${file.id}\u0000${file.resourceKey ?? ""}`;

  if (!cache.has(key)) {
    const lookup = (async () => {
      const options = { method: "HEAD" };
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
        options.signal = AbortSignal.timeout(10000);
      }

      const response = await fetchImpl(directUrl(file), options);
      if (!response.ok) {
        throw new Error(`Google Drive returned ${response.status} for ${file.id}`);
      }

      const contentType = response.headers?.get?.("content-type");
      if (!contentType) {
        throw new Error(`Google Drive did not report a MIME type for ${file.id}`);
      }

      return contentType.split(";", 1)[0].trim().toLowerCase();
    })().catch((error) => {
      cache.delete(key);
      if (warn) console.warn(`[remark-google-drive] ${error.message}`);
      return null;
    });

    cache.set(key, lookup);
  }

  return cache.get(key);
}

const isRenderableMedia = (mediaType) =>
  Boolean(mediaType && /^(?:image|video|audio)\//.test(mediaType));

const classAttribute = (node) => {
  const existing = node.data?.hProperties?.className;
  const classes = Array.isArray(existing) ? existing : existing ? [existing] : [];
  return classes.length > 0 ? ` class="${escapeHtml(classes.join(" "))}"` : "";
};

const styleAttribute = (node) => {
  const style = node.data?.hProperties?.style;
  return typeof style === "string" && style.trim()
    ? ` style="${escapeHtml(style)}"`
    : "";
};

function mediaHtml(node, src, mediaType) {
  const label = node.alt?.trim();
  const labelAttribute = label
    ? ` aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"`
    : "";
  const attributes = `${labelAttribute}${classAttribute(node)}${styleAttribute(node)}`;
  const escapedSrc = escapeHtml(src);

  if (mediaType.startsWith("video/")) {
    return `<video src="${escapedSrc}" controls playsinline preload="metadata"${attributes}></video>`;
  }

  if (mediaType.startsWith("audio/")) {
    return `<audio src="${escapedSrc}" controls preload="metadata"${attributes}></audio>`;
  }

  return null;
}

function walk(node, callback) {
  callback(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) walk(child, callback);
  }
}

export default function remarkGoogleDrive(options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const cache = options.cache ?? defaultCache;
  const warn = options.warn !== false;

  const resolve = async (url) => {
    const file = parseDriveFileUrl(url);
    if (!file) return null;

    const mediaType = await mediaTypeFor(file, fetchImpl, cache, warn);
    if (!isRenderableMedia(mediaType)) return null;

    return { mediaType, src: directUrl(file) };
  };

  return async (tree) => {
    const definitions = new Map();
    const pendingDefinitions = [];

    // Resolve definitions first so image references can reuse the result.
    walk(tree, (node) => {
      if (node.type !== "definition") return;
      const file = parseDriveFileUrl(node.url);
      if (!file) return;
      pendingDefinitions.push(
        (async () => {
          const mediaType = await mediaTypeFor(file, fetchImpl, cache, warn);
          if (!isRenderableMedia(mediaType)) return;

          node.url = directUrl(file);
          definitions.set(identifierKey(node.identifier), {
            mediaType,
            src: node.url,
          });
        })(),
      );
    });

    await Promise.all(pendingDefinitions);

    async function transformChildren(node) {
      if (!Array.isArray(node.children)) return;

      for (const child of node.children) {
        await transformChildren(child);
      }

      node.children = await Promise.all(
        node.children.map(async (child) => {
          // Keep link-wrapped media as links, matching the local media plugin.
          if (node.type === "link") return child;

          let info = null;
          if (child.type === "image") {
            info = await resolve(child.url);
          } else if (child.type === "imageReference") {
            info = definitions.get(identifierKey(child.identifier)) ?? null;
          }

          if (!info) return child;

          if (child.type === "image" && info.mediaType.startsWith("image/")) {
            child.url = info.src;
            return child;
          }

          const html = mediaHtml(child, info.src, info.mediaType);
          return html ? { type: "html", value: html } : child;
        }),
      );
    }

    await transformChildren(tree);
  };
}
