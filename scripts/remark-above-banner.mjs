import { unified } from "unified";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";

const parser = unified().use(remarkParse).use(remarkGfm);

const markerHtmlPattern = /^\s*<above-banner>([^\r\n]*)(?:\r?\n([\s\S]*))?$/i;
const inlineMarkerPattern = /<above-banner>\s*/gi;
const headingPattern = /^\s{0,3}(#{1,6})[ \t]+/;
const spacer = {
  type: "html",
  value: '<div class="banner-spacer" aria-hidden="true"></div>',
};

const isMarkerHtml = (node) =>
  node?.type === "html" && markerHtmlPattern.test(node.value ?? "");

const classesOf = (node) => {
  const existing = node.data?.hProperties?.className;
  return Array.isArray(existing) ? existing : existing ? [existing] : [];
};

function addClass(node) {
  if (node.type === "html") {
    node.value = node.value.replace(
      /^(\s*<[a-zA-Z][\w-]*\b)([^>]*)/,
      (_match, tag, attrs) => {
        const classMatch = attrs.match(/\bclass\s*=\s*"([^"]*)"/);
        return classMatch
          ? `${tag}${attrs.replace(classMatch[0], `class="${classMatch[1]} above-banner"`)}`
          : `${tag} class="above-banner"${attrs}`;
      },
    );
    return;
  }

  node.data ??= {};
  node.data.hProperties ??= {};
  const classes = classesOf(node);
  if (!classes.includes("above-banner")) {
    node.data.hProperties.className = [...classes, "above-banner"];
  }
}

const hasAboveClass = (node) => {
  if (node.type === "html") {
    const match = node.value.match(/\bclass\s*=\s*"([^"]*)"/);
    return match ? match[1].split(/\s+/).includes("above-banner") : false;
  }
  return classesOf(node).includes("above-banner");
};

const containsMarker = (node) => {
  if (isMarkerHtml(node)) return true;
  if (node.type === "text" && /<above-banner>/i.test(node.value ?? "")) return true;
  return (node.children ?? []).some(containsMarker);
};

const markerBody = (node) => {
  const match = node.value.match(markerHtmlPattern);
  if (!match) return "";
  return `${match[1] ?? ""}${match[2] ? `\n${match[2]}` : ""}`.trim();
};

// A heading written as `<above-banner># Title` is parsed as a paragraph whose
// text starts with "# ". Turn it back into a real heading instead of leaving
// the markup in the text.
function toBlock(children, position) {
  const block = { type: "paragraph", children };
  const first = children.find(
    (child) => child.type !== "text" || child.value.trim() !== "",
  );

  if (first?.type === "text") {
    const match = first.value.match(headingPattern);
    if (match) {
      first.value = first.value.slice(match[0].length);
      const headingChildren = children.filter(
        (child) => child !== first || child.value !== "",
      );
      return {
        type: "heading",
        depth: match[1].length,
        children: headingChildren,
        position,
      };
    }
  }

  if (position) block.position = position;
  return block;
}

// Markers inside a paragraph can split it into several blocks, e.g.
//
//   <above-banner>![image](...)
//   <above-banner># Cold Open
//
// is one paragraph in the mdast, but should become a media paragraph followed
// by a heading.
function splitParagraph(paragraph) {
  const groups = [[]];
  const above = [false];

  for (const child of paragraph.children ?? []) {
    if (isMarkerHtml(child)) {
      const body = markerBody(child);
      if (body) {
        for (const node of parser.parse(body).children) {
          groups.push([node]);
          above.push(true);
        }
        groups.push([]);
        above.push(false);
      } else {
        groups.push([]);
        above.push(true);
      }
      continue;
    }

    if (child.type === "text" && /<above-banner>/i.test(child.value ?? "")) {
      const markerIndex = child.value.search(/<above-banner>/i);
      const before = child.value.slice(0, markerIndex);
      if (before.trim()) {
        // A marker buried in a sentence applies to the whole paragraph.
        child.value = child.value.replace(inlineMarkerPattern, "");
        groups[groups.length - 1].push(child);
        above[groups.length - 1] = true;
        continue;
      }

      const parts = child.value.split(inlineMarkerPattern);
      parts.forEach((part, index) => {
        if (index > 0) {
          groups.push([]);
          above.push(true);
        }
        if (part) {
          groups[groups.length - 1].push({ ...child, value: part });
        }
      });
      continue;
    }

    groups[groups.length - 1].push(child);
  }

  const nodes = [];
  groups.forEach((children, index) => {
    const content = children.filter(
      (child) => child.type !== "text" || child.value.trim() !== "",
    );
    if (content.length === 0) return;

    const node = toBlock(content, paragraph.position);
    if (above[index]) addClass(node);
    nodes.push(node);
  });
  return nodes;
}

// Lifts the block following a bare `<above-banner>` marker.
function lift(node) {
  if (node.type === "paragraph" && containsMarker(node)) {
    return splitParagraph(node);
  }
  addClass(node);
  return [node];
}

function expandNodes(nodes, parent) {
  const next = [];

  for (let index = 0; index < nodes.length; index++) {
    const child = nodes[index];

    if (isMarkerHtml(child)) {
      const body = markerBody(child);
      if (body) {
        for (const node of parser.parse(body).children) {
          next.push(...lift(node));
        }
      } else if (nodes[index + 1]) {
        next.push(...lift(nodes[++index]));
      }
      continue;
    }

    if (child.type === "paragraph" && containsMarker(child)) {
      next.push(...splitParagraph(child));
      continue;
    }

    if (child.type === "text" && /<above-banner>/i.test(child.value ?? "")) {
      child.value = child.value.replace(inlineMarkerPattern, "");
      addClass(parent);
    }

    next.push(child);
  }

  return next;
}

function transformChildren(parent) {
  if (!Array.isArray(parent.children)) return;
  parent.children = expandNodes(parent.children, parent);
  for (const child of parent.children) transformChildren(child);
}

const isSidebar = (file) =>
  /sidebar\.md$/i.test(String(file?.path ?? "").replace(/\\/g, "/"));

const isInvisible = (node) =>
  node.type === "yaml" || node.type === "toml" || node.type === "definition";

export default function remarkAboveBanner() {
  return (tree, file) => {
    transformChildren(tree);

    // Sidebar content stays where it is (behind the banner). Page content
    // starts at the top of the page, so only the first ordinary block needs a
    // spacer to clear the maximized banner; everything after it follows in
    // normal flow.
    if (isSidebar(file)) return;

    const firstOrdinary = tree.children.findIndex(
      (node) => !isInvisible(node) && !hasAboveClass(node),
    );

    // Index pages can consist entirely of frontmatter (their visible content
    // is generated by SectionEntries) or entirely of above-banner blocks. They
    // still need a spacer, so place it at the end when there is no ordinary
    // block to precede.
    if (firstOrdinary === -1) {
      tree.children.push({ ...spacer });
      return;
    }

    tree.children.splice(firstOrdinary, 0, { ...spacer });
  };
}
