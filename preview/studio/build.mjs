import { build } from "esbuild";
import { mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import postcss from "postcss";
import tailwind from "tailwindcss";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "preview/studio/dist");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// The hosted preview runs locally in the browser. Cloud and MCP are unavailable there.
const previewPlugin = {
  name: "studio-preview",
  setup(builder) {
    builder.onResolve({filter: /^@\/lib\/cloud\/use-(cloud-projects|mcp-editor-bridge)$/}, args => ({
      path: args.path, namespace: "preview-cloud"
    }));
    builder.onLoad({filter: /.*/, namespace: "preview-cloud"}, args => ({
      contents: args.path.endsWith("use-cloud-projects")
        ? 'export function useCloudProjects(){return {user:null,projects:[],projectId:null,live:false,status:"local",statusLabel:"Local",listLoading:false,error:null,newProject:async()=>{},openProject:async()=>{},saveNow:async()=>false,deleteProject:async()=>{},reloadProject:async()=>{}}}'
        : 'export function useMcpEditorBridge(){return {status:"offline",sessionId:null,message:"MCP indisponível na prévia local"}}',
      loader: "js"
    }));
    builder.onLoad({filter: /globals\.css$/}, async args => {
      const css = await readFile(args.path,"utf8");
      const result = await postcss([tailwind({content:[path.join(root,"src/**/*.{ts,tsx}")]})]).process(css,{from:args.path});
      return {contents:result.css,loader:"css",resolveDir:path.dirname(args.path)};
    });
  }
};
await build({ absWorkingDir: root, entryPoints: ["preview/studio/main.tsx"], bundle: true,
  minify: true, platform: "browser", target: "es2020", jsx:"automatic", outfile: path.join(out, "app.js"),
  plugins:[previewPlugin], define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_ROFORGE_PREVIEW": '"1"' } });
await writeFile(path.join(out, "index.html"), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Roforge — Estúdio de interfaces</title><link rel="stylesheet" href="./app.css"></head><body><div id="root"></div><script defer src="./app.js"></script></body></html>`);
