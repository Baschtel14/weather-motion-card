// Baut dist/weather-motion-card.js: eine einzige Datei ohne nachgeladene Teile.
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import * as esbuild from "esbuild";

const serve = process.argv.includes("--serve");
const pkg = JSON.parse(await readFile("package.json", "utf8"));

/** Lädt `bundle-text:`-Importe als verkleinerten Text */
const cssText = {
  name: "css-text",
  setup(build) {
    build.onResolve({ filter: /^bundle-text:/ }, (args) => ({
      path: resolve(dirname(args.importer), args.path.slice("bundle-text:".length)),
      namespace: "css-text",
    }));
    build.onLoad({ filter: /.*/, namespace: "css-text" }, async (args) => {
      const css = await readFile(args.path, "utf8");
      const { code } = await esbuild.transform(css, { loader: "css", minify: true });
      return { contents: `export default ${JSON.stringify(code)};`, loader: "js", watchFiles: [args.path] };
    });
  },
};

const options = {
  entryPoints: ["src/index.ts"],
  outfile: "dist/weather-motion-card.js",
  bundle: true,
  format: "esm",
  target: ["es2021", "safari15"],
  minify: !serve,
  sourcemap: serve ? "inline" : false,
  legalComments: "eof",
  charset: "utf8",
  define: { __CARD_VERSION__: JSON.stringify(pkg.version) },
  plugins: [cssText],
  logLevel: "info",
};

if (serve) {
  const ctx = await esbuild.context({
    ...options,
    entryPoints: { "weather-motion-card": "src/index.ts", demo: "demo/demo.ts" },
    outfile: undefined,
    outdir: "demo/build",
  });
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: ".", port: 8090 });
  console.log(`Demo: http://localhost:${port}/demo/`);
} else {
  await esbuild.build(options);
  const size = (await readFile(options.outfile)).length;
  const gzip = gzipSync(await readFile(options.outfile)).length;
  console.log(`v${pkg.version}: ${Math.round(size / 1024)} KB, komprimiert ${Math.round(gzip / 1024)} KB`);
}
