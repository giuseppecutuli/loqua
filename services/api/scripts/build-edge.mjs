#!/usr/bin/env node
// Bundles the API (and the workspace packages it uses) into one ESM file that the Supabase
// Edge Function imports. Deno runs Node built-ins through `node:` specifiers, and CommonJS
// dependencies (pg) get a real `require` via createRequire.
import { readFile } from 'node:fs/promises';
import { builtinModules } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const outfile = path.join(root, 'supabase/functions/api/api.bundle.mjs');

// Deno only resolves Node built-ins with the `node:` prefix; some dependencies omit it.
const builtins = new Set(builtinModules.filter((name) => !name.startsWith('_')));
const nodePrefix = {
  name: 'node-prefix',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^[a-z_/]+$/ }, (args) =>
      builtins.has(args.path) ? { path: `node:${args.path}`, external: true } : undefined,
    );
  },
};

// The hosted deploy API rejects large uploads (6.7 MB got HTTP 413), so the generated scenario
// bank is embedded gzipped and unpacked once at startup.
const MAX_BUNDLE_MB = 4.5;
const compressedBank = {
  name: 'compressed-bank',
  setup(pluginBuild) {
    pluginBuild.onLoad({ filter: /scenarios-generated\.json$/ }, async (args) => {
      const bank = JSON.stringify(JSON.parse(await readFile(args.path, 'utf8')));
      const packed = gzipSync(bank, { level: 9 }).toString('base64');
      return {
        loader: 'js',
        contents: [
          "import { Buffer } from 'node:buffer';",
          "import { gunzipSync } from 'node:zlib';",
          `export default JSON.parse(gunzipSync(Buffer.from('${packed}', 'base64')).toString('utf8'));`,
        ].join('\n'),
      };
    });
  },
};

const result = await build({
  entryPoints: [path.join(root, 'services/api/src/edge.ts')],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  // Identifiers stay readable in production stack traces.
  minifyWhitespace: true,
  minifySyntax: true,
  sourcemap: false,
  legalComments: 'none',
  // Optional native/runtime-specific modules pg probes for and never needs here.
  external: ['pg-native', 'cloudflare:sockets'],
  banner: {
    // Deno has no Node globals; CommonJS dependencies (pg) expect them.
    js: [
      "import { createRequire as __createRequire } from 'node:module';",
      "import { Buffer as __Buffer } from 'node:buffer';",
      "import __process from 'node:process';",
      'const require = __createRequire(import.meta.url);',
      'globalThis.Buffer ??= __Buffer;',
      'globalThis.process ??= __process;',
      'globalThis.global ??= globalThis;',
    ].join('\n'),
  },
  plugins: [nodePrefix, compressedBank],
  metafile: true,
  logLevel: 'warning',
});
const bytes = Object.values(result.metafile.outputs).reduce((sum, out) => sum + out.bytes, 0);
const megabytes = bytes / 1024 / 1024;
console.log(`edge bundle: ${path.relative(root, outfile)} (${megabytes.toFixed(2)} MB)`);
if (megabytes > MAX_BUNDLE_MB) {
  console.error(`edge bundle exceeds ${MAX_BUNDLE_MB} MB: the hosted deploy would be rejected`);
  process.exit(1);
}
