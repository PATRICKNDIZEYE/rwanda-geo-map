import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { index: 'src/index.ts', data: 'src/data.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: false,
    clean: true,
    // Externalize peer deps + large JSON data files (served via /data/* path exports)
    external: [
      'react',
      'react-dom',
      'leaflet',
      'react-leaflet',
      /\.\.\/data\/.*/,
      /data\/villages/,
      /data\/provinces/,
      /data\/admin-lookup/,
    ],
    esbuildOptions(options) {
      options.jsx = 'automatic';
    },
  },
]);
