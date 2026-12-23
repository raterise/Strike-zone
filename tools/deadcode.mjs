// Finds (and with --fix removes) top-level functions and constants that nothing in the game mentions any more.
//   node tools/deadcode.mjs          list them        node tools/deadcode.mjs --fix    remove them, repeating until none are left
// Careful on purpose: a name counts as used if it appears anywhere else in src/, prototype/, tools/ or tests/, even inside a string. Constants
// are only removed when their value is plain data or a function (nothing that runs code). Check the maps and a match afterwards.
import {readFileSync, writeFileSync, readdirSync, statSync} from 'node:fs';
import {parse} from 'acorn';
const HANDS_OFF = ['src/d2_snd.js', 'src/d9_audio.js', 'src/e1_viewmodel.js'];   // the sound and the old viewmodel: never edited
const files = readFileSync('build.sh', 'utf8').match(/FILES="([^"]*)"/)[1].split(' ').filter(f => f.endsWith('.js'));
const fix = process.argv.includes('--fix'), walk = d => readdirSync(d).flatMap(n => { const p = d + '/' + n; return n === 'node_modules' || n === 'results' ? [] : statSync(p).isDirectory() ? walk(p) : /\.(m?js|py|html)$/.test(n) ? [p] : []; });
const others = ['prototype', 'tools', 'tests'].flatMap(walk).filter(f => !f.endsWith('deadcode.mjs')).map(f => readFileSync(f, 'utf8')).join('\n') + readFileSync('src/a_head.html', 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, ''), words = s => s.match(/[A-Za-z_$][\w$]*/g) || [];
const pure = n => !n || ['Literal', 'FunctionExpression', 'ArrowFunctionExpression', 'Identifier'].includes(n.type) || n.type === 'TemplateLiteral' && !n.expressions.length || n.type === 'UnaryExpression' && pure(n.argument)
  || n.type === 'ArrayExpression' && n.elements.every(pure) || n.type === 'ObjectExpression' && n.properties.every(p => p.type === 'Property' && !p.computed && pure(p.value)) || n.type === 'BinaryExpression' && pure(n.left) && pure(n.right);
let total = 0;
for (let round = 1; ; round++) {
  const src = Object.fromEntries(files.map(f => [f, readFileSync(f, 'utf8').replace(/<\/script>[\s\S]*$/, m => ' '.repeat(m.length))])), count = new Map();
  for (const w of words(strip(Object.values(src).join('\n')) + '\n' + strip(others))) count.set(w, (count.get(w) || 0) + 1);
  let hit = 0;
  for (const f of files) { if (HANDS_OFF.includes(f)) continue;
    const cuts = [];let ast; try { ast = parse(src[f], {ecmaVersion: 'latest'}); } catch (e) { if (round === 1) console.log('skipped', f, e.message); continue; }
    for (const n of ast.body) {
      const own = (id, node) => words(strip(src[f].slice(node.start, node.end))).filter(w => w === id).length;
      if (n.type === 'FunctionDeclaration' && count.get(n.id.name) <= own(n.id.name, n)) cuts.push([n.start, n.end, n.id.name]);
      else if (n.type === 'VariableDeclaration' && n.declarations.length === 1 && n.declarations[0].id.type === 'Identifier' && pure(n.declarations[0].init) && count.get(n.declarations[0].id.name) <= own(n.declarations[0].id.name, n)) cuts.push([n.start, n.end, n.declarations[0].id.name]);
    }
    if (!cuts.length) continue;
    let s = readFileSync(f, 'utf8');
    for (const [a, b, name] of cuts.reverse()) {
      let i = a, j = b; const c = s.slice(0, a).match(/(?:^|\n)(\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n?)$/);   // its own comment, when that sits right above it
      if (c && !/={6,}|-{8,}/.test(c[1])) i = a - c[1].length;
      if (s[j] === '\n' && (i === 0 || s[i - 1] === '\n')) j++;
      console.log(`${fix ? 'removed' : 'unused'} ${name} (${f}, ${b - a} bytes)`); hit++; total += j - i; s = s.slice(0, i) + s.slice(j);
    }
    if (fix) writeFileSync(f, s);
  }
  if (!fix || !hit) break;
}
console.log(`${(total / 1024).toFixed(1)} KB ${fix ? 'removed' : 'unused'}`);
