import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { build } from "esbuild";

const { chromium } = await import(process.env.ROFORGE_PLAYWRIGHT ?? "playwright");
const { outputFiles } = await build({
  stdin: {
    contents: 'import {changeThemeWithFracture} from "./src/components/ui/theme-fracture"; window.pull = (next) => changeThemeWithFracture(next,{x:innerWidth-56,y:55},()=>document.documentElement.dataset.theme=next);',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "browser",
});
const css = await readFile("src/app/theme-switch.css", "utf8");
const html = `<!doctype html><html data-theme="dark"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;min-height:100%}
body{background:#10120f;color:white}
.site-shell{min-height:100vh;background-color:#171219}
#opaque{position:absolute;right:15px;top:16px;width:82px;height:72px;background:#ff00ff;border:0}
#card{position:absolute;left:22px;bottom:63px;width:128px;height:66px;border:4px solid #75301f;background:#352215;color:#fff}
html[data-theme=light] #card{border-color:#ac6844;background:#fff4eb;color:#231914}
${css}
</style><main class="site-shell"><button id="opaque" aria-label="Control"></button><button id="card">Control que muda</button></main><script src="/bundle.js"></script></html>`;
const server = createServer((req, res) => {
  res.setHeader("content-type", req.url === "/bundle.js" ? "text/javascript" : "text/html");
  res.end(req.url === "/bundle.js" ? outputFiles[0].text : html);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.ROFORGE_CHROMIUM || undefined, args: ["--no-sandbox"] });
  for (const viewport of [{ width: 390, height: 720 }, { width: 1024, height: 740 }]) {
    const page = await browser.newPage({ viewport, isMobile: viewport.width < 500, hasTouch: viewport.width < 500 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => typeof window.pull === "function");
    // Make the field and the per-owner layer selection reproducible.
    await page.evaluate(() => { Math.random = () => .28; window.pull("light"); });
    const canvas = page.locator(".rf-theme-tendrils");
    await canvas.waitFor({ state: "visible" });
    const intermediate = await page.evaluate(() => new Promise(resolve => {
      function sample() {
        const layer = document.querySelector(".rf-theme-tendrils");
        if (!layer) return resolve(null);
        const sh = getComputedStyle(document.querySelector(".site-shell"));
        const ctx = layer.getContext("2d"), k = layer.width / innerWidth;
        const [r,g,b] = ctx.getImageData(layer.width - Math.round(56*k),Math.round(55*k),1,1).data;
        const old = ctx.getImageData(Math.round(20*k),Math.round((innerHeight-30)*k),1,1).data;
        if (r > 220 && old[0] < 60) return resolve({
          revealed: [r,g,b], outside: Array.from(old).slice(0,3), shell: sh.backgroundColor,
          position: getComputedStyle(layer).zIndex, target: document.elementFromPoint(innerWidth-56,55)?.id,
          cardLayers: document.querySelector("#card").hasAttribute("data-rf-theme-animating"),
        });
        requestAnimationFrame(sample);
      }
      sample();
    }));
    assert.deepEqual(intermediate, {
      revealed: [246,239,230], outside: [23,18,25], shell: "rgba(0, 0, 0, 0)",
      position: "-1", target: "opaque", cardLayers: true,
    });
    // A foreground pixel at the already-revealed origin stays magenta.
    // Decode the real browser screenshot, not the backdrop's private bitmap.
    const png = await page.screenshot({ clip: { x: viewport.width-56, y: 55, width: 1, height: 1 } });
    const pixel = await page.evaluate(async bytes => {
      const image = new Image();
      image.src = "data:image/png;base64," + bytes;
      await image.decode();
      const node = document.createElement("canvas"); node.width = node.height = 1;
      const ctx = node.getContext("2d"); ctx.drawImage(image,0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data);
    }, png.toString("base64"));
    assert.deepEqual(pixel, [255,0,255,255]);
    await canvas.waitFor({ state: "detached" });
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
    assert.equal(await page.locator(".site-shell").evaluate(node=>getComputedStyle(node).backgroundColor), "rgb(246, 239, 230)");
    assert.equal(await page.locator("[data-rf-theme-backdrop], [data-rf-theme-animating]").count(), 0);
    await page.evaluate(() => window.pull("dark"));
    await canvas.waitFor({ state: "attached" });
    await page.evaluate(() => window.pull("light")); // Cancel the active path, no retained plane.
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
    await canvas.waitFor({ state: "detached" });
    assert.equal(await page.locator("[data-rf-theme-backdrop], [data-rf-theme-animating]").count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  }

  const reduced = await browser.newPage({ reducedMotion: "reduce" });
  await reduced.goto(url);
  await reduced.evaluate(() => window.pull("light"));
  assert.equal(await reduced.locator("html").getAttribute("data-theme"), "light");
  assert.equal(await reduced.locator(".rf-theme-tendrils").count(), 0);
  console.log("PASS: máscara atrás dos elementos, fundo por último, duas larguras, retomada e movimento reduzido.");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
