/* ILLUME v2 — zero-dependency motion + commerce scripts */
(() => {
  'use strict';

  const I = window.Illume || {};
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------- Money ---------------- */
  function formatMoney(cents, format = I.moneyFormat || '₹{{amount}}') {
    if (typeof cents === 'string') cents = cents.replace('.', '');
    const value = Number(cents) || 0;
    const fmt = (n, dec, thou = ',', decSep = '.') => {
      const fixed = (n / 100).toFixed(dec);
      const [int, frac] = fixed.split('.');
      const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, thou);
      return frac ? withSep + decSep + frac : withSep;
    };
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, key) => {
      switch (key) {
        case 'amount_no_decimals': return fmt(value, 0);
        case 'amount_with_comma_separator': return fmt(value, 2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return fmt(value, 0, '.', ',');
        case 'amount_with_apostrophe_separator': return fmt(value, 2, "'", '.');
        default: return fmt(value, 2);
      }
    });
  }

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const el = $('[data-toast]');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  /* ---------------- Curtain ---------------- */
  function initCurtain() {
    const c = $('[data-curtain]');
    if (!c) return;
    if (reduced || !I.motion?.loader || sessionStorage.getItem('illume-curtain')) { c.remove(); return; }
    sessionStorage.setItem('illume-curtain', '1');
    const start = performance.now();
    const done = () => {
      const wait = Math.max(0, 1500 - (performance.now() - start));
      setTimeout(() => {
        c.classList.add('is-done');
        setTimeout(() => c.remove(), 1200);
      }, wait);
    };
    if (document.readyState === 'complete') done(); else window.addEventListener('load', done, { once: true });
    setTimeout(done, 3500); // safety
  }

  /* ---------------- Split text ---------------- */
  function splitText(root) {
    if (root.classList.contains('is-split')) return;
    let w = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            outer.className = 'split-word';
            const inner = document.createElement('span');
            inner.style.setProperty('--w', w++);
            inner.textContent = p;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(root);
    root.classList.add('is-split');
  }

  /* ---------------- Reveal ---------------- */
  let revealIO;
  function initReveal(scope = document) {
    const splitEls = $$('[data-split]', scope);
    splitEls.forEach(splitText);
    const els = $$('[data-reveal], [data-split]', scope);
    if (!document.documentElement.classList.contains('has-reveal') || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    revealIO = revealIO || new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => revealIO.observe(el));
  }

  /* ---------------- Header ---------------- */
  function initHeader() {
    const h = $('[data-header]');
    if (!h) return;
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY;
      h.classList.toggle('is-scrolled', y > 20);
      const menuOpen = document.body.classList.contains('is-locked');
      if (!menuOpen) h.classList.toggle('is-hidden', y > 400 && y > lastY + 2);
      if (y < lastY - 2) h.classList.remove('is-hidden');
      document.documentElement.classList.toggle('header-hidden', h.classList.contains('is-hidden'));
      lastY = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    $$('.nav__item.has-mega', h).forEach((item) => {
      const link = $('.nav__link', item);
      item.addEventListener('mouseenter', () => link.setAttribute('aria-expanded', 'true'));
      item.addEventListener('mouseleave', () => link.setAttribute('aria-expanded', 'false'));
    });
  }

  /* ---------------- Drawers (menu, cart, filters, search) ---------------- */
  const openState = new Set();
  function lock() { document.body.classList.toggle('is-locked', openState.size > 0); }
  function openPanel(panel, overlay) {
    if (!panel) return;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    overlay?.classList.add('is-open');
    openState.add(panel);
    lock();
    const focusable = panel.querySelector('input, button, a');
    setTimeout(() => focusable?.focus({ preventScroll: true }), 350);
  }
  function closePanel(panel, overlay) {
    if (!panel) return;
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    overlay?.classList.remove('is-open');
    openState.delete(panel);
    lock();
  }
  function closeAll() {
    $$('.is-open[aria-hidden="false"]').forEach((p) => closePanel(p));
    $$('.drawer-overlay.is-open').forEach((o) => o.classList.remove('is-open'));
    openState.clear(); lock();
  }

  function initDrawers() {
    const menu = $('[data-mobile-menu]');
    const menuOverlay = $('[data-menu-overlay]');
    $$('[data-menu-open]').forEach((b) => b.addEventListener('click', () => openPanel(menu, menuOverlay)));
    $$('[data-menu-close]').forEach((b) => b.addEventListener('click', () => closePanel(menu, menuOverlay)));
    menuOverlay?.addEventListener('click', () => closePanel(menu, menuOverlay));

    const cart = $('[data-cart-drawer]');
    const cartOverlay = $('[data-drawer-overlay]');
    if (I.cartType === 'drawer') {
      $$('[data-cart-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openCart(); }));
    }
    $$('[data-drawer-close]', cart || document).forEach((b) => b.addEventListener('click', () => closePanel(cart, cartOverlay)));
    cartOverlay?.addEventListener('click', () => closePanel(cart, cartOverlay));

    const filters = $('[data-filter-drawer]');
    const filtersOverlay = $('[data-filter-overlay]');
    $$('[data-filter-open]').forEach((b) => b.addEventListener('click', () => openPanel(filters, filtersOverlay)));
    $$('[data-filter-close]').forEach((b) => b.addEventListener('click', () => closePanel(filters, filtersOverlay)));
    filtersOverlay?.addEventListener('click', () => closePanel(filters, filtersOverlay));

    const search = $('[data-search-overlay]');
    $$('[data-search-open]').forEach((b) => b.addEventListener('click', () => openPanel(search, cartOverlay)));
    $$('[data-search-close]').forEach((b) => b.addEventListener('click', () => closePanel(search, cartOverlay)));
    cartOverlay?.addEventListener('click', () => closePanel(search));

    addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  }

  /* ---------------- Predictive search ---------------- */
  function initSearch() {
    const input = $('[data-search-input]');
    const results = $('[data-search-results]');
    if (!input || !results) return;
    let t, ctrl;
    input.addEventListener('input', () => {
      clearTimeout(t);
      const q = input.value.trim();
      if (q.length < 2) { results.innerHTML = ''; return; }
      t = setTimeout(async () => {
        ctrl?.abort(); ctrl = new AbortController();
        try {
          const url = `${I.routes.predictiveSearch}.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=8`;
          const res = await fetch(url, { signal: ctrl.signal });
          const data = await res.json();
          const products = data?.resources?.results?.products || [];
          results.innerHTML = products.length ? products.map((p, i) => `
            <a class="search-hit" href="${p.url}" style="animation-delay:${i * 50}ms">
              ${p.image ? `<img src="${p.image}${p.image.includes('?') ? '&' : '?'}width=160" alt="" loading="lazy" width="70" height="80">` : ''}
              <div><strong>${p.title}</strong><span>${formatMoney(Math.round(parseFloat(p.price) * 100))}</span></div>
            </a>`).join('') : `<p class="muted">No matches for “${q.replace(/</g, '&lt;')}”.</p>`;
        } catch (e) { /* aborted */ }
      }, 220);
    });
  }

  /* ---------------- Cursor ---------------- */
  function initCursor() {
    if (!finePointer || reduced || !I.motion?.cursor) return;
    const glow = $('[data-cursor-glow]');
    const ring = $('[data-cursor-ring]');
    if (!glow && !ring) return;
    let mx = -999, my = -999, gx = mx, gy = my, rx = mx, ry = my;
    addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    addEventListener('pointerdown', () => ring?.classList.add('is-down'));
    addEventListener('pointerup', () => ring?.classList.remove('is-down'));
    document.addEventListener('mouseover', (e) => {
      const hit = e.target.closest('a, button, label, summary, [data-tilt], input, select');
      ring?.classList.toggle('is-hover', !!hit);
    });
    const loop = () => {
      gx = lerp(gx, mx, 0.08); gy = lerp(gy, my, 0.08);
      rx = lerp(rx, mx, 0.25); ry = lerp(ry, my, 0.25);
      glow?.style.setProperty('--x', gx + 'px'); glow?.style.setProperty('--y', gy + 'px');
      ring?.style.setProperty('--x', rx + 'px'); ring?.style.setProperty('--y', ry + 'px');
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------------- 3D tilt ---------------- */
  function initTilt(scope = document) {
    if (!finePointer || reduced || !I.motion?.tilt) return;
    $$('[data-tilt]', scope).forEach((el) => {
      if (el.dataset.tiltBound) return;
      el.dataset.tiltBound = '1';
      const max = parseFloat(el.dataset.tiltMax || 9);
      let raf;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.classList.add('is-tilting');
          el.style.transform = `rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)`;
          el.style.setProperty('--gx', px * 100 + '%');
          el.style.setProperty('--gy', py * 100 + '%');
        });
      });
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });
  }

  /* ---------------- Magnetic ---------------- */
  function initMagnetic(scope = document) {
    if (!finePointer || reduced) return;
    $$('[data-magnetic]', scope).forEach((el) => {
      if (el.dataset.magBound) return;
      el.dataset.magBound = '1';
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.22}px, ${y * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------------- Scroll engine (parallax, marquee skew, hscroll) ---------------- */
  const scrollFns = [];
  function initScrollEngine() {
    if (reduced) return;
    let lastY = scrollY, velocity = 0, ticking = false;
    const run = () => {
      const y = scrollY;
      velocity = lerp(velocity, y - lastY, 0.2);
      lastY = y;
      scrollFns.forEach((fn) => fn(y, velocity));
      ticking = false;
      if (Math.abs(velocity) > 0.1) { ticking = true; requestAnimationFrame(run); }
    };
    const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    kick();
  }

  function initParallax() {
    if (reduced) return;
    const els = $$('[data-parallax]');
    if (!els.length) return;
    scrollFns.push(() => {
      const vh = innerHeight;
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const f = parseFloat(el.dataset.parallax) || 0.15;
        const offset = (r.top + r.height / 2 - vh / 2) * f;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    });
  }

  function initMarquee() {
    if (reduced) return;
    const ms = $$('[data-marquee]');
    if (!ms.length) return;
    scrollFns.push((y, v) => {
      const skew = clamp(v * -0.35, -10, 10);
      ms.forEach((m) => m.style.setProperty('--skew', skew.toFixed(2) + 'deg'));
    });
  }

  /* ---------------- Hero 3D ---------------- */
  function initHero() {
    $$('[data-hero]').forEach((hero) => {
      const scene = $('[data-hero-scene]', hero);
      const layers = $$('[data-depth]', hero);
      if (reduced || !scene) return;
      let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
      const tick = () => {
        cx = lerp(cx, tx, 0.06); cy = lerp(cy, ty, 0.06);
        scene.style.transform = `rotateY(${cx * 10}deg) rotateX(${-cy * 8}deg)`;
        layers.forEach((l) => {
          const d = parseFloat(l.dataset.depth);
          l.style.transform = `translate3d(${cx * d * 60}px, ${cy * d * 50}px, ${d * 80}px)`;
        });
        if (Math.abs(cx - tx) > 0.001 || Math.abs(cy - ty) > 0.001) requestAnimationFrame(tick); else running = false;
      };
      const start = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
      if (finePointer) {
        hero.addEventListener('pointermove', (e) => {
          const r = hero.getBoundingClientRect();
          tx = (e.clientX - r.left) / r.width - 0.5;
          ty = (e.clientY - r.top) / r.height - 0.5;
          start();
        });
        hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; start(); });
      } else if (window.DeviceOrientationEvent && !('requestPermission' in DeviceOrientationEvent)) {
        addEventListener('deviceorientation', (e) => {
          if (e.gamma == null) return;
          tx = clamp(e.gamma / 40, -0.5, 0.5); ty = clamp((e.beta - 45) / 60, -0.5, 0.5); start();
        }, { passive: true });
      }
      const stage = $('.hero__stage', hero);
      const copy = $('.hero__copy', hero);
      scrollFns.push((y) => {
        const h = hero.offsetHeight;
        if (y > h * 1.2) return;
        const p = clamp(y / h, 0, 1);
        if (stage) stage.style.transform = `translate3d(0, ${p * 120}px, 0) scale(${1 - p * 0.12})`;
        if (copy) { copy.style.transform = `translate3d(0, ${p * -60}px, 0)`; copy.style.opacity = 1 - p * 1.2; }
      });
    });
  }

  /* ---------------- Orbit carousel ---------------- */
  function initOrbit() {
    $$('[data-orbit]').forEach((root) => {
      const stage = $('.orbit__stage', root);
      const ring = $('.orbit__ring', root);
      const items = $$('.orbit__item', root);
      const n = items.length;
      if (!n || !ring) return;
      const step = 360 / n;
      let rot = 0, target = 0, vel = 0, dragging = false, startX = 0, startRot = 0, hover = false, lastMove = 0;
      const auto = root.dataset.autoplay !== 'false' && !reduced;
      const layout = () => {
        const w = items[0].offsetWidth || 260;
        const r = Math.max(w * 1.6, (w / 2 + (innerWidth < 750 ? 14 : 22)) / Math.tan(Math.PI / n), innerWidth < 750 ? 0 : Math.min(innerWidth, 1600) * 0.42);
        items.forEach((it, i) => { it.style.setProperty('--a', i * step + 'deg'); it.style.setProperty('--r', r + 'px'); });
        stage.style.setProperty('--depth', r + 'px');
      };
      layout();
      addEventListener('resize', layout);
      const paint = () => {
        ring.style.setProperty('--rot', rot + 'deg');
        items.forEach((it, i) => {
          const a = ((i * step + rot) % 360 + 360) % 360;
          const facing = Math.cos(a * Math.PI / 180); // 1 = front
          it.style.opacity = (0.25 + 0.75 * clamp((facing + 1) / 2, 0, 1)).toFixed(3);
          it.style.filter = `brightness(${(0.55 + 0.45 * (facing + 1) / 2).toFixed(3)})`;
          it.style.pointerEvents = facing > 0.6 ? 'auto' : 'none';
        });
      };
      const loop = () => {
        if (!dragging) {
          if (auto && !hover && performance.now() - lastMove > 1800) target -= 0.07;
          target += vel; vel *= 0.92;
          rot = lerp(rot, target, 0.08);
        }
        paint();
        requestAnimationFrame(loop);
      };
      loop();
      stage.addEventListener('pointerenter', () => { hover = true; });
      stage.addEventListener('pointerleave', () => { hover = false; });
      stage.addEventListener('pointerdown', (e) => {
        dragging = true; startX = e.clientX; startRot = rot; vel = 0;
        stage.classList.add('is-dragging');
      });
      addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const prev = rot;
        rot = startRot + dx * 0.25; target = rot; vel = (rot - prev) * 0.5; lastMove = performance.now();
      });
      const end = () => { if (!dragging) return; dragging = false; stage.classList.remove('is-dragging'); target = Math.round((rot + vel * 8) / step) * step; vel = 0; };
      addEventListener('pointerup', end);
      addEventListener('pointercancel', end);
      stage.addEventListener('click', (e) => { if (Math.abs(rot - startRot) > 4) e.preventDefault(); }, true);
      $('[data-orbit-prev]', root)?.addEventListener('click', () => { target = Math.round(target / step) * step + step; lastMove = performance.now(); });
      $('[data-orbit-next]', root)?.addEventListener('click', () => { target = Math.round(target / step) * step - step; lastMove = performance.now(); });
    });
  }

  /* ---------------- Lumen light switch ---------------- */
  function initLumen() {
    $$('[data-lumen]').forEach((sec) => {
      const toggle = $('[data-lumen-toggle]', sec);
      const state = $('[data-lumen-state]', sec);
      const visual = $('.lumen__visual', sec);
      const set = (on) => {
        toggle.setAttribute('aria-checked', String(on));
        sec.classList.toggle('is-night', on);
        sec.style.setProperty('--night', on ? 1 : 0);
        if (state) state.textContent = on ? state.dataset.on : state.dataset.off;
      };
      toggle?.addEventListener('click', () => set(toggle.getAttribute('aria-checked') !== 'true'));
      $$('[data-cct]', sec).forEach((b) => b.addEventListener('click', () => {
        $$('[data-cct]', sec).forEach((x) => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        sec.style.setProperty('--tint', b.dataset.cct);
        if (toggle.getAttribute('aria-checked') !== 'true') set(true);
      }));
      if (visual && finePointer) {
        visual.addEventListener('pointermove', (e) => {
          const r = visual.getBoundingClientRect();
          visual.style.setProperty('--gx', ((e.clientX - r.left) / r.width) * 100 + '%');
          visual.style.setProperty('--gy', ((e.clientY - r.top) / r.height) * 100 + '%');
        });
      }
      if (sec.dataset.autoOn === 'true' && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTimeout(() => set(true), 700); io.disconnect(); } }, { threshold: 0.5 });
        io.observe(sec);
      }
    });
  }

  /* ---------------- Horizontal pinned scroll ---------------- */
  function initHScroll() {
    if (reduced) return;
    $$('[data-hscroll]').forEach((sec) => {
      const track = $('.hscroll__track', sec);
      const bar = $('.hscroll__progress', sec);
      const rooms = $$('.room__media', sec);
      if (!track) return;
      let dist = 0;
      const size = () => {
        dist = Math.max(0, track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft));
        sec.style.height = innerHeight + dist + 'px';
      };
      size();
      addEventListener('resize', size);
      addEventListener('load', size);
      scrollFns.push(() => {
        const r = sec.getBoundingClientRect();
        const p = clamp(-r.top / (dist || 1), 0, 1);
        track.style.transform = `translate3d(${-p * dist}px, 0, 0)`;
        bar?.style.setProperty('--p', p);
        rooms.forEach((m) => {
          const rr = m.getBoundingClientRect();
          const c = (rr.left + rr.width / 2 - innerWidth / 2) / innerWidth;
          m.style.setProperty('--shift', (c * -8).toFixed(2));
        });
      });
    });
  }

  /* ---------------- Counters ---------------- */
  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    const run = (el) => {
      const end = parseFloat(el.dataset.count);
      const dec = (el.dataset.count.split('.')[1] || '').length;
      if (reduced) { el.textContent = end.toFixed(dec); return; }
      const dur = 2000, t0 = performance.now();
      const step = (t) => {
        const p = clamp((t - t0) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (end * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
    }), { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- Cart ---------------- */
  const cartDrawer = () => $('[data-cart-drawer]');
  async function getCart() { const r = await fetch(I.routes.cart + '.js', { headers: { Accept: 'application/json' } }); return r.json(); }
  function openCart() {
    renderCart();
    openPanel(cartDrawer(), $('[data-drawer-overlay]'));
  }
  function updateCounts(count) {
    $$('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      if (el.classList.contains('header__count')) {
        el.hidden = count === 0;
        el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump');
      }
    });
  }
  async function renderCart(cartData) {
    const drawer = cartDrawer();
    if (!drawer) return;
    const cart = cartData || await getCart();
    const items = $('[data-cart-items]', drawer);
    const foot = $('[data-cart-foot]', drawer);
    updateCounts(cart.item_count);
    if (!cart.item_count) {
      items.innerHTML = `<div class="cart-empty"><span class="cart-empty__bulb"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/></svg></span><p>Your bag is empty.</p><a href="/collections/all" class="btn btn--outline">Explore the collection</a></div>`;
      foot.hidden = true;
    } else {
      items.innerHTML = cart.items.map((it, i) => {
        const props = it.properties ? Object.entries(it.properties).filter(([k, v]) => v && !k.startsWith('_')).map(([k, v]) => `${k}: ${v}`) : [];
        const meta = [it.variant_title, ...props].filter(Boolean).join(' · ');
        const img = it.image ? `${it.image}${it.image.includes('?') ? '&' : '?'}width=240` : '';
        return `<div class="line-item" style="animation-delay:${i * 60}ms" data-key="${it.key}">
          <a class="line-item__img" href="${it.url}">${img ? `<img src="${img}" alt="" width="92" height="115" loading="lazy">` : ''}</a>
          <div>
            <a class="line-item__title" href="${it.url}">${it.product_title}</a>
            ${meta ? `<div class="line-item__meta">${meta}</div>` : ''}
            <div class="qty">
              <button type="button" data-line-change="${it.quantity - 1}" aria-label="Decrease"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h14"/></svg></button>
              <input type="number" value="${it.quantity}" min="0" aria-label="Quantity" data-line-input>
              <button type="button" data-line-change="${it.quantity + 1}" aria-label="Increase"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 5v14M5 12h14"/></svg></button>
            </div>
          </div>
          <div><div class="line-item__price">${formatMoney(it.final_line_price)}</div><button type="button" class="line-item__remove" data-line-change="0">Remove</button></div>
        </div>`;
      }).join('');
      foot.hidden = false;
      $('[data-cart-subtotal]', drawer).textContent = formatMoney(cart.total_price);
    }
    const meter = $('[data-ship-meter]', drawer);
    if (meter && I.freeShipping > 0) {
      const left = I.freeShipping - cart.total_price;
      $('[data-ship-text]', meter).innerHTML = left > 0 ? `You're <strong>${formatMoney(left)}</strong> away from free delivery` : '✦ Complimentary insured delivery unlocked';
      $('[data-ship-bar]', meter).style.width = clamp(cart.total_price / I.freeShipping * 100, 0, 100) + '%';
    }
  }
  async function changeLine(key, quantity) {
    const r = await fetch(I.routes.cartChange + '.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: key, quantity })
    });
    const cart = await r.json();
    if (cart.status) { toast(cart.description || 'Could not update bag'); return; }
    renderCart(cart);
  }
  function initCart() {
    const drawer = cartDrawer();
    if (drawer) {
      drawer.addEventListener('click', (e) => {
        const b = e.target.closest('[data-line-change]');
        if (!b) return;
        const line = b.closest('[data-key]');
        changeLine(line.dataset.key, parseInt(b.dataset.lineChange, 10));
      });
      drawer.addEventListener('change', (e) => {
        if (!e.target.matches('[data-line-input]')) return;
        const line = e.target.closest('[data-key]');
        changeLine(line.dataset.key, Math.max(0, parseInt(e.target.value, 10) || 0));
      });
      renderCart();
    }

    document.addEventListener('submit', async (e) => {
      const form = e.target.closest('[data-product-form]');
      if (!form) return;
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]') || $('[data-sticky-submit]');
      btn?.classList.add('is-loading');
      try {
        const res = await fetch(I.routes.cartAdd + '.js', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        const data = await res.json();
        if (data.status) { toast(data.description || data.message || 'Could not add to bag'); return; }
        if (I.cartType === 'drawer' && cartDrawer()) { await renderCart(); openPanel(cartDrawer(), $('[data-drawer-overlay]')); }
        else { location.href = I.routes.cart; }
      } catch (err) {
        form.submit();
      } finally {
        btn?.classList.remove('is-loading');
      }
    });

    // Cart page quantity buttons
    $$('[data-qty]').forEach((q) => {
      const input = $('input', q);
      $$('button', q).forEach((b) => b.addEventListener('click', () => {
        input.value = Math.max(0, (parseInt(input.value, 10) || 0) + parseInt(b.dataset.step, 10));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }));
    });
  }

  /* ---------------- Product page ---------------- */
  function initProduct() {
    $$('[data-product]').forEach((root) => {
      const json = $('[data-product-json]', root);
      const product = json ? JSON.parse(json.textContent) : null;
      const form = $('[data-product-form]', root);
      const idInput = form ? $('input[name="id"]', form) : null;
      const gallery = $('[data-gallery]', root);
      const slides = gallery ? $$('.gallery__slide', gallery) : [];
      const thumbs = gallery ? $$('.gallery__thumb', gallery) : [];
      let current = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));

      const go = (i) => {
        if (!slides.length) return;
        current = (i + slides.length) % slides.length;
        slides.forEach((s, k) => s.classList.toggle('is-active', k === current));
        thumbs.forEach((t, k) => t.classList.toggle('is-active', k === current));
        thumbs[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      };
      thumbs.forEach((t, i) => t.addEventListener('click', () => go(i)));
      $('[data-gallery-prev]', root)?.addEventListener('click', () => go(current - 1));
      $('[data-gallery-next]', root)?.addEventListener('click', () => go(current + 1));
      const frame = $('.gallery__frame', root);
      if (frame) {
        let sx = null;
        frame.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
        frame.addEventListener('touchend', (e) => {
          if (sx == null) return;
          const dx = e.changedTouches[0].clientX - sx;
          if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
          sx = null;
        });
      }

      // Light on/off preview
      const lightBtn = $('[data-light-toggle]', root);
      lightBtn?.addEventListener('click', () => {
        const on = lightBtn.getAttribute('aria-pressed') !== 'true';
        lightBtn.setAttribute('aria-pressed', String(on));
        gallery?.classList.toggle('is-night', on);
        const label = $('span', lightBtn);
        if (label) label.textContent = on ? lightBtn.dataset.on : lightBtn.dataset.off;
      });

      // CCT selector
      const cctInput = $('[data-cct-input]', root);
      $$('[data-pdp-cct]', root).forEach((b) => b.addEventListener('click', () => {
        $$('[data-pdp-cct]', root).forEach((x) => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        gallery?.style.setProperty('--tint', b.dataset.pdpCct);
        if (cctInput) cctInput.value = b.dataset.label;
        const lbl = $('[data-cct-label]', root);
        if (lbl) lbl.textContent = b.dataset.label;
        if (lightBtn && lightBtn.getAttribute('aria-pressed') !== 'true') lightBtn.click();
      }));

      // Quantity
      $$('[data-qty-step]', root).forEach((b) => b.addEventListener('click', () => {
        const input = $('[data-qty-input]', root);
        input.value = Math.max(1, (parseInt(input.value, 10) || 1) + parseInt(b.dataset.qtyStep, 10));
      }));

      // Variants
      if (product && form) {
        const btn = $('[data-add-btn]', root);
        const btnLabel = btn ? $('span', btn) : null;
        const priceNow = $('[data-price-now]', root);
        const priceWas = $('[data-price-was]', root);
        const skuEl = $('[data-sku]', root);
        const stickyPrice = $('[data-sticky-price]', root);
        const update = () => {
          const selected = $$('[data-option-index]', root).map((fs) => {
            const checked = $('input:checked', fs);
            return checked ? checked.value : null;
          });
          const variant = product.variants.find((v) => v.options.every((o, i) => o === selected[i]));
          $$('[data-option-index]', root).forEach((fs) => {
            const lbl = $('[data-option-value]', fs);
            const checked = $('input:checked', fs);
            if (lbl && checked) lbl.textContent = checked.value;
          });
          if (!variant) {
            if (btn) { btn.disabled = true; btnLabel.textContent = btn.dataset.unavailable; }
            return;
          }
          idInput.value = variant.id;
          if (priceNow) priceNow.textContent = formatMoney(variant.price);
          if (stickyPrice) stickyPrice.textContent = formatMoney(variant.price);
          if (priceWas) { priceWas.hidden = !(variant.compare_at_price > variant.price); priceWas.textContent = formatMoney(variant.compare_at_price || 0); }
          if (skuEl) { skuEl.textContent = variant.sku || ''; skuEl.parentElement.hidden = !variant.sku; }
          if (btn) { btn.disabled = !variant.available; btnLabel.textContent = variant.available ? btn.dataset.add : btn.dataset.soldout; }
          if (variant.featured_media) {
            const idx = slides.findIndex((s) => s.dataset.mediaId === String(variant.featured_media.id));
            if (idx > -1) go(idx);
          }
          const url = new URL(location.href);
          url.searchParams.set('variant', variant.id);
          history.replaceState({}, '', url.toString());
        };
        $$('[data-option-index] input', root).forEach((inp) => inp.addEventListener('change', update));
      }

      // Sticky buy bar
      const sticky = $('[data-sticky-buy]', root);
      const mainBtn = $('[data-add-btn]', root);
      if (sticky && mainBtn && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(([e]) => {
          sticky.classList.toggle('is-visible', !e.isIntersecting && e.boundingClientRect.top < 0);
        });
        io.observe(mainBtn);
        $('[data-sticky-submit]', sticky)?.addEventListener('click', () => {
          if (mainBtn.disabled) { mainBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
          form.requestSubmit ? form.requestSubmit() : form.submit();
        });
      }
    });
  }

  /* ---------------- Recommendations ---------------- */
  function initRecommendations() {
    $$('[data-recommendations]').forEach(async (el) => {
      try {
        const res = await fetch(el.dataset.url);
        const html = await res.text();
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        const inner = tmp.querySelector('[data-recommendations]');
        if (inner && inner.innerHTML.trim()) {
          el.innerHTML = inner.innerHTML;
          initReveal(el); initTilt(el); initMagnetic(el);
        } else {
          el.closest('section').hidden = true;
        }
      } catch (e) { el.closest('section').hidden = true; }
    });
  }

  /* ---------------- Collection filters & sort ---------------- */
  function initFilters() {
    const form = $('[data-filter-form]');
    const go = (params) => { location.href = `${location.pathname}?${params.toString()}`; };
    const build = () => {
      const params = new URLSearchParams();
      if (form) new FormData(form).forEach((v, k) => { if (v !== '') params.append(k, v); });
      const sort = $('[data-sort]');
      if (sort && sort.value) params.set('sort_by', sort.value);
      const q = new URLSearchParams(location.search).get('q');
      if (q) params.set('q', q);
      return params;
    };
    if (form) {
      form.addEventListener('change', (e) => { if (!e.target.matches('[type="number"]')) go(build()); });
      form.addEventListener('submit', (e) => { e.preventDefault(); go(build()); });
    }
    $('[data-sort]')?.addEventListener('change', () => {
      if (form) { go(build()); return; }
      const params = new URLSearchParams(location.search);
      params.set('sort_by', $('[data-sort]').value);
      go(params);
    });
  }

  /* ---------------- Init ---------------- */
  function init() {
    initCurtain();
    initReveal();
    initHeader();
    initDrawers();
    initSearch();
    initCursor();
    initTilt();
    initMagnetic();
    initHero();
    initParallax();
    initMarquee();
    initHScroll();
    initOrbit();
    initLumen();
    initCounters();
    initCart();
    initProduct();
    initRecommendations();
    initFilters();
    initScrollEngine();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // Theme editor support
  document.addEventListener('shopify:section:load', (e) => {
    initReveal(e.target); initTilt(e.target); initMagnetic(e.target);
    $$('[data-reveal], [data-split]', e.target).forEach((el) => el.classList.add('is-in'));
  });

  window.Illume = Object.assign(I, { formatMoney, openCart, renderCart, toast });
})();

/* Product enquiry: open the panel, keep it open after posting, and publish tracking events */
(() => {
  const panel = document.querySelector('[data-enquiry]');
  const open = () => { if (!panel) return; panel.open = true; panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  document.querySelectorAll('[data-enquiry-open]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(); }));
  if (panel && /contact_posted=true/.test(location.search)) panel.open = true;
  document.querySelectorAll('form[data-track]').forEach((form) => {
    form.addEventListener('submit', () => {
      const data = {};
      form.querySelectorAll('input[type=hidden][name^="contact["], select[name^="contact["]').forEach((el) => {
        data[el.name.slice(8, -1)] = el.value;
      });
      try { window.Shopify && Shopify.analytics && Shopify.analytics.publish(form.dataset.track, data); } catch (e) {}
      (window.dataLayer = window.dataLayer || []).push({ event: form.dataset.track, ...data });
    });
  });
})();

/* ---------------- Product page: zoom, lightbox, light on/off, spec table ---------------- */
(function () {
  const root = document.querySelector('[data-product]');
  if (!root) return;
  const gallery = root.querySelector('[data-gallery]');
  const slides = gallery ? Array.from(gallery.querySelectorAll('.gallery__slide')) : [];
  const thumbs = gallery ? Array.from(gallery.querySelectorAll('.gallery__thumb')) : [];
  const activeIndex = () => Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
  const show = (i) => { if (thumbs[i]) thumbs[i].click(); };

  // Hover zoom (desktop, fine pointer)
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  slides.forEach((slide) => {
    const img = slide.querySelector('img');
    if (!img || !slide.dataset.zoom) return;
    slide.addEventListener('mousemove', (e) => {
      if (!fine.matches) return;
      const r = slide.getBoundingClientRect();
      img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
      slide.classList.add('is-zoomed');
    });
    slide.addEventListener('mouseleave', () => slide.classList.remove('is-zoomed'));
    slide.addEventListener('click', () => openLightbox(slides.indexOf(slide)));
  });

  // Full-screen lightbox
  const lb = document.querySelector('[data-lightbox]');
  const lbImg = lb && lb.querySelector('[data-lightbox-img]');
  const lbCount = lb && lb.querySelector('[data-lightbox-count]');
  const zoomable = slides.filter((s) => s.dataset.zoom);
  let lbIndex = 0;
  function render() {
    const s = zoomable[lbIndex];
    if (!s) return;
    lbImg.src = s.dataset.zoom;
    lbImg.alt = (s.querySelector('img') || {}).alt || '';
    lbImg.classList.remove('is-zoomed');
    if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + zoomable.length;
  }
  function openLightbox(i) {
    if (!lb || !zoomable.length) return;
    const target = slides[i];
    lbIndex = Math.max(0, zoomable.indexOf(target));
    render();
    lb.hidden = false;
    document.body.classList.add('is-locked');
    lb.querySelector('[data-lightbox-close]').focus();
  }
  function closeLightbox() { if (!lb) return; lb.hidden = true; document.body.classList.remove('is-locked'); }
  function step(d) { lbIndex = (lbIndex + d + zoomable.length) % zoomable.length; render(); }
  if (lb) {
    lb.querySelector('[data-lightbox-close]').addEventListener('click', closeLightbox);
    lb.querySelector('[data-lightbox-prev]').addEventListener('click', () => step(-1));
    lb.querySelector('[data-lightbox-next]').addEventListener('click', () => step(1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.matches('[data-lightbox-stage]')) closeLightbox(); });
    lbImg.addEventListener('click', (e) => {
      const r = lbImg.getBoundingClientRect();
      lbImg.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
      lbImg.classList.toggle('is-zoomed');
    });
    let sx = null;
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null; });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  }
  root.querySelector('[data-gallery-zoom]')?.addEventListener('click', () => openLightbox(activeIndex()));

  // Real light on/off: switches between the first unlit image and the image whose alt text has [lit]
  const onoff = root.querySelectorAll('[data-onoff]');
  if (onoff.length) {
    const litIndex = slides.findIndex((s) => s.hasAttribute('data-lit'));
    const offIndex = Math.max(0, slides.findIndex((s) => !s.hasAttribute('data-lit')));
    onoff.forEach((b) => b.addEventListener('click', () => {
      const on = b.dataset.onoff === 'on';
      onoff.forEach((x) => x.classList.toggle('is-active', x === b));
      show(on ? litIndex : offIndex);
    }));
    thumbs.forEach((t, i) => t.addEventListener('click', () => {
      onoff.forEach((x) => x.classList.toggle('is-active', (x.dataset.onoff === 'on') === (i === litIndex)));
    }));
  }

  // Move the "Technical Specifications" table from the description into the spec list
  const specs = root.querySelector('[data-specs]');
  const wrap = root.querySelector('.acc__body .product-specs-wrapper');
  if (specs && wrap) {
    const have = Array.from(specs.querySelectorAll('dt')).map((d) => d.textContent.trim().toLowerCase());
    const skip = ['sku / model', 'category', 'hsn code (gst)'];
    const last = specs.lastElementChild;
    wrap.querySelectorAll('tr').forEach((tr) => {
      const c = tr.querySelectorAll('td, th');
      if (c.length < 2) return;
      const k = c[0].textContent.trim();
      const v = c[1].textContent.trim();
      if (!k || !v || skip.includes(k.toLowerCase()) || have.includes(k.toLowerCase())) return;
      const row = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k.replace('Color Temperature (CCT)', 'Colour temperature');
      const dd = document.createElement('dd'); dd.textContent = v;
      row.append(dt, dd);
      specs.insertBefore(row, last);
    });
    wrap.remove();
  }
})();
