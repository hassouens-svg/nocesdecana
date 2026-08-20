import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frames = process.argv.slice(2).map(Number);

const serveUrl = await bundle({
  entryPoint: path.resolve(__dirname, "../src/index.ts"),
  webpackOverride: (c) => c,
});

const browser = await openBrowser("chrome", {
  browserExecutable: process.env.PUPPETEER_EXECUTABLE_PATH ?? "/bin/chromium",
  chromiumOptions: { args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] },
  chromeMode: "chrome-for-testing",
});

const composition = await selectComposition({ serveUrl, id: "vendors", puppeteerInstance: browser });

for (const f of frames) {
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output: `/tmp/vstill-${f}.png`,
    puppeteerInstance: browser,
    overwrite: true,
  });
  console.log("frame", f, "ok");
}

await browser.close({ silent: false });
