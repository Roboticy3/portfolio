// Renders links to local media files as downloads, for example:
//
//   [zip file](media/zip)
//
// The link becomes `<a href="/media/zip" download>`. Relative media URLs are
// made root-absolute so the same link works from nested pages. The content
// sandbox keeps its media in `media-content-test`, so both folder names are
// recognised.

const externalPattern = /^[a-z][a-z\d+.-]*:/i;
const leadingDotsPattern = /^(?:\.\.?\/)+/;
const defaultMediaDirs = ["media", "media-content-test"];

const decodeSafely = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// Encodes spaces and other unsafe characters while keeping percent escapes
// that are already in the author's URL (including reserved ones like %23).
const encodePath = (path) =>
  path
    .replace(/%(?![0-9a-f]{2})/gi, "%25")
    .replace(/[^a-z\d\-._~:/[\]@!$&'()*+,;=%]/gi, (character) =>
      encodeURIComponent(character),
    );

const splitUrl = (url) => {
  const match = url.match(/^([^?#]*)([\s\S]*)$/);
  return { pathname: match[1], suffix: match[2] ?? "" };
};

// Strips only the parts that describe "where the page is", leaving the media
// path itself untouched.
const cleanMediaPath = (pathname) =>
  pathname.replace(/\\/g, "/").replace(/^\/+/, "").replace(leadingDotsPattern, "");

const identifierKey = (identifier) => String(identifier ?? "").trim().toLowerCase();

const setDownload = (node) => {
  node.data ??= {};
  node.data.hProperties ??= {};
  node.data.hProperties.download = true;
};

const downloadUrl = (url, mediaDirs) => {
  if (typeof url !== "string" || !url) return null;
  if (externalPattern.test(url) || url.startsWith("//") || url.startsWith("#")) return null;

  const { pathname, suffix } = splitUrl(url);
  const decoded = cleanMediaPath(decodeSafely(pathname));
  const isMedia = mediaDirs.some(
    (dir) => decoded.startsWith(`${dir}/`) && decoded.length > dir.length + 1,
  );
  if (!isMedia) return null;

  return `/${encodePath(cleanMediaPath(pathname))}${suffix}`;
};

function walk(node, callback) {
  callback(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) walk(child, callback);
  }
}

export default function remarkDownloadLinks(options = {}) {
  const mediaDirs = options.mediaDirs ?? defaultMediaDirs;

  return (tree) => {
    const definitions = new Set();

    walk(tree, (node) => {
      if (node.type !== "definition") return;
      const url = downloadUrl(node.url, mediaDirs);
      if (!url) return;
      node.url = url;
      setDownload(node);
      definitions.add(identifierKey(node.identifier));
    });

    walk(tree, (node) => {
      if (node.type === "link") {
        const url = downloadUrl(node.url, mediaDirs);
        if (!url) return;
        node.url = url;
        setDownload(node);
      } else if (node.type === "linkReference" && definitions.has(identifierKey(node.identifier))) {
        setDownload(node);
      }
    });
  };
}
