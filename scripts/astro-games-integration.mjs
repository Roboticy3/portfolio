import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { discoverGames, writeMountedGame } from "./game-mounts.mjs";
import {
  collectHiddenPageRoutes,
  isHiddenComponentId,
  normalizePathname,
  toFilePath,
} from "./hidden-pages.mjs";

function removeHiddenBuildOutputs(outDir, hiddenRoutes) {
  for (const route of hiddenRoutes) {
    if (route === "/") continue;
    const relative = route.replace(/^\/+|\/+$/g, "");
    if (!relative) continue;
    const candidates = [
      path.join(outDir, `${relative}.html`),
      path.join(outDir, relative, "index.html"),
    ];
    for (const file of candidates) {
      try {
        if (fs.existsSync(file)) fs.rmSync(file, { force: true });
      } catch {}
    }
    const dir = path.join(outDir, relative);
    try {
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.readdirSync(dir).length === 0) {
        fs.rmdirSync(dir);
      }
    } catch {}
  }
}

// Astro copies `public/` into dist/ as-is. This integration post-processes the
// copied game folders: it rewrites their hardcoded absolute routes to the
// mounted URL and adds clean-URL HTML files for each subroute.
// It also excludes markdown pages marked hidden/draft/wip from dev/build output.
export default function gamesIntegration(publicDir, pagesDir) {
  let hiddenRoutes = new Set();

  return {
    name: "local-games",
    hooks: {
      "astro:config:setup": ({ updateConfig }) => {
        hiddenRoutes = pagesDir ? collectHiddenPageRoutes(pagesDir) : new Set();
        if (hiddenRoutes.size === 0) return;

        updateConfig({
          vite: {
            plugins: [
              {
                name: "hidden-pages-dev-404",
                apply: "serve",
                configureServer(server) {
                  server.middlewares.use((req, res, next) => {
                    const pathname = normalizePathname((req.url || "/").split(/[?#]/, 1)[0]);
                    if (!hiddenRoutes.has(pathname)) return next();
                    res.statusCode = 404;
                    res.setHeader("Content-Type", "text/plain; charset=utf-8");
                    res.end("Not found");
                  });
                },
              },
              {
                name: "hidden-pages-dev-exclude",
                apply: "serve",
                load(id) {
                  const cleanId = id.split("?", 1)[0];
                  if (isHiddenComponentId(cleanId, pagesDir, hiddenRoutes)) {
                    // Prevent hidden markdown page modules from being served as routable content.
                    return "export default undefined;";
                  }
                },
              },
            ],
          },
        });
      },
      "astro:build:setup": ({ pages, target, updateConfig }) => {
        if (hiddenRoutes.size === 0) return;

        // True exclusion from build: remove hidden markdown pages from the build page map.
        for (const [key, page] of pages.entries()) {
          const filePath = toFilePath(page.component);
          const route = normalizePathname(page.route?.pathname || "/");
          if (
            hiddenRoutes.has(route) ||
            (filePath && isHiddenComponentId(filePath, pagesDir, hiddenRoutes))
          ) {
            pages.delete(key);
          }
        }

        // Also prevent hidden page modules from being included as rollup inputs.
        if (target === "client") {
          updateConfig({
            vite: {
              plugins: [
                {
                  name: "hidden-pages-build-exclude",
                  enforce: "pre",
                  buildStart() {
                    for (const key of [...this.getModuleIds()]) {
                      if (isHiddenComponentId(key, pagesDir, hiddenRoutes)) {
                        // no-op: module ids aren't populated yet; rollupOptions filter below handles inputs.
                      }
                    }
                  },
                  options(options) {
                    const input = options.input;
                    const filterInput = (value) => !isHiddenComponentId(value, pagesDir, hiddenRoutes);
                    if (Array.isArray(input)) {
                      options.input = input.filter(filterInput);
                    } else if (typeof input === "string") {
                      options.input = filterInput(input) ? input : [];
                    } else if (input && typeof input === "object") {
                      options.input = Object.fromEntries(
                        Object.entries(input).filter(([, value]) => typeof value !== "string" || filterInput(value)),
                      );
                    }
                    return options;
                  },
                },
              ],
            },
          });
        }
      },
      "astro:build:done": ({ dir }) => {
        const outDir = typeof dir === "string" ? dir : fileURLToPath(dir);
        removeHiddenBuildOutputs(outDir, hiddenRoutes);
        for (const game of discoverGames(publicDir)) {
          writeMountedGame(game, path.join(outDir, "games", game.name, "build"));
        }
      },
    },
  };
}