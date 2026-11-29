import assert from "node:assert/strict";
import test from "node:test";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { unified } from "unified";
import remarkEmbedStyles from "./remark-embed-styles.mjs";
import remarkGoogleDrive from "./remark-google-drive.mjs";
import remarkMediaEmbeds from "./remark-media-embeds.mjs";
import remarkBlockMedia from "./remark-block-media.mjs";

const id = "1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP";
const fileUrl = `https://drive.google.com/file/d/${id}/view?usp=sharing`;

function collect(tree, type) {
  const found = [];
  const visit = (node) => {
    if (node.type === type) found.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(tree);
  return found;
}

const classesOf = (node) =>
  node.type === "html"
    ? (node.value.match(/^<[^>]*\bclass\s*=\s*["']([^"']*)["']/i)?.[1] ?? "").split(/\s+/).filter(Boolean)
    : (node.data?.hProperties?.className ?? []);

async function transform(markdown) {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    text: async () => `<script>"docs-dm":"video/mp4"</script>`,
  });

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkEmbedStyles)
    .use(remarkGoogleDrive, { fetch: fetchImpl, cache: new Map(), warn: false })
    .use(remarkMediaEmbeds)
    .use(remarkBlockMedia);

  const tree = processor.parse(markdown);
  await processor.run(tree);
  return tree;
}

test("places two Drive videos in a media row", async () => {
  const tree = await transform(`![First](${fileUrl}) ![Second](${fileUrl})`);
  const paragraphs = collect(tree, "paragraph");
  const wrappers = collect(tree, "html").filter((node) => node.value.startsWith("<span"));

  assert.equal(paragraphs.length, 1);
  assert.ok(classesOf(paragraphs[0]).includes("media-row"));
  assert.equal(wrappers.length, 2);
  for (const wrapper of wrappers) {
    assert.ok(classesOf(wrapper).includes("media-row-item"));
    assert.ok(!classesOf(wrapper).includes("media-block"));
  }
});

test("mixes Drive video, image, and audio on one line", async () => {
  const tree = await transform(
    `![Video](${fileUrl}) ![Image](/media/example.svg) ![Audio](/media-content-test/critikal.mp3)`,
  );
  const paragraphs = collect(tree, "paragraph");
  const wrappers = collect(tree, "html").filter((node) => node.value.startsWith("<span"));
  const audios = collect(tree, "html").filter((node) => node.value.startsWith("<audio"));
  const images = collect(tree, "image");

  assert.ok(classesOf(paragraphs[0]).includes("media-row"));
  assert.equal(wrappers.length, 1);
  assert.ok(classesOf(wrappers[0]).includes("media-row-item"));
  assert.equal(audios.length, 1);
  assert.ok(classesOf(audios[0]).includes("media-row-item"));
  assert.equal(images.length, 1);
  assert.ok(classesOf(images[0]).includes("media-row-item"));
});

test("a sized Drive video opts out of automatic row sizing", async () => {
  const tree = await transform(
    `<style="width:50%;">![Sized](${fileUrl}) ![Auto](${fileUrl})`,
  );
  const wrappers = collect(tree, "html").filter((node) => node.value.startsWith("<span"));

  assert.equal(wrappers.length, 2);
  const sized = wrappers.find((node) => classesOf(node).includes("media-sized"));
  const auto = wrappers.find((node) => !classesOf(node).includes("media-sized"));

  assert.ok(sized);
  assert.ok(!classesOf(sized).includes("media-row-item"));
  assert.ok(classesOf(auto).includes("media-row-item"));
});
