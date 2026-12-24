// node scripts/shot.mjs OUTDIR name:x,z,lookx,lookz[,dy][,hour][,pitch] ...   (dy = височина над земята; 0 = пеша)
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const out = process.argv[2], specs = process.argv.slice(3); fs.mkdirSync(out, { recursive: true }); const q = process.env.Q || 1, W = +(process.env.W || 1600), H = +(process.env.H || 900), url = process.env.URL || 'http://localhost:5188/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 500)); }); p.on('pageerror', e => errs.push('PAGE ' + e.message)); await p.goto(url + '?shot&q=' + q + (process.env.DBG ? '&debug=1' : ''));
try { await p.waitForFunction(() => window.__p?.ready, null, { timeout: 45000 }); } catch { console.log('НЕ СЕ ЗАРЕДИ'); }
console.log(await p.evaluate(() => { const g = __p.R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return { gpu: g.getParameter(e.UNMASKED_RENDERER_WEBGL), ready: Math.round(__p.ready) }; }));
for (const s of specs) { const [n, a] = s.split(':'), [x, z, lx, lz, dy = 0, h = 16.4, pi = 0] = a.split(',').map(Number);
  await p.evaluate(([x, z, lx, lz, dy, h, pi]) => { const P = __p.pl; __p.setHour(h); P.fly = dy > 0; P.teleport(x, z, lx, lz, dy < 0); if (dy > 0) P.pos.y += dy; P.pitch = pi; P.apply(0); }, [x, z, lx, lz, dy, h, pi]);
  await p.waitForTimeout(500); try { await p.waitForFunction(() => __p.pending === 0 || __p.world.tiles.filter(t => Math.hypot(t.x - __p.pl.pos.x, t.z - __p.pl.pos.z) < 700).every(t => t.near >= 0 && !t.busy), null, { timeout: 12000 }); } catch { } await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${n}.jpg`, quality: 82, type: 'jpeg' }); console.log(n, await p.evaluate(() => `${__p.fps.toFixed(0)}fps ${__p.R.info.render.calls}c ${(__p.R.info.render.triangles / 1e6).toFixed(2)}Mt y=${__p.pl.pos.y.toFixed(1)}`)); }
console.log([...new Set(errs)].slice(0, 8).join('\n') || 'без грешки'); await b.close();
