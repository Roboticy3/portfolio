// Regression check for the banner behavior using the sandboxed content.
// Starts its own dev server unless BASE_URL is provided.
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const port = Number(process.env.PORT ?? 4323);
const baseUrl = process.env.BASE_URL ?? `http://localhost:${port}`;
let server = null;

async function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server is not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

if (!process.env.BASE_URL) {
  server = spawn(process.execPath, ["scripts/astro.mjs", "dev", "--test", "--port", String(port)], {
    stdio: "ignore",
  });
  await waitForServer(baseUrl);
}

const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(process.argv[2] ?? `${baseUrl}/banner/`);
  await page.waitForLoadState("networkidle");

  const read = () =>
    page.evaluate(() => {
      const element = (selector) => document.querySelector(selector);
      const rect = (selector) => element(selector)?.getBoundingClientRect() ?? null;
      const box = (selector) => {
        const r = rect(selector);
        return r ? { top: r.top, bottom: r.bottom, height: r.height } : null;
      };
      const zIndex = (selector) => {
        const node = element(selector);
        return node ? getComputedStyle(node).zIndex : null;
      };
      const topIsAbove = (selector) => {
        const r = rect(selector);
        if (!r) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return Boolean(hit?.closest(".above-banner") || hit?.classList?.contains("above-banner"));
      };
      const spacerRect = rect(".banner-spacer");
      const bannerBottomDoc =
        Math.min(480, Math.max(160, window.innerHeight * 0.4)) + window.scrollY;
      const spacerTopDoc = spacerRect ? spacerRect.top + window.scrollY : null;
      return {
        scrollY: window.scrollY,
        banner: box("[data-site-banner]"),
        image: box("article > p.above-banner"),
        heading: box("article > h1.above-banner"),
        spacer: box(".banner-spacer"),
        spacerTopDoc,
        expectedSpacerHeight:
          spacerTopDoc === null ? null : Math.max(0, Math.round(bannerBottomDoc - spacerTopDoc)),
        firstText: box("article > .banner-spacer + p"),
        entries: box(".section-entries"),
        imageTopIsAbove: topIsAbove("article > p.above-banner"),
        headingTopIsAbove: topIsAbove("article > h1.above-banner"),
        zIndex: {
          banner: zIndex("[data-site-banner]"),
          image: zIndex("article > p.above-banner"),
          heading: zIndex("article > h1.above-banner"),
          firstText: zIndex("article > .banner-spacer + p"),
        },
      };
    });

  const near = (actual, expected, label, tolerance = 2) => {
    if (actual === null || Math.abs(actual - expected) > tolerance) {
      throw new Error(`${label}: expected ~${expected}, got ${actual}`);
    }
  };
  const assertSpacer = (state, label) => {
    if (!state.spacer) throw new Error(`${label}: missing spacer`);
    near(state.spacer.height, state.expectedSpacerHeight, `${label}: spacer height`);
  };

  const initial = await read();
  console.log("initial", initial);
  near(initial.banner.height, 360, "initial banner height");
  if (!initial.image || !initial.heading || !initial.firstText) {
    throw new Error("expected image, heading and first text blocks");
  }
  if (initial.spacer.top <= initial.heading.top) {
    throw new Error("the spacer must come after the leading above-banner blocks");
  }
  if (initial.image.top >= initial.banner.height || initial.heading.top >= initial.banner.height) {
    throw new Error("leading above-banner blocks were shifted below the banner");
  }
  assertSpacer(initial, "title-image page");
  if (initial.spacer.height >= 360) {
    throw new Error("spacer did not shrink for the above-banner blocks before it");
  }
  if (initial.firstText.top < initial.banner.bottom) {
    throw new Error("first ordinary text is not below the maximized banner");
  }
  if (!initial.imageTopIsAbove || !initial.headingTopIsAbove) {
    throw new Error("leading above-banner blocks are not painted above the banner");
  }
  if (initial.zIndex.banner !== "10" || initial.zIndex.image !== "20" || initial.zIndex.heading !== "20") {
    throw new Error(`unexpected stacking order: ${JSON.stringify(initial.zIndex)}`);
  }
  if (initial.zIndex.firstText !== "auto") {
    throw new Error("ordinary text must not be raised above the banner");
  }

  await page.evaluate(() => window.scrollTo(0, 100));
  await page.waitForTimeout(100);
  const scrolled = await read();
  near(scrolled.banner.height, 260, "scrolled banner height");
  near(scrolled.firstText.top, initial.firstText.top - 100, "content and banner scroll at the same speed");

  // The descriptor's exact loop-3 example: an empty metadata title, an image
  // and a heading tagged above the banner, then ordinary text.
  await page.goto(process.argv[3] ?? `${baseUrl}/banner-empty-title/`);
  await page.waitForLoadState("networkidle");
  const example = await read();
  if (example.spacer.top <= example.heading.top) {
    throw new Error("empty-title example: spacer must come after the heading");
  }
  assertSpacer(example, "empty-title example");
  if (example.heading.top >= example.banner.height) {
    throw new Error("empty-title example: heading was shifted down");
  }
  if (example.firstText.top < example.banner.bottom) {
    throw new Error("empty-title example: text was not shifted below the banner");
  }

  // Index pages with no Markdown body still need a spacer so the generated
  // Entries list starts below the banner.
  await page.goto(process.argv[4] ?? `${baseUrl}/ramblings/`);
  await page.waitForLoadState("networkidle");
  const index = await read();
  assertSpacer(index, "index page");
  if (!index.entries || index.entries.top < index.banner.bottom) {
    throw new Error("index page entries are not below the maximized banner");
  }

  // Clicking a table-of-contents entry must leave the target heading below the
  // minimized banner instead of tucked underneath its wave strip.
  await page.goto(process.argv[5] ?? `${baseUrl}/media%20rows/`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".toc-list a")).find(
      (anchor) => anchor.textContent?.trim() === "Mixed with text",
    );
    link?.click();
  });
  await page.waitForTimeout(200);
  const toc = await page.evaluate(() => {
    const heading = document.getElementById("mixed-with-text");
    const banner = document.querySelector("[data-site-banner]");
    return {
      scrollY: window.scrollY,
      headingTop: heading?.getBoundingClientRect().top ?? null,
      bannerBottom: banner?.getBoundingClientRect().bottom ?? null,
      scrollMarginTop: heading ? getComputedStyle(heading).scrollMarginTop : null,
    };
  });
  if (toc.headingTop === null || toc.bannerBottom === null) {
    throw new Error("table of contents: missing target heading or banner");
  }
  if (toc.scrollY <= 0) {
    throw new Error("table of contents: page did not scroll to the target heading");
  }
  if (toc.headingTop < toc.bannerBottom) {
    throw new Error(
      `table of contents target is under the banner: heading top ${toc.headingTop}, banner bottom ${toc.bannerBottom}`,
    );
  }
  console.log("toc", toc);

  console.log("Banner checks passed");
} finally {
  await browser.close();
  server?.kill();
}
