/* YBDrivers mini template runtime.
   Renders the site's page templates (holes, sc-for, sc-if, dc-import) to HTML strings,
   both at build time (Node) and in the browser, where it re-renders on state changes. */
(function (root) {
  'use strict';

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; this._rerender = null; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      this.state = Object.assign({}, this.state, p);
      if (this._rerender) this._rerender();
    }
    forceUpdate() { if (this._rerender) this._rerender(); }
  }

  const HOLE = /\{\{\s*([^{}]+?)\s*\}\}/g;
  const escText = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^'.*'$|^".*"$/.test(path)) return path.slice(1, -1);
    let cur = scope;
    for (const part of path.split('.')) {
      if (cur == null) return undefined;
      cur = cur[part];
    }
    return cur;
  }

  // Split a template into text chunks and block nodes (sc-for, sc-if, dc-import).
  function parse(src) {
    const out = [];
    const re = /<(sc-for|sc-if|dc-import)\b([^>]*)>/g;
    let pos = 0, m;
    while ((m = re.exec(src))) {
      const tag = m[1];
      out.push({ t: 'text', v: src.slice(pos, m.index) });
      // find the matching close tag, counting nesting of the same tag
      const open = new RegExp('<' + tag + '\\b[^>]*>|</' + tag + '>', 'g');
      open.lastIndex = re.lastIndex;
      let depth = 1, mm, end = -1, closeEnd = -1;
      while ((mm = open.exec(src))) {
        if (mm[0].startsWith('</')) { depth--; if (!depth) { end = mm.index; closeEnd = open.lastIndex; break; } }
        else depth++;
      }
      if (end < 0) throw new Error('Unclosed <' + tag + '>');
      out.push({ t: tag, attrs: parseAttrs(m[2]), body: parse(src.slice(re.lastIndex, end)) });
      pos = closeEnd; re.lastIndex = closeEnd;
    }
    out.push({ t: 'text', v: src.slice(pos) });
    return out;
  }

  function parseAttrs(s) {
    const a = {}; const re = /([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g; let m;
    while ((m = re.exec(s))) a[m[1]] = m[3] !== undefined ? m[3] : m[4];
    return a;
  }

  function attrValue(raw, scope) {
    const whole = raw.match(/^\s*\{\{\s*([^{}]+?)\s*\}\}\s*$/);
    if (whole) return lookup(scope, whole[1]);
    return raw.replace(HOLE, (_, p) => { const v = lookup(scope, p); return v == null ? '' : v; });
  }

  // Substitute holes inside a plain text chunk (which may contain tags and attributes).
  function renderText(chunk, scope, ctx) {
    // attribute holes:  name="...{{x}}..."
    chunk = chunk.replace(/([\w:-]+)="([^"]*\{\{[^"]*)"/g, (all, name, raw) => {
      const v = attrValue(raw, scope);
      if (/^on[A-Z]/.test(name)) {
        if (typeof v !== 'function') return '';
        const id = 'h' + (ctx.handlers.length);
        ctx.handlers.push(v);
        return 'data-dc-' + name.slice(2).toLowerCase() + '="' + id + '"';
      }
      if (v === false || v == null) return name === 'aria-pressed' || name === 'aria-selected' || name === 'aria-expanded' ? name + '="false"' : '';
      return name + '="' + escAttr(v) + '"';
    });
    return chunk.replace(HOLE, (_, p) => { const v = lookup(scope, p); return v == null ? '' : escText(v); });
  }

  function renderNodes(nodes, scope, ctx) {
    let html = '';
    for (const n of nodes) {
      if (n.t === 'text') html += renderText(n.v, scope, ctx);
      else if (n.t === 'sc-if') { if (attrValue(n.attrs.value || '', scope)) html += renderNodes(n.body, scope, ctx); }
      else if (n.t === 'sc-for') {
        const list = attrValue(n.attrs.list || '', scope) || [];
        const as = n.attrs.as || 'item';
        list.forEach((item, i) => {
          const s = Object.create(scope); s[as] = item; s.$index = i;
          html += renderNodes(n.body, s, ctx);
        });
      } else if (n.t === 'dc-import') {
        const props = {};
        for (const [k, raw] of Object.entries(n.attrs)) {
          if (k === 'name' || k.startsWith('hint-')) continue;
          props[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = attrValue(raw, scope);
        }
        html += renderComponent(ctx.registry, n.attrs.name, props, ctx);
      }
    }
    return html;
  }

  // registry: { Name: { template, Component, defaults } }
  function renderComponent(registry, name, props, ctx, instance) {
    const def = registry[name];
    if (!def) throw new Error('Unknown component ' + name);
    const inst = instance || new def.Component(Object.assign({}, def.defaults, props));
    const vals = inst.renderVals ? inst.renderVals() : {};
    def._parsed = def._parsed || parse(def.template);
    return renderNodes(def._parsed, vals, ctx);
  }

  function makeComponent(code) {
    // eslint-disable-next-line no-new-func
    return new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
  }

  // ---------- browser: hydrate + morph ----------
  function morph(from, to) {
    if (from.__dcKeep) return; // owned by an add-on (e.g. the live map)
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) { from.replaceWith(to.cloneNode(true)); return; }
    if (from.nodeType === 3 || from.nodeType === 8) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    if (from.nodeType !== 1) return;
    const keepValue = /^(INPUT|SELECT|TEXTAREA)$/.test(from.nodeName);
    for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
    for (const a of Array.from(to.attributes)) {
      if (keepValue && a.name === 'value') {
        // state changed the value (e.g. a picked suggestion): update what the field shows
        if (from.getAttribute('value') !== a.value) { from.setAttribute('value', a.value); if (from.value !== a.value) from.value = a.value; }
        continue;
      }
      if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    }
    const fc = Array.from(from.childNodes), tc = Array.from(to.childNodes);
    for (let i = 0; i < tc.length; i++) { if (i < fc.length) morph(fc[i], tc[i]); else from.appendChild(tc[i].cloneNode(true)); }
    for (let i = tc.length; i < fc.length; i++) fc[i].remove();
  }

  function mount(rootEl, registry, name) {
    const def = registry[name];
    const inst = new def.Component(Object.assign({}, def.defaults));
    let ctx = { registry, handlers: [] };
    const render = () => {
      ctx = { registry, handlers: [] };
      const html = renderComponent(registry, name, {}, ctx, inst);
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      const next = rootEl.cloneNode(false);
      next.appendChild(tpl.content);
      morph(rootEl, next);
      app.listeners.forEach((f) => { try { f(inst.state); } catch (e) { /* add-on errors never break the page */ } });
    };
    const app = { inst, rerender: () => render(), listeners: [] };
    if (typeof window !== 'undefined') window.YBApp = app;
    inst._rerender = render;
    ['click', 'change', 'input'].forEach((type) => {
      rootEl.addEventListener(type, (e) => {
        const el = e.target.closest('[data-dc-' + type + ']');
        if (!el || !rootEl.contains(el)) return;
        const h = ctx.handlers[Number(el.getAttribute('data-dc-' + type).slice(1))];
        if (h) h(e);
      });
    });
    render(); // first pass replaces the prerendered markup with live handlers

    // Real header height as a CSS variable, so the home hero can fill exactly
    // one screen below it (the header wraps to two rows on small laptops).
    const setHeaderH = () => {
      const h = document.querySelector('header');
      if (h) document.documentElement.style.setProperty('--yb-header-h', Math.round(h.getBoundingClientRect().height) + 'px');
    };
    setHeaderH();
    window.addEventListener('resize', setHeaderH);

    // Copy buttons: <button data-copy="text"> copies the text and shows "Copied".
    document.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('[data-copy]');
      if (!btn) return;
      const text = btn.getAttribute('data-copy');
      const done = () => {
        const label = btn.querySelector('.yb-copy-label');
        btn.setAttribute('data-copied', 'true');
        if (label) label.textContent = 'Copied';
        clearTimeout(btn.__ybT);
        btn.__ybT = setTimeout(() => { btn.removeAttribute('data-copied'); if (label) label.textContent = 'Copy'; }, 2000);
      };
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { window.prompt('Copy this:', text); }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    });

    // Mobile menu (<details class="yb-menu">): close on a tap or click outside it,
    // on Escape (focus goes back to the menu button), and after choosing a link.
    const closeMenus = (except) => {
      document.querySelectorAll('details.yb-menu[open]').forEach((d) => { if (d !== except) d.removeAttribute('open'); });
    };
    document.addEventListener('click', (e) => {
      const inMenu = e.target.closest && e.target.closest('details.yb-menu');
      if (!inMenu) { closeMenus(); return; }
      if (e.target.closest('.yb-menu-panel a')) inMenu.removeAttribute('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const open = document.querySelector('details.yb-menu[open]');
      if (!open) return;
      open.removeAttribute('open');
      const s = open.querySelector('summary'); if (s) s.focus();
    });
  }

  const api = { DCLogic, parse, renderComponent, makeComponent, mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.YBRuntime = api;
})(typeof window !== 'undefined' ? window : globalThis);
