import { unified } from "unified";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";

const parser = unified().use(remarkParse).use(remarkGfm);
const rotateBlockPattern = /^\s*(?:<above-banner>\s*)?<rotate>\s*(?:\r?\n([\s\S]*))?$/i;
const closingTagPattern = /\r?\n?\s*<\/rotate>\s*$/i;

function buildRotate(list, lifted) {
  if (!list || list.children.length === 0) return null;

  const replacement = [
    {
      type: "html",
      value: `<div class="rotate-media${lifted ? " above-banner" : ""}" data-rotate>`,
    },
  ];

  for (const item of list.children) {
    replacement.push({
      type: "html",
      value: '<div class="rotate-option" data-rotate-option>',
    });
    replacement.push(...item.children);
    replacement.push({ type: "html", value: "</div>" });
  }

  replacement.push({ type: "html", value: "</div>" });
  return replacement;
}

function transformRotateBlock(node) {
  if (node.type !== "html") return null;

  const match = node.value.match(rotateBlockPattern);
  if (!match) return null;

  const body = (match[1] ?? "").replace(closingTagPattern, "");
  if (!body.trim()) return null;

  const list = parser.parse(body).children.find((child) => child.type === "list");
  const lifted = /^\s*<above-banner>\s*<rotate>/i.test(node.value);
  return buildRotate(list, lifted);
}

// `<above-banner><rotate>` parses as an inline paragraph followed by a list.
function transformInlineRotate(node, next) {
  if (node.type !== "paragraph" || next?.type !== "list") return null;

  const values = node.children.map((child) =>
    child.type === "html" ? child.value.trim() : "",
  );
  const rotateIndex = values.indexOf("<rotate>");
  if (rotateIndex === -1 || values.slice(rotateIndex + 1).some(Boolean)) return null;

  const lifted = values.slice(0, rotateIndex).includes("<above-banner>");
  return buildRotate(next, lifted);
}

function transformChildren(node) {
  if (!Array.isArray(node.children)) return;

  const nextChildren = [];

  for (let index = 0; index < node.children.length; index++) {
    const child = node.children[index];
    let replacement = transformRotateBlock(child);
    let consumedNext = false;

    if (!replacement) {
      replacement = transformInlineRotate(child, node.children[index + 1]);
      consumedNext = Boolean(replacement);
    }

    if (replacement) {
      nextChildren.push(...replacement);
      if (consumedNext) index++;
      continue;
    }

    transformChildren(child);
    nextChildren.push(child);
  }

  node.children = nextChildren;
}

export default function remarkRotateMedia() {
  return (tree) => {
    transformChildren(tree);
  };
}
