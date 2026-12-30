import { build, context } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";

const shared = {
  bundle: true, format: "iife", target: "es2020", minify: true,
  legalComments: "inline", define: { "process.env.NODE_ENV": '"production"' }
};
await mkdir("dist", { recursive: true });
await build({ ...shared, entryPoints: ["Vanilla.ts"], globalName: "HuixinEffort", outfile: "dist/reasoning-effort.js" });
await copyFile("index.html", "dist/index.html");
const demo = { ...shared, entryPoints: ["demo.tsx"], outfile: "dist/demo.js" };
if (process.argv.includes("--serve")) {
  const server = await context(demo);
  const { port } = await server.serve({ servedir: "dist", host: "127.0.0.1" });
  console.log("http://127.0.0.1:" + port);
} else {
  await build(demo);
}
