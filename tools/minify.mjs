// Shrinks the deployed page (dist/index.html) so it downloads and starts faster: the game script is minified with terser
// (comments and spaces dropped, local names shortened; top-level names are kept, since the game's files share them and
// patch each other's functions by name), and the styles lose their comments and spacing. src/ and index.html stay as they
// are: readable, with their comments. Run by deploy.sh.   node tools/minify.mjs dist/index.html
import {readFileSync, writeFileSync} from 'node:fs';
import {minify} from 'terser';

const file = process.argv[2];
let html = readFileSync(file, 'utf8');
const before = html.length;

const css = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (_, s) => `<style>${css(s)}</style>`);

const parts = [];
html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code, at) => { parts.push({m, code, at}); return m; });
let out = '', last = 0;
for (const p of parts) {
  const r = await minify(p.code, {
    ecma: 2020, module: false, toplevel: false,
    compress: {passes: 1, keep_fargs: true, keep_infinity: true, toplevel: false, unused: true},
    mangle: {toplevel: false},
    format: {comments: false}
  });
  out += html.slice(last, p.at) + '<script>' + r.code + '</script>';
  last = p.at + p.m.length;
}
html = out + html.slice(last);
html = html.replace(/<!--[\s\S]*?-->/g, '');
writeFileSync(file, html);
console.log(`minified ${file}: ${(before / 1024).toFixed(0)} KB -> ${(html.length / 1024).toFixed(0)} KB`);
