// Embeds media hosted on Google Drive with ordinary Markdown image syntax:
//
//   ![My video](https://drive.google.com/file/d/FILE_ID/view?usp=sharing)
//
// Google blocks cross-origin <video>/<audio> src requests with ORB, so videos,
// audio, and native Drive files are embedded with Drive's own /preview iframe.
// Images use Drive's thumbnail endpoint, which allows cross-origin <img> loads.
//
// The MIME type comes from Drive's preview page ("docs-dm"), falling back to
// the direct download endpoint's Content-Type header.

const allowedHosts = new Set([
  "drive.google.com",
  "drive.usercontent.google.com",
  "docs.google.com",
]);

const fileIdPattern = /^[\w-]{10,}$/;
const mimePattern = /"docs-dm"\s*:\s*"([^"]+)"/;
const defaultCache = new Map();

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const identifierKey = (identifier) => String(identifier ?? "").trim().toLowerCase();

const withResourceKey = (params, resourceKey) => {
  if (resourceKey) params.set("resourcekey", resourceKey);
  return params;
};

const viewUrl = ({ id, resourceKey }) => {
  const params = withResourceKey(new URLSearchParams(), resourceKey);
  const suffix = params.toString();
  return `https://drive.google.com/file/d/${id}/view${suffix ? `?${suffix}` : ""}`;
};

const previewUrl = ({ id, resourceKey }) => {
  const params = withResourceKey(new URLSearchParams(), resourceKey);
  const suffix = params.toString();
  return `https://drive.google.com/file/d/${id}/preview${suffix ? `?${suffix}` : ""}`;
};

const directUrl = ({ id, resourceKey }) => {
  const params = withResourceKey(new URLSearchParams({ id, export: "view" }), resourceKey);
  return `https://drive.usercontent.google.com/download?${params}`;
};

const thumbnailUrl = ({ id, resourceKey }) => {
  const params = withResourceKey(new URLSearchParams({ id, sz: "s4000" }), resourceKey);
  return `https://drive.google.com/thumbnail?${params}`;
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
  } else if (segments[0] === "videos" && segments[1] === "d" && host === "docs.google.com") {
    // Google-native videos in a Drive folder link here instead of /file/d/.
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
      const options = { headers: { Accept: "text/html" } };
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
        options.signal = AbortSignal.timeout(10000);
      }

      // The preview page reports Drive's own MIME type, including for large
      // files that the direct endpoint hides behind a virus-scan warning.
      const previewResponse = await fetchImpl(viewUrl(file), options);
      if (previewResponse.ok && typeof previewResponse.text === "function") {
        const match = (await previewResponse.text()).match(mimePattern);
        if (match?.[1]) return match[1].trim().toLowerCase();
      }

      // Fallback for files whose preview page does not expose docs-dm.
      const directResponse = await fetchImpl(directUrl(file), {
        ...options,
        method: "HEAD",
        headers: undefined,
      });
      if (!directResponse.ok) {
        throw new Error(`Google Drive returned ${directResponse.status} for ${file.id}`);
      }

      const contentType = directResponse.headers?.get?.("content-type");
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

// Returns how a MIME type should be rendered, or null for unsupported files.
function mediaKind(mediaType) {
  if (!mediaType) return null;
  if (mediaType.startsWith("image/")) return "image";
  if (
    mediaType.startsWith("video/") ||
    mediaType === "application/vnd.google-apps.flix" ||
    mediaType === "application/vnd.google-apps.video"
  ) {
    return "video";
  }
  if (mediaType.startsWith("audio/")) return "audio";
  if (mediaType === "application/pdf" || mediaType.startsWith("application/vnd.google-apps.")) {
    return "document";
  }
  return null;
}

function classesFor(node, extraClasses) {
  const existing = node.data?.hProperties?.className;
  const classes = Array.isArray(existing) ? existing : existing ? [existing] : [];
  return [...new Set([...extraClasses, ...classes])];
}

const styleAttribute = (node) => {
  const style = node.data?.hProperties?.style;
  return typeof style === "string" && style.trim()
    ? ` style="${escapeHtml(style)}"`
    : "";
};

function embedHtml(node, { kind, src }) {
  const label = node.alt?.trim();
  const title = label ? escapeHtml(label) : "Google Drive media";
  const extraClasses = ["embed"];
  if (kind === "audio") extraClasses.push("audio-embed");
  if (kind === "document") extraClasses.push("document-embed");
  const classes = escapeHtml(classesFor(node, extraClasses).join(" "));

  // Media rows use these hints to give each embed a layout ratio before the
  // iframe has loaded. Audio has no visual ratio and is sized as a fixed item.
  const dataAttributes =
    kind === "audio"
      ? ` data-media-kind="audio"`
      : ` data-media-ratio="${kind === "document" ? "1.3333333333" : "1.7777777778"}"`;

  // A <span> keeps the wrapper valid inside the <p> used for media rows; it is
  // displayed as a block by the shared .embed styles.
  return `<span class="${classes}"${dataAttributes}${styleAttribute(node)}><iframe src="${escapeHtml(src)}" title="${title}" loading="lazy" allow="autoplay; fullscreen" allowfullscreen></iframe></span>`;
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
    const kind = mediaKind(mediaType);
    if (!kind) return null;

    return {
      kind,
      src: kind === "image" ? thumbnailUrl(file) : previewUrl(file),
    };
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
          const kind = mediaKind(mediaType);
          if (!kind) return;

          node.url = kind === "image" ? thumbnailUrl(file) : previewUrl(file);
          definitions.set(identifierKey(node.identifier), {
            kind,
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

          if (child.type === "image" && info.kind === "image") {
            child.url = info.src;
            return child;
          }

          const html = embedHtml(child, info);
          return html ? { type: "html", value: html } : child;
        }),
      );
    }

    await transformChildren(tree);
  };
}
