import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIDDEN_KEYS = ["hidden", "draft", "wip"];

function isHiddenValue(value) {
  return value === true || value === "true";
}

export function isHiddenFrontmatter(frontmatter) {
  if (!frontmatter || typeof frontmatter !== "object") return false;
  return HIDDEN_KEYS.some((key) => isHiddenValue(frontmatter[key]));
}

function parseFrontmatter(content) {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const block = match[1];
  const frontmatter = {};
  for (const rawLine of block.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const [, key, rawValue] = kv;
    const value = rawValue.trim().replace(/^['"]|['"]$/g, "");
    if (value === "true") frontmatter[key] = true;
    else if (value === "false") frontmatter[key] = false;
    else frontmatter[key] = value;
  }
  return frontmatter;
}

export function isHiddenMarkdownFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    return isHiddenFrontmatter(parseFrontmatter(content));
  } catch {
    return false;
  }
}

function walkMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkMarkdownFiles(fullPath));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) files.push(fullPath);
  }
  return files;
}

function routeFromPageFile(pagesDir, filePath) {
  const relative = path.relative(pagesDir, filePath).replace(/\\/g, "/");
  const withoutExt = relative.replace(/\.md$/i, "");
  const segments = withoutExt.split("/").filter(Boolean);
  if (segments.at(-1)?.toLowerCase() === "index") segments.pop();
  return "/" + segments.map(encodeURIComponent).join("/") + (segments.length ? "/" : "");
}

export function collectHiddenPageRoutes(pagesDir) {
  const routes = new Set();
  for (const filePath of walkMarkdownFiles(pagesDir)) {
    if (isHiddenMarkdownFile(filePath)) {
      routes.add(routeFromPageFile(pagesDir, filePath));
    }
  }
  return routes;
}

export function normalizePathname(pathname) {
  let value = pathname || "/";
  try {
    value = decodeURI(value);
  } catch {}
  if (!value.startsWith("/")) value = "/" + value;
  if (value.length > 1 && !value.endsWith("/")) value += "/";
  return value;
}

export function toFilePath(component) {
  if (!component) return null;
  if (component.startsWith("file://")) return fileURLToPath(component);
  if (path.isAbsolute(component)) return component;
  return path.resolve(component);
}

function normalizeComponentId(id) {
  return id.replace(/\\/g, "/").replace(/^\/+/, "");
}

export function isHiddenComponentId(id, pagesDir, hiddenRoutes) {
  if (!id || hiddenRoutes.size === 0) return false;
  const normalized = normalizeComponentId(String(id));
  const pagesNorm = pagesDir.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  const idLower = normalized.toLowerCase();

  for (const route of hiddenRoutes) {
    const rel = route.replace(/^\/+|\/+$/g, "").toLowerCase();
    if (!rel) continue;
    const candidates = [`${pagesNorm}/${rel}.md`, `${pagesNorm}/${rel}/index.md`];
    if (candidates.some((c) => idLower === c || idLower.endsWith(c.replace(/^.*\/pages\//, "/pages/")))) {
      return true;
    }
    // Astro build input often uses root-relative ids like /src/pages/foo.md
    if (idLower.endsWith(`/pages/${rel}.md`) || idLower.endsWith(`/pages/${rel}/index.md`)) {
      return true;
    }
  }
  return false;
}
