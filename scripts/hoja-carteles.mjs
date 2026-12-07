#!/usr/bin/env node
/** Hoja uniforme del catálogo: todos los carteles de public/carteles/ en cuadrícula, sobre el fondo
 *  de cartel del tema claro. Salida: design/hoja-catalogo-claro.png. No necesita el sitio servido. */
import { chromium } from 'playwright';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
const dir = 'public/carteles';
const ids = process.argv.slice(2);
const archivos = readdirSync(dir).filter((f) => f.endsWith('.png') && (!ids.length || ids.includes(f.replace('.png', '')))).sort();
const salida = process.env.SALIDA ?? 'design/hoja-catalogo-claro.png';
const css = readFileSync('design/tokens.css', 'utf8');
const centro = css.match(/--claro-cartel-fondo-centro:\s*(#[0-9A-Fa-f]+)/)?.[1] ?? '#E6E6EA';
const celdas = archivos.map((f) => `<figure><img src="data:image/png;base64,${readFileSync(`${dir}/${f}`).toString('base64')}"><figcaption>${f.replace('.png', '')}</figcaption></figure>`).join('');
const html = `<style>body{margin:0;padding:12px;background:#FAFAFB;font:10px sans-serif;display:grid;grid-template-columns:repeat(${Math.min(12, archivos.length)},170px);gap:8px}
figure{margin:0}img{display:block;width:170px;height:238px;background:${centro}}figcaption{height:12px;overflow:hidden;white-space:nowrap}</style>${celdas}`;

const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: Math.min(12, archivos.length) * 178 + 24, height: 800 } });
await p.setContent(html);
await p.waitForTimeout(500);
await p.screenshot({ path: salida, fullPage: true });
await nav.close();
console.log(`${archivos.length} carteles → ${salida}`);
