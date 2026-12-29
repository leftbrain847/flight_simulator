import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPage } from '../scripts/build.mjs';
import { checkVendor } from '../vendor/3d_engine/check_vendor.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
test('the game builds to one page that fetches nothing', async () => {
  const html = await buildPage(root); assert.ok(html.length > 5e5 && html.length < 4e6, `${html.length} bytes`); assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=|@import|url\(\s*['"]?https?:/i); assert.match(html, /<title>Flight Simulator<\/title>/); assert.match(html, /The MIT License/);
});
test('the engine copy is untouched', () => assert.deepEqual(checkVendor(new URL('../vendor/3d_engine/', import.meta.url)).problems, []));
