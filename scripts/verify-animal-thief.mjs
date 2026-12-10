// Regression check for the paragraph thief using the sandboxed content.
// Starts its own dev server unless BASE_URL is provided.
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const port = Number(process.env.PORT ?? 4324);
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
  await page.goto(process.argv[2] ?? `${baseUrl}/thief/`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);

  // Nothing should be stolen before the 5–15 minute timer fires.
  await page.waitForTimeout(1500);
  if (await page.$("[data-thief-taken]")) {
    throw new Error("a paragraph was stolen before the timer elapsed");
  }

  const baseline = await page.evaluate(() => {
    window.__ghostTrack = { min: Infinity, max: -Infinity };
    window.__ghostTimer = window.setInterval(() => {
      const ghost = document.querySelector(".paragraph-thief-ghost");
      if (!ghost) return;
      const rect = ghost.getBoundingClientRect();
      window.__ghostTrack.min = Math.min(window.__ghostTrack.min, rect.left);
      window.__ghostTrack.max = Math.max(window.__ghostTrack.max, rect.right);
    }, 40);

    return Array.from(document.querySelectorAll("article p")).map((paragraph) => {
      const rect = paragraph.getBoundingClientRect();
      return {
        text: paragraph.textContent.trim().slice(0, 40),
        top: rect.top,
        height: rect.height,
      };
    });
  });
  if (baseline.length < 4) throw new Error(`expected several paragraphs, found ${baseline.length}`);

  const started = await page.evaluate(() => window.startParagraphThief());
  if (!started) throw new Error("the thief refused to start");

  await page.waitForSelector(".paragraph-thief", { timeout: 2000 });
  // The stolen paragraph is intentionally hidden, so wait for the attribute
  // rather than for visibility.
  await page.waitForFunction(() => document.querySelector("[data-thief-taken]"), null, {
    timeout: 4000,
  });

  const during = await page.evaluate(() => {
    const taken = Array.from(document.querySelectorAll("[data-thief-taken]"));
    const ghost = document.querySelector(".paragraph-thief-ghost");
    return {
      animal: Boolean(document.querySelector(".paragraph-thief")),
      ghost: Boolean(ghost),
      ghostVisibility: ghost ? getComputedStyle(ghost).visibility : null,
      stolen: taken.length,
      stolenText: taken[0]?.textContent.trim().slice(0, 40) ?? null,
      stolenRect: taken[0]?.getBoundingClientRect().toJSON() ?? null,
      stolenVisibility: taken[0] ? getComputedStyle(taken[0]).visibility : null,
      paragraphs: Array.from(document.querySelectorAll("article p")).map((paragraph) => {
        const rect = paragraph.getBoundingClientRect();
        return {
          text: paragraph.textContent.trim().slice(0, 40),
          top: rect.top,
          height: rect.height,
          taken: paragraph.hasAttribute("data-thief-taken"),
        };
      }),
    };
  });

  if (!during.animal) throw new Error("the animal disappeared mid-run");
  if (!during.ghost) throw new Error("the stolen paragraph copy is missing");
  if (during.ghostVisibility !== "visible") {
    throw new Error(`the stolen paragraph copy is ${during.ghostVisibility}, not visible`);
  }
  if (during.stolen !== 1) throw new Error(`expected exactly one stolen paragraph, got ${during.stolen}`);
  if (during.stolenVisibility !== "hidden") {
    throw new Error(`the stolen paragraph should be hidden, got ${during.stolenVisibility}`);
  }
  if (!during.stolenRect || during.stolenRect.height <= 0) {
    throw new Error("the stolen paragraph lost its box and would cause a reflow");
  }

  // Every other paragraph (and the stolen one's empty box) must stay put.
  const byText = new Map(during.paragraphs.map((entry) => [entry.text, entry]));
  for (const before of baseline) {
    const after = byText.get(before.text);
    if (!after) throw new Error(`paragraph disappeared from the document: ${before.text}`);
    if (Math.abs(after.top - before.top) > 0.5 || Math.abs(after.height - before.height) > 0.5) {
      throw new Error(
        `layout shifted for "${before.text}": ${before.top}/${before.height} -> ${after.top}/${after.height}`,
      );
    }
  }

  // Let the animal finish carrying the paragraph off the left edge.
  await page.waitForFunction(() => !document.querySelector(".paragraph-thief"), null, {
    timeout: 12000,
  });

  const final = await page.evaluate(() => {
    window.clearInterval(window.__ghostTimer);
    const taken = Array.from(document.querySelectorAll("[data-thief-taken]"));
    return {
      animal: Boolean(document.querySelector(".paragraph-thief")),
      ghost: Boolean(document.querySelector(".paragraph-thief-ghost")),
      stolen: taken.length,
      stolenVisibility: taken[0] ? getComputedStyle(taken[0]).visibility : null,
      stolenHeight: taken[0]?.getBoundingClientRect().height ?? 0,
      ghostTrack: window.__ghostTrack,
    };
  });

  if (final.animal) throw new Error("the animal did not leave the screen");
  if (final.ghost) throw new Error("the stolen paragraph copy was not removed");
  if (final.stolen !== 1) throw new Error("the stolen paragraph came back without a reload");
  if (final.stolenVisibility !== "hidden" || final.stolenHeight <= 0) {
    throw new Error("the stolen paragraph did not keep its blank space");
  }
  if (!(final.ghostTrack.max > 0)) {
    throw new Error("the paragraph copy never appeared on screen");
  }
  if (!(final.ghostTrack.min < 0)) {
    throw new Error("the paragraph copy never moved left");
  }

  // A later visit must pick a different paragraph: already-stolen ones stay
  // hidden and are skipped.
  const secondStarted = await page.evaluate(() => window.startParagraphThief());
  if (!secondStarted) throw new Error("the thief refused a second run");
  await page.waitForFunction(
    () => document.querySelectorAll("[data-thief-taken]").length === 2,
    null,
    { timeout: 4000 },
  );
  const second = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-thief-taken]")).map((paragraph) =>
      paragraph.textContent.trim().slice(0, 40),
    ),
  );
  if (new Set(second).size !== second.length) {
    throw new Error(`a paragraph was stolen twice: ${JSON.stringify(second)}`);
  }

  console.log(JSON.stringify({ during, final, second }, null, 2));
  console.log("Animal thief checks passed");
} finally {
  await browser.close();
  server?.kill();
}
