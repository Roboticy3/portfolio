// Renders fenced `dot` code blocks as inline SVG using Graphviz (Viz.js).
//
// ```dot
// digraph { a -> b }
// ```
//
// The code block is replaced with generated SVG at build time, so no client-side
// Graphviz runtime is needed.

import { instance } from "@viz-js/viz";

const languages = new Set(["dot", "graphviz"]);
let vizPromise;

function getViz() {
  vizPromise ??= instance();
  return vizPromise;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderError(source, error) {
  const message = error instanceof Error ? error.message : String(error);
  return `<pre class="graphviz-error"><code>${escapeHtml(message)}\n\n${escapeHtml(source)}</code></pre>`;
}

async function renderDot(source) {
  const viz = await getViz();
  const result = viz.renderString(source, { format: "svg" });
  return `<div class="graphviz-diagram">${result}</div>`;
}

async function transformChildren(node) {
  if (!Array.isArray(node.children)) return;

  for (const child of node.children) {
    await transformChildren(child);
  }

  const replacements = await Promise.all(
    node.children.map(async (child) => {
      if (child.type !== "code" || !languages.has(child.lang ?? "")) return child;

      const source = child.value ?? "";
      try {
        return { type: "html", value: await renderDot(source) };
      } catch (error) {
        return { type: "html", value: renderError(source, error) };
      }
    }),
  );

  node.children = replacements;
}

export default function remarkGraphviz() {
  return async (tree) => {
    await transformChildren(tree);
  };
}
