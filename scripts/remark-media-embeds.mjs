// Embeds local audio/video files referenced with Markdown image syntax, e.g.:
//
//   ![Demo video](media-content-test/critikal.mp4)
//   ![Demo audio](media-content-test/critikal.mp3)
//
// The image node becomes an <audio> or <video> element so the media plays
// directly in the page. Alt text becomes the accessible label/title.

const videoExtensions = new Set([".mp4", ".webm", ".mov", ".ogv", ".m4v"]);
const audioExtensions = new Set([".mp3", ".wav", ".m4a", ".ogg", ".oga", ".aac", ".flac"]);
const externalPattern = /^[a-z][a-z\d+.-]*:/i;
const leadingDotsPattern = /^(?:\.\.?\/)+/;

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const splitUrl = (url) => {
  const match = url.match(/^([^?#]*)([\s\S]*)$/);
  return { pathname: match[1], suffix: match[2] ?? "" };
};

const encodePath = (path) =>
  path
    .replace(/%(?![0-9a-f]{2})/gi, "%25")
    .replace(/[^a-z\d\-._~:/[\]@!$&'()*+,;=%]/gi, (character) =>
      encodeURIComponent(character),
    );

const normalizeSrc = (url) => {
  if (typeof url !== "string" || !url) return url;
  if (externalPattern.test(url) || url.startsWith("//") || url.startsWith("#") || url.startsWith("/")) {
    return url;
  }
  const { pathname, suffix } = splitUrl(url.replace(/\\/g, "/"));
  const clean = pathname.replace(/^\/+/, "").replace(leadingDotsPattern, "");
  return `/${encodePath(clean)}${suffix}`;
};

const extensionOf = (url) => {
  const { pathname } = splitUrl(url);
  const clean = pathname.split("/").pop() ?? "";
  const dot = clean.lastIndexOf(".");
  return dot === -1 ? "" : clean.slice(dot).toLowerCase();
};

const isMediaImage = (node) => {
  if (node?.type !== "image") return false;
  const ext = extensionOf(node.url ?? "");
  return videoExtensions.has(ext) || audioExtensions.has(ext);
};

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

function mediaHtml(image) {
  const ext = extensionOf(image.url ?? "");
  const isVideo = videoExtensions.has(ext);
  const isAudio = audioExtensions.has(ext);
  if (!isVideo && !isAudio) return null;

  const src = escapeHtml(normalizeSrc(image.url ?? ""));
  const label = image.alt?.trim();
  const labelAttribute = label ? ` aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"` : "";
  const attrs = `${classAttribute(image)}${styleAttribute(image)}`;

  if (isVideo) {
    return `<video src="${src}" controls playsinline preload="metadata"${labelAttribute}${attrs}></video>`;
  }

  return `<audio src="${src}" controls preload="metadata"${labelAttribute}${attrs}></audio>`;
}

function transformChildren(node) {
  if (!Array.isArray(node.children)) return;

  for (const child of node.children) {
    transformChildren(child);
  }

  node.children = node.children.map((child) => {
    if (!isMediaImage(child)) return child;
    // Don't convert images inside links; link-wrapped media should remain a link.
    if (node.type === "link") return child;
    const html = mediaHtml(child);
    return html ? { type: "html", value: html } : child;
  });
}

export default function remarkMediaEmbeds() {
  return (tree) => {
    transformChildren(tree);
  };
}
