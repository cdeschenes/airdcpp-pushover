import { defineConfig } from 'vite';
import { builtinModules } from 'node:module';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

export default defineConfig(({ mode }) => ({
  define: {
    EXTENSION_NAME: JSON.stringify(pkg.name),
    EXTENSION_VERSION: JSON.stringify(pkg.version),
  },
  build: {
    sourcemap: true,
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: mode === 'production' ? 'src/index.ts' : 'src/main.ts',
      formats: ['cjs'],
      fileName: () => 'main.cjs',
    },
    rollupOptions: {
      external: [
        ...builtinModules,
        ...builtinModules.map((m) => `node:${m}`),
        'airdcpp-apisocket',
        'airdcpp-extension',
        'airdcpp-extension-settings',
        'source-map-support',
        'source-map-support/register',
        'bufferutil',
        'utf-8-validate',
      ],
      output: {
        exports: 'auto',
      },
    },
    minify: mode === 'production',
    target: 'node18',
  },
}));
