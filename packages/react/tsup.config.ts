import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  // No Rollup treeshake pass here: it strips the "use client" directive.
  sourcemap: true,
  target: 'es2022',
  platform: 'browser',
  // The component touches the DOM, so it is a client component in the
  // Next.js App Router. The directive has to survive bundling.
  banner: { js: '"use client";' },
  external: ['react', 'react-dom', 'react/jsx-runtime', 'slidafaction'],
  outExtension({ format }) {
    return { js: format === 'cjs' ? '.cjs' : '.js' };
  },
});
