/**
 * generateSwagger.ts — Emit swagger-output.json from the authored OpenAPI doc.
 *
 * `src/docs/openapi.ts` is the source of truth; this writes it to a static JSON
 * file at the backend root that app.ts loads at runtime. Wired into predev/prebuild
 * so the served spec is always in sync. Run manually with: npm run swagger:gen
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { openapiDocument } from './openapi';

const outputPath = path.resolve(__dirname, '../../swagger-output.json');

writeFileSync(outputPath, `${JSON.stringify(openapiDocument, null, 2)}\n`);

// eslint-disable-next-line no-console
console.log(`swagger-output.json written to ${outputPath}`);
