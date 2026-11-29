/**
 * styles.css -> src/styles.generated.ts
 *
 * The shadow-DOM path needs the core CSS as a string, because a shadow root
 * cannot see the page's stylesheets. The file is generated and committed, so
 * that tsc, vitest and tsup all just see plain TypeScript; `npm run build`,
 * `test` and `typecheck` regenerate it first.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../src/styles.css', import.meta.url);
const target = new URL('../src/styles.generated.ts', import.meta.url);

const css = readFileSync(source, 'utf8');

const escaped = css
  .split('\\')
  .join('\\\\')
  .split('`')
  .join('\\`')
  .split('${')
  .join('\\${');

const out = `/**
 * GENERATED FILE - do not edit.
 * Run \`npm run gen:css\` after changing src/styles.css.
 */

/** The core stylesheet, verbatim, for injection into a shadow root. */
export const CORE_CSS = \`${escaped}\`;
`;

writeFileSync(target, out, 'utf8');
process.stdout.write(`styles.generated.ts yazildi (${css.length} bayt CSS)\n`);
