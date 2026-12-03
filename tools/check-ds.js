#!/usr/bin/env node
/*
 * Design-system check for YBDrivers page files.
 *
 *   node tools/check-ds.js src
 *
 * Fails (exit 1) when a page uses a colour that is not a token in
 * src/yb-system.css, a corner radius off the scale, or a pill button
 * without its .yb-btn tone class. The build runs it too and prints the
 * same list as warnings. DesignSystem.dc.html is the reference board
 * and is skipped.
 */
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] || 'src';
const css = fs.readFileSync(path.join(SRC, 'yb-system.css'), 'utf8');
const root = (css.match(/:root\s*\{([\s\S]*?)\n\}/) || [, ''])[1];

const norm = (h) => {
  h = h.toUpperCase();
  if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  return h;
};
const PALETTE = new Set((root.match(/#[0-9A-Fa-f]{3,6}\b/g) || []).map(norm));
PALETTE.add('#000000'); PALETTE.add('#FFFFFF');
const RADII = new Set(['12px', '16px', '24px', '999px', '50%']);

function check(file) {
  const text = fs.readFileSync(path.join(SRC, file), 'utf8');
  const out = [];
  const lineOf = (i) => text.slice(0, i).split('\n').length;
  for (const m of text.matchAll(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g)) {
    if (/&#|href="#|#[0-9a-f]{3}\w*-/i.test(text.slice(m.index - 2, m.index + 8))) continue;
    if (!PALETTE.has(norm(m[0]))) out.push(`${file}:${lineOf(m.index)}  colour ${m[0]} is not a design-system token`);
  }
  for (const m of text.matchAll(/border-radius:\s*([0-9.]+(?:px|%))/g)) {
    if (!RADII.has(m[1])) out.push(`${file}:${lineOf(m.index)}  radius ${m[1]} is off the scale (12, 16, 24, 999px)`);
  }
  for (const m of text.matchAll(/<(a|button)\b[^>]*class="[^"]*\bpill\b[^"]*"[^>]*>/g)) {
    if (!/yb-btn--(ink|green|soft|white)/.test(m[0])) out.push(`${file}:${lineOf(m.index)}  .pill button has no .yb-btn tone class (ink, green, soft or white)`);
  }
  return out;
}

function run(src) {
  const files = fs.readdirSync(src).filter((f) => f.endsWith('.dc.html') && f !== 'DesignSystem.dc.html');
  return files.flatMap(check);
}

if (require.main === module) {
  const problems = run(SRC);
  if (problems.length) {
    console.error('Design-system check: ' + problems.length + ' problem(s)\n' + problems.join('\n'));
    process.exit(1);
  }
  console.log('Design-system check: all pages follow the system.');
}
module.exports = { run };
