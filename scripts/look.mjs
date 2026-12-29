#!/usr/bin/env node
// Plays the built page headlessly and takes pictures: node scripts/look.mjs [outDir] [--phone]   (needs Playwright)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR ?? '/')('playwright');
const out = resolve(process.argv[2]?.startsWith('--') || !process.argv[2] ? 'dist/look' : process.argv[2]), phone = process.argv.includes('--phone'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), page = await browser.newPage(phone ? { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true } : { viewport: { width: 1200, height: 750 } }), bad = [];
page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
const t0 = Date.now(); await page.goto(`file://${resolve('dist/flight_simulator.html')}?check`); await page.waitForSelector('#title.ready', { timeout: 90000 }); console.log(`ready in ${Date.now() - t0} ms`);
const shot = async (name) => { await page.screenshot({ path: `${out}/${phone ? 'phone_' : ''}${name}.png` }); console.log(name, JSON.stringify(await page.evaluate(() => flight.state))); };
await page.waitForTimeout(600); await shot('title'); await page.click('#fly');
// put the plane somewhere, look, take a picture
const at = (view, x, y, z, heading, speed = 55, tilt = null) => page.evaluate(([view, x, y, z, heading, speed, tilt]) => { const P = flightParts, q = P.createPlane({ x, y, z, heading, speed, ground: y === null }); if (y === null) q.y = P.map.height(x, z) + 1.5; q.throttle = 0.7; q.rpm = 0.8; P.input.throttle = 0.7; if (tilt) { const c = Math.cos(tilt), s = Math.sin(tilt), l = [q.f[2], 0, -q.f[0]]; q.u = [-l[0] * s, c, -l[2] * s]; } P.p = q; P.cam.set(view); P.showView(); }, [view, x, y, z, heading, speed, tilt]);
for (const [name, ...a] of [['runway', 'behind', 0, null, -330, 0, 0], ['pilot', 'cockpit', 0, 120, 200, 0.6], ['behind', 'behind', -300, 150, 200, 0.9, 55, 0.4], ['above', 'above', 380, 120, -60, 0.4], ['castle', 'behind', -560, 125, 260, 1.02], ['mountain', 'behind', 60, 190, 420, -0.5], ['approach', 'cockpit', 5, 70, -760, 0], ['coast', 'behind', 300, 220, -1500, 0]]) { await at(...a); await page.waitForTimeout(700); await shot(name); }
await browser.close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
