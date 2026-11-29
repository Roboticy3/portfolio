import assert from "node:assert/strict";
import test from "node:test";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { unified } from "unified";
import remarkEmbedStyles from "./remark-embed-styles.mjs";
import remarkGoogleDrive from "./remark-google-drive.mjs";

const fileUrl = "https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing";
const id = "1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP";

function collect(tree, type) {
  const found = [];
  const visit = (node) => {
    if (node.type === type) found.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(tree);
  return found;
}

function response(contentType, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => (name.toLowerCase() === "content-type" ? contentType : null) },
  };
}

async function transform(markdown, { mediaType = "video/mp4", status = 200, calls = [] } = {}) {
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return response(mediaType, status);
  };

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkEmbedStyles)
    .use(remarkGoogleDrive, { fetch: fetchImpl, cache: new Map(), warn: false });

  const tree = processor.parse(markdown);
  await processor.run(tree);
  return { tree, calls };
}

test("turns a Google Drive video link into a video element", async () => {
  const { tree, calls } = await transform(`![Awesome Video](${fileUrl})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<video /);
  assert.match(html, /src="https:\/\/drive\.usercontent\.google\.com\/download\?id=/);
  assert.match(html, /id=1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP&amp;export=view/);
  assert.match(html, /aria-label="Awesome Video" title="Awesome Video"/);
  assert.match(html, /controls playsinline preload="metadata"/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.method, "HEAD");
});

test("rewrites image links and keeps them as images", async () => {
  const { tree } = await transform(`![Poster](${fileUrl})`, { mediaType: "image/png" });
  const images = collect(tree, "image");

  assert.equal(images.length, 1);
  assert.equal(images[0].alt, "Poster");
  assert.equal(images[0].url, `https://drive.usercontent.google.com/download?id=${id}&export=view`);
});

test("turns audio links into audio elements", async () => {
  const { tree } = await transform(`![Song](${fileUrl})`, { mediaType: "audio/mpeg; charset=binary" });
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<audio /);
  assert.match(html, /controls preload="metadata"/);
});

test("keeps style markers on converted media", async () => {
  const { tree } = await transform(`<style="width:50%;">![Clip](${fileUrl})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /class="media-sized"/);
  assert.match(html, /style="width:50%;"/);
});

test("passes a resource key through to the direct URL", async () => {
  const url = `${fileUrl}&resourcekey=0-example`;
  const { tree } = await transform(`![Clip](${url})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /resourcekey=0-example/);
});

test("supports image references", async () => {
  const markdown = `![Clip][clip]\n\n[clip]: ${fileUrl}`;
  const { tree } = await transform(markdown);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<video /);
});

test("leaves non-Google and folder URLs untouched", async () => {
  const { tree, calls } = await transform(
    `![Local](/media/pfp.jpg)\n\n![Folder](https://drive.google.com/drive/u/0/folders/${id})`,
  );

  assert.equal(collect(tree, "html").length, 0);
  assert.equal(collect(tree, "image").length, 2);
  assert.equal(calls.length, 0);
});

test("leaves links alone when the MIME type cannot be recovered", async () => {
  const { tree } = await transform(`![Clip](${fileUrl})`, { status: 404 });
  const images = collect(tree, "image");

  assert.equal(images.length, 1);
  assert.equal(images[0].url, fileUrl);
});
