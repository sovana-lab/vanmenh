// Export the same two review layers used by the server data loader.
// The output is a catalog, not a list of rules proven to match real charts.
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const compiled = await build({
  stdin: {
    contents: "export { reviewTanBien } from './api/_lib/tanBien.ts'; export { palaceEvidence } from './api/_lib/palaceEvidence.ts';",
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].contents).toString('base64');
const { reviewTanBien, palaceEvidence } = await import(moduleUrl);
const rules = JSON.parse(await readFile('kb/vanmenh_rules.json', 'utf8'));
process.stdout.write(JSON.stringify(rules.map(reviewTanBien).map(palaceEvidence)));
