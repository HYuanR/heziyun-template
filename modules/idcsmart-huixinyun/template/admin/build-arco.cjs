const fs = require('node:fs/promises');
const path = require('node:path');

async function build() {
    const moduleDir = process.argv[2] && path.resolve(process.argv[2]);
    const resolve = name => require.resolve(name, moduleDir ? { paths: [moduleDir] } : undefined);
    const { build, transform } = require(process.argv[3] || resolve('esbuild'));
    const outDir = path.join(__dirname, 'assets', 'arco');
    const arcoCss = resolve('@arco-design/web-vue/dist/arco.css');
    const vueCompiler = resolve('vue/dist/vue.esm-bundler.js');
    const source = await fs.readFile(arcoCss, 'utf8');
    const arcoStart = source.search(/^\.arco-icon\s*\{/m);
    if (arcoStart < 0) throw new Error('Arco stylesheet is missing its component styles.');

    // Install Arco styles without applying its document reset to the host admin.
    const componentCss = source.slice(arcoStart).replace(/^body\s*\{\s*font-size:[^}]*\}/m, '');
    await fs.mkdir(outDir, { recursive: true });
    const css = await transform(componentCss, { loader: 'css', minify: true });
    await fs.writeFile(path.join(outDir, 'admin.css'), css.code);
    await build({
        absWorkingDir: __dirname,
        entryPoints: ['js/arco-admin.js'],
        outfile: path.join(outDir, 'admin.js'),
        bundle: true,
        minify: true,
        format: 'iife',
        target: 'es2020',
        legalComments: 'linked',
        nodePaths: moduleDir ? [moduleDir] : undefined,
        alias: { vue: vueCompiler },
        define: {
            'process.env.NODE_ENV': '"production"',
            __VUE_OPTIONS_API__: 'true',
            __VUE_PROD_DEVTOOLS__: 'false',
            __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false'
        }
    });
}

build().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
