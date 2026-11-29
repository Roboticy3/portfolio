import assert from "node:assert/strict";
import test from "node:test";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { unified } from "unified";
import remarkEmbedStyles from "./remark-embed-styles.mjs";
import remarkGoogleDrive from "./remark-google-drive.mjs";

const id = "1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP";
const fileUrl = `https://drive.google.com/file/d/${id}/view?usp=sharing`;
const directUrl = `https://drive.usercontent.google.com/download?id=${id}&export=view`;

function collect(tree, type) {
  const found = [];
  const visit = (node) => {
    if (node.type === type) found.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(tree);
  return found;
}

const htmlResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => body,
});

const headResponse = (contentType, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (name) => (name.toLowerCase() === "content-type" ? contentType : null) },
});

async function transform(markdown, options = {}) {
  const {
    mediaType = "video/mp4",
    status = 200,
    calls = [],
    viewHasMime = true,
    directType = "video/mp4",
  } = options;

  const fetchImpl = async (url, request) => {
    calls.push({ url, request });
    if (request.method === "HEAD") {
      return status >= 400 ? headResponse(null, status) : headResponse(directType);
    }
    const body = status >= 400 ? "" : `<script>"docs-dm":"${mediaType}"</script>`;
    return htmlResponse(viewHasMime ? body : "<html></html>", status);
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

test("embeds a Google Drive video with Drive's preview player", async () => {
  const { tree, calls } = await transform(`![Awesome Video](${fileUrl})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<div class="embed"><iframe /);
  assert.match(html, /src="https:\/\/drive\.google\.com\/file\/d\/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP\/preview"/);
  assert.match(html, /title="Awesome Video"/);
  assert.match(html, /allow="autoplay; fullscreen" allowfullscreen/);
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/file\/d\/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP\/view/);
});

test("rewrites image links to Drive's thumbnail endpoint", async () => {
  const { tree } = await transform(`![Poster](${fileUrl})`, { mediaType: "image/png" });
  const images = collect(tree, "image");

  assert.equal(images.length, 1);
  assert.equal(images[0].alt, "Poster");
  assert.equal(images[0].url, `https://drive.google.com/thumbnail?id=${id}&sz=s4000`);
});

test("embeds audio with a shorter iframe wrapper", async () => {
  const { tree } = await transform(`![Song](${fileUrl})`, { mediaType: "audio/mpeg" });
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<div class="embed audio-embed"><iframe /);
});

test("supports Google-native videos linked from a folder", async () => {
  const url = "https://docs.google.com/videos/d/1CxQZOAOp9DTcGOLmDceJ056D0kjizCKphTS8ZWdndbY/edit?usp=drive_web";
  const { tree } = await transform(`![Native Video](${url})`, {
    mediaType: "application/vnd.google-apps.flix",
  });
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<div class="embed"><iframe /);
  assert.match(html, /file\/d\/1CxQZOAOp9DTcGOLmDceJ056D0kjizCKphTS8ZWdndbY\/preview/);
});

test("keeps style markers on the iframe wrapper", async () => {
  const { tree } = await transform(`<style="width:50%;">![Clip](${fileUrl})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /class="embed media-sized" style="width:50%;"/);
});

test("passes a resource key through to the preview URL", async () => {
  const url = `${fileUrl}&resourcekey=0-example`;
  const { tree } = await transform(`![Clip](${url})`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /preview\?resourcekey=0-example/);
});

test("supports image references", async () => {
  const { tree } = await transform(`![Clip][clip]\n\n[clip]: ${fileUrl}`);
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<div class="embed"><iframe /);
});

test("falls back to the direct endpoint when the preview page has no MIME data", async () => {
  const { tree, calls } = await transform(`![Clip](${fileUrl})`, {
    viewHasMime: false,
    directType: "video/webm",
  });
  const html = collect(tree, "html").map((node) => node.value).join("\n");

  assert.match(html, /^<div class="embed"><iframe /);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, directUrl);
  assert.equal(calls[1].request.method, "HEAD");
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
