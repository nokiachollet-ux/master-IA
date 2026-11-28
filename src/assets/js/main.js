/* =========================================================
   MasterIA — interactions et animations
   Principe : tout le contenu est lisible sans JavaScript.
   Ce script ajoute le mouvement et les interactions, respecte
   la préférence « réduire les animations », et s'efface
   proprement si une bibliothèque ne se charge pas.
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const motionOK = root.classList.contains('has-motion');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  const rafThrottle = (fn) => {
    let queued = false;
    return (...args) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fn(...args); });
    };
  };

  /* Annonces pour les lecteurs d'écran */
  const announcer = document.createElement('p');
  announcer.className = 'sr-only';
  announcer.setAttribute('aria-live', 'polite');
  document.body.appendChild(announcer);
  const announce = (msg) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = msg; }, 60); };

  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  initHeader();
  initMenu();
  initCopy();
  initSpotlight();
  initParticles();
  initChatDemos();
  initFlowDemos();
  initProgramme();
  initForm();

  if (motionOK && hasGsap) {
    initMotion();
  } else {
    root.classList.remove('has-motion');
  }

  /* ---------------------------------------------------------
     En-tête : fond renforcé au défilement, masqué en descendant
     --------------------------------------------------------- */
  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    let lastY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 24);
      if (y > lastY + 6 && y > 520 && !header.contains(document.activeElement) && !root.classList.contains('menu-open')) {
        header.classList.add('is-hidden');
        lastY = y;
      } else if (y < lastY - 6 || y <= 520) {
        header.classList.remove('is-hidden');
        lastY = y;
      }
    };
    window.addEventListener('scroll', rafThrottle(update), { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
    update();
  }

  /* ---------------------------------------------------------
     Menu mobile : <dialog> natif (focus piégé, Échap, fond inerte)
     --------------------------------------------------------- */
  function initMenu() {
    const toggle = $('.menu-toggle');
    const menu = $('#menu');
    if (!toggle || !menu) return;
    if (typeof menu.showModal !== 'function') {
      toggle.hidden = true;
      const fallback = $('.menu-fallback');
      if (fallback) fallback.style.display = 'inline-flex';
      return;
    }
    const close = () => { if (menu.open) menu.close(); };
    toggle.addEventListener('click', () => {
      menu.showModal();
      root.classList.add('menu-open');
      toggle.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', () => {
      root.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
    $$('[data-menu-close]', menu).forEach((b) => b.addEventListener('click', close));
    $$('a', menu).forEach((a) => a.addEventListener('click', close));
    menu.addEventListener('click', (e) => { if (e.target === menu) close(); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) close(); });
  }

  /* ---------------------------------------------------------
     Boutons « Copier » (délégation : fonctionne aussi pour ceux
     ajoutés dynamiquement dans les messages du formulaire)
     --------------------------------------------------------- */
  function initCopy() {
    if (!navigator.clipboard) {
      $$('[data-copy]').forEach((b) => { b.hidden = true; });
      return;
    }
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy]');
      if (!btn) return;
      const label = $('[data-copy-label]', btn) || btn;
      const initial = label.textContent;
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.classList.add('is-copied');
        label.textContent = 'Copié';
        announce('Adresse copiée dans le presse-papiers');
        setTimeout(() => { btn.classList.remove('is-copied'); label.textContent = initial; }, 2200);
      } catch (_) {
        announce('La copie a échoué. Sélectionnez l\'adresse pour la copier.');
      }
    });
  }

  /* ---------------------------------------------------------
     Halo qui suit le pointeur sur les cartes
     --------------------------------------------------------- */
  function initSpotlight() {
    if (!finePointer) return;
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.card--spot');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Champs de particules (canvas 2D)
     - formes : sphère, anneau, hélice, vague, dispersion
     - rendu groupé par profondeur (une couleur = un remplissage)
     - en pause hors écran, une seule image si mouvement réduit
     - les particules s'écartent du pointeur
     --------------------------------------------------------- */
  function initParticles() {
    $$('canvas[data-particles]').forEach((cv) => {
      const ctx = cv.getContext && cv.getContext('2d');
      if (ctx) createField(cv, ctx);
    });
  }

  function createField(cv, ctx) {
    const shape = cv.dataset.particles || 'sphere';
    const ambient = cv.dataset.particlesMode === 'ambient';
    const host = cv.closest('section, .notfound') || cv.parentElement;
    const isHero = !!cv.closest('.hero');
    const BUCKETS = 14;

    const small = window.innerWidth < 700;
    const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
    let count = ambient ? 950 : 1700;
    if (shape === 'scatter') count = 900;
    if (small) count *= 0.55;
    if (lowPower) count *= 0.7;
    const N = Math.round(count);

    const bx = new Float32Array(N), by = new Float32Array(N), bz = new Float32Array(N);
    const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N);
    const seed = new Float32Array(N), phase = new Float32Array(N);
    const px = new Float32Array(N), py = new Float32Array(N), ps = new Float32Array(N);
    const pb = new Uint8Array(N), order = new Uint16Array(N);
    const counts = new Uint16Array(BUCKETS + 1), starts = new Uint16Array(BUCKETS + 1);

    const rnd = (a, b) => a + Math.random() * (b - a);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      let x = 0, y = 0, z = 0;
      if (shape === 'ring') {
        const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2;
        const rr = 0.8 + 0.24 * Math.cos(v);
        x = rr * Math.cos(u); y = 0.24 * Math.sin(v); z = rr * Math.sin(u);
      } else if (shape === 'helix') {
        const t = i / N, strand = i % 3, a = t * Math.PI * 6;
        if (strand < 2) {
          const ph = strand * Math.PI;
          x = 0.5 * Math.cos(a + ph) + rnd(-0.03, 0.03); y = t * 2.3 - 1.15; z = 0.5 * Math.sin(a + ph) + rnd(-0.03, 0.03);
        } else {
          const rung = Math.floor(t * 30) / 30, ra = rung * Math.PI * 6, k = rnd(-1, 1);
          x = 0.5 * Math.cos(ra) * k; y = rung * 2.3 - 1.15; z = 0.5 * Math.sin(ra) * k;
        }
      } else if (shape === 'wave') {
        const cols = Math.round(Math.sqrt(N * 1.9)), rows = Math.ceil(N / cols);
        const c = i % cols, r = Math.floor(i / cols);
        x = (c / (cols - 1)) * 2.8 - 1.4; z = (r / Math.max(1, rows - 1)) * 1.8 - 0.9; y = 0;
      } else if (shape === 'scatter') {
        const th = Math.random() * Math.PI * 2, ph = Math.acos(rnd(-1, 1)), rad = Math.cbrt(Math.random()) * 1.5;
        x = rad * Math.sin(ph) * Math.cos(th); y = rad * Math.cos(ph) * 0.75; z = rad * Math.sin(ph) * Math.sin(th);
      } else {
        y = 1 - (i / (N - 1)) * 2;
        const r = Math.sqrt(1 - y * y), th = golden * i;
        x = Math.cos(th) * r; z = Math.sin(th) * r;
      }
      bx[i] = x; by[i] = y; bz[i] = z;
      sx[i] = rnd(-3.2, 3.2); sy[i] = rnd(-2.2, 2.2); sz[i] = rnd(-2.5, 2.5);
      seed[i] = Math.random(); phase[i] = Math.random() * Math.PI * 2;
    }

    // Couleurs par profondeur : bleu profond au fond, presque blanc devant
    const styles = new Array(BUCKETS + 1);
    let stylesAlpha = -1;
    const buildStyles = (globalAlpha) => {
      for (let b = 0; b < BUCKETS; b++) {
        const d = b / (BUCKETS - 1);
        const r = Math.round(42 + 196 * d), g = Math.round(99 + 146 * d), bl = Math.round(245 + 10 * d);
        const a = (0.08 + d * 0.86) * globalAlpha;
        styles[b] = `rgba(${r},${g},${bl},${a.toFixed(3)})`;
      }
      styles[BUCKETS] = `rgba(140,236,255,${(0.95 * globalAlpha).toFixed(3)})`; // proche du pointeur
      stylesAlpha = globalAlpha;
    };

    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      const rect = cv.getBoundingClientRect();
      W = rect.width; H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, W * H > 1400000 ? 1.5 : 2);
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(performance.now());
    };

    // Pointeur (lissé), seulement sur pointeur fin
    let tx = -9999, ty = -9999, mx = -9999, my = -9999, tiltX = 0, tiltY = 0, tTiltX = 0, tTiltY = 0;
    if (finePointer && motionOK) {
      window.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect();
        tx = e.clientX - r.left; ty = e.clientY - r.top;
        tTiltX = e.clientX / window.innerWidth - 0.5;
        tTiltY = e.clientY / window.innerHeight - 0.5;
      }, { passive: true });
      document.addEventListener('pointerleave', () => { tx = -9999; ty = -9999; });
    }

    const introDuration = ambient ? 2400 : 2300;
    let introStart = ambient ? -1 : performance.now();
    let time = 0, rotY = rnd(0, Math.PI * 2), last = performance.now();
    const baseRotX = shape === 'wave' ? 0.62 : shape === 'helix' ? 0.16 : shape === 'ring' ? 0.42 : 0.3;
    const easeInOutExpo = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;

    function layout() {
      const narrow = W < 700;
      if (ambient) return { cx: W / 2, cy: H * 0.42, R: Math.min(W * (narrow ? 0.46 : 0.36), H * 0.4, 460) };
      if (shape === 'scatter') return { cx: W / 2, cy: H * 0.5, R: Math.min(W * 0.5, H * 0.55) };
      const yRatio = parseFloat(cv.dataset.particlesY || (narrow ? '0.3' : '0.34'));
      const R = narrow ? Math.min(W * 0.42, H * 0.2) : Math.min(W * 0.3, H * (H < 760 ? 0.22 : 0.27), 330);
      return { cx: W / 2, cy: H * yRatio, R: shape === 'wave' ? R * 1.15 : R };
    }

    function draw(now) {
      const dt = Math.min(48, now - last); last = now;
      if (motionOK) time += dt / 1000;

      // Assemblage initial
      let spread = 0;
      if (motionOK && introStart >= 0) {
        spread = 1 - easeInOutExpo(clamp((now - introStart) / introDuration, 0, 1));
      } else if (motionOK && ambient && introStart < 0) {
        spread = 1;
      }

      // Défilement : la forme grossit et s'efface en quittant le hero
      let scale = 1, alpha = ambient ? 0.75 : 1;
      if (isHero && motionOK) {
        const r = host.getBoundingClientRect();
        const p = clamp(-r.top / (r.height * 0.9), 0, 1);
        scale = 1 + p * 0.9; alpha = 1 - p * 0.92;
      }
      if (alpha <= 0.02) { ctx.clearRect(0, 0, W, H); return; }
      if (Math.abs(alpha - stylesAlpha) > 0.01) buildStyles(alpha);

      mx += (tx - mx) * 0.14; my += (ty - my) * 0.14;
      tiltX += (tTiltX - tiltX) * 0.05; tiltY += (tTiltY - tiltY) * 0.05;
      if (motionOK) rotY += (dt / 1000) * (shape === 'wave' ? 0.05 : 0.14) * (1 + spread * 9);

      const { cx, cy, R } = layout();
      const rad = R * scale * (1 + 0.012 * Math.sin(time * 0.8));
      const ry = rotY + tiltX * 0.55, rx = baseRotX + tiltY * 0.35;
      const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
      const fov = 2.6, pr = small ? 90 : 130, pr2 = pr * pr, push = small ? 26 : 34;
      const pointerOn = mx > -999;

      counts.fill(0);
      for (let i = 0; i < N; i++) {
        let x = bx[i], y = by[i], z = bz[i];
        if (shape === 'wave') y = 0.17 * Math.sin(x * 2.8 + time * 1.15) * Math.cos(z * 2.3 + time * 0.8);
        else if (shape === 'scatter') {
          x += Math.sin(time * 0.35 + phase[i]) * 0.06;
          y += Math.cos(time * 0.3 + phase[i] * 1.3) * 0.05;
        }
        if (spread > 0) { x += (sx[i] - x) * spread; y += (sy[i] - y) * spread; z += (sz[i] - z) * spread; }

        const x1 = x * cY - z * sY, z1 = x * sY + z * cY;
        const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const persp = fov / (fov + z2);
        let X = cx + x1 * rad * persp, Y = cy + y1 * rad * persp;
        let depth = clamp((1 - z2) / 2, 0, 1);
        let bucket = Math.min(BUCKETS - 1, (depth * BUCKETS) | 0);

        if (pointerOn) {
          const dx = X - mx, dy = Y - my, d2 = dx * dx + dy * dy;
          if (d2 < pr2) {
            const d = Math.sqrt(d2) || 1, f = 1 - d / pr;
            X += (dx / d) * f * f * push; Y += (dy / d) * f * f * push;
            if (f > 0.55 && depth > 0.35) bucket = BUCKETS;
          }
        }
        px[i] = X; py[i] = Y;
        ps[i] = (0.55 + depth * 1.35 + seed[i] * 0.55) * persp;
        pb[i] = bucket;
        counts[bucket]++;
      }

      // Tri par seau (comptage) puis un remplissage par couleur
      let acc = 0;
      for (let b = 0; b <= BUCKETS; b++) { starts[b] = acc; acc += counts[b]; }
      for (let i = 0; i < N; i++) order[starts[pb[i]]++] = i;

      ctx.clearRect(0, 0, W, H);
      let k = 0;
      for (let b = 0; b <= BUCKETS; b++) {
        const n = counts[b];
        if (!n) continue;
        ctx.fillStyle = styles[b];
        ctx.beginPath();
        for (let j = 0; j < n; j++, k++) {
          const i = order[k], s = ps[i];
          ctx.rect(px[i] - s / 2, py[i] - s / 2, s, s);
        }
        ctx.fill();
      }
    }

    let running = false, visible = false, rafId = 0;
    const loop = (now) => {
      if (!running) return;
      draw(now);
      rafId = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || !motionOK) return;
      running = true; last = performance.now();
      rafId = requestAnimationFrame(loop);
    };
    const stop = () => { running = false; cancelAnimationFrame(rafId); };

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(rafThrottle(resize)).observe(cv);
    else window.addEventListener('resize', rafThrottle(resize));

    if (!motionOK) { draw(performance.now()); return; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) {
          if (ambient && introStart < 0) introStart = performance.now();
          start();
        } else stop();
      }, { rootMargin: '80px 0px' }).observe(cv);
    } else {
      if (ambient) introStart = performance.now();
      start();
    }
  }

  /* ---------------------------------------------------------
     Démo de conversation : questions et réponses tapées en boucle
     --------------------------------------------------------- */
  function initChatDemos() {
    if (!motionOK) return;
    $$('[data-chat]').forEach((el) => {
      let data;
      try { data = JSON.parse(el.dataset.chat); } catch (_) { return; }
      if (!Array.isArray(data) || !data.length) return;
      const user = $('.msg--user', el), ai = $('.msg--ai', el), text = $('.msg__text', ai);
      if (!user || !ai || !text) return;

      let idx = 0, visible = false, started = false, pending = null;
      const later = (fn, ms) => setTimeout(() => { if (visible) fn(); else pending = fn; }, ms);
      const fade = (node, show) => node.animate(
        show ? [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]
             : [{ opacity: 1 }, { opacity: 0 }],
        { duration: show ? 420 : 300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }
      );
      const dots = document.createElement('span');
      dots.className = 'msg__dots';
      dots.innerHTML = '<i></i><i></i><i></i>';

      const type = (full, n) => {
        const next = Math.min(full.length, n + 2);
        text.textContent = full.slice(0, next);
        if (next < full.length) { later(() => type(full, next), 26); return; }
        ai.classList.remove('is-typing');
        later(() => {
          fade(user, false); fade(ai, false);
          later(() => { idx = (idx + 1) % data.length; run(); }, 380);
        }, 3400);
      };
      const run = () => {
        const ex = data[idx];
        user.textContent = ex.q;
        text.textContent = '';
        ai.classList.remove('is-typing');
        ai.style.opacity = '0';
        fade(user, true);
        later(() => {
          ai.style.opacity = '';
          ai.prepend(dots);
          fade(ai, true);
          later(() => { dots.remove(); ai.classList.add('is-typing'); type(ex.a, 0); }, 950);
        }, 650);
      };

      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (!visible) return;
        if (!started) { started = true; run(); }
        else if (pending) { const fn = pending; pending = null; fn(); }
      }, { threshold: 0.35 }).observe(el);
    });
  }

  /* Schéma d'automatisation : les impulsions ne tournent qu'à l'écran */
  function initFlowDemos() {
    if (!motionOK || !('IntersectionObserver' in window)) return;
    $$('.demo-flow').forEach((svg) => {
      new IntersectionObserver((entries) => {
        svg.classList.toggle('is-live', entries[0].isIntersecting);
      }, { threshold: 0.2 }).observe(svg);
    });
  }

  /* ---------------------------------------------------------
     Programme : carrousel natif (boutons + progression).
     Le mode épinglé desktop est géré dans initMotion().
     --------------------------------------------------------- */
  function initProgramme() {
    $$('[data-programme]').forEach((section) => {
      const viewport = $('.programme__viewport', section);
      const track = $('.programme__track', section);
      const bar = $('.progress span', section);
      const prev = $('[data-prev]', section), next = $('[data-next]', section);
      if (!viewport || !track) return;
      const cards = $$('.course', track);
      const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : viewport.clientWidth * 0.85);
      const update = () => {
        if (section.classList.contains('is-pinned')) return;
        const max = viewport.scrollWidth - viewport.clientWidth;
        const seen = viewport.scrollWidth ? (viewport.scrollLeft + viewport.clientWidth) / viewport.scrollWidth : 1;
        if (bar) bar.style.setProperty('--p', clamp(seen, 0, 1).toFixed(3));
        if (prev) prev.disabled = viewport.scrollLeft <= 4;
        if (next) next.disabled = viewport.scrollLeft >= max - 4;
      };
      const go = (dir) => viewport.scrollBy({ left: dir * step(), behavior: motionOK ? 'smooth' : 'auto' });
      if (prev) prev.addEventListener('click', () => go(-1));
      if (next) next.addEventListener('click', () => go(1));
      viewport.addEventListener('scroll', rafThrottle(update), { passive: true });
      window.addEventListener('resize', rafThrottle(update));
      update();
    });
  }

  /* ---------------------------------------------------------
     Formulaire de contact
     - envoi réel vers un service de formulaires si data-endpoint
       est renseigné ; sinon ouverture de la messagerie, avec un
       message honnête et l'adresse à copier
     - erreurs listées en tête et reliées aux champs
     --------------------------------------------------------- */
  function initForm() {
    const form = $('#contact-form');
    if (!form) return;
    const endpoint = (form.dataset.endpoint || '').trim();
    const email = form.dataset.email || '';
    const errorsBox = $('.form-errors', form);
    const errorsList = errorsBox && $('ul', errorsBox);
    const status = $('.form__status', form);
    const submit = $('button[type="submit"]', form);
    const success = $('.form-success');
    let attempted = false;

    // Préremplissage depuis l'URL : contact.html?besoin=equipe#formulaire
    const params = new URLSearchParams(window.location.search);
    ['besoin', 'profil'].forEach((name) => {
      const key = params.get(name);
      if (!key) return;
      const input = $$(`input[name="${name}"]`, form).find((i) => i.dataset.key === key);
      if (input) input.checked = true;
    });

    const fallbackHTML = (intro) =>
      `${intro} <a href="mailto:${email}">${email}</a>` +
      ` <button type="button" class="copy-btn" data-copy="${email}"><span data-copy-label>Copier l'adresse</span></button>`;

    const validate = () => {
      const problems = [];
      $$('[data-field]', form).forEach((box) => {
        const inputs = $$('input, textarea, select', box);
        let ok;
        if (box.tagName === 'FIELDSET') {
          ok = inputs.some((i) => i.checked);
        } else {
          ok = inputs.every((i) => i.checkValidity());
        }
        box.classList.toggle('is-invalid', !ok);
        const err = $('.field__error', box);
        if (err) err.hidden = ok;
        inputs.forEach((i) => (ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true')));
        if (!ok) problems.push({ id: inputs[0].id, label: box.dataset.field, msg: err ? err.textContent : '' });
      });
      return problems;
    };

    const showErrors = (problems, focus) => {
      if (!errorsBox || !errorsList) return;
      if (!problems.length) { errorsBox.hidden = true; return; }
      errorsList.innerHTML = '';
      problems.forEach((p) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + p.id;
        a.textContent = `${p.label} : ${p.msg}`;
        a.addEventListener('click', (e) => { e.preventDefault(); const t = document.getElementById(p.id); if (t) t.focus(); });
        li.appendChild(a);
        errorsList.appendChild(li);
      });
      errorsBox.hidden = false;
      if (focus) errorsBox.focus();
    };

    const setBusy = (busy) => {
      if (!submit) return;
      submit.setAttribute('aria-busy', String(busy));
      submit.disabled = busy;
    };

    // Après une première tentative, les champs se mettent à jour en direct ;
    // le récapitulatif (role="alert") n'est réécrit qu'à l'envoi, pour ne pas
    // être relu à chaque frappe.
    const recheck = () => {
      if (!attempted) return;
      if (!validate().length && errorsBox) errorsBox.hidden = true;
    };
    form.addEventListener('input', recheck);
    form.addEventListener('change', recheck);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      attempted = true;
      status.className = 'form__status';
      status.textContent = '';
      const problems = validate();
      if (problems.length) { showErrors(problems, true); return; }
      showErrors([], false);

      // Champ piège rempli : envoi ignoré (robot)
      const trap = form.elements.namedItem('_gotcha');
      if (trap && trap.value) return;

      const data = new FormData(form);

      if (endpoint) {
        setBusy(true);
        status.textContent = 'Envoi en cours…';
        try {
          const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(String(res.status));
          form.hidden = true;
          if (success) { success.hidden = false; success.focus(); }
        } catch (_) {
          status.className = 'form__status is-error';
          status.innerHTML = fallbackHTML('Le message n\'a pas pu partir. Écrivez-nous directement à');
        } finally {
          setBusy(false);
        }
        return;
      }

      // Sans service configuré : la messagerie du visiteur prend le relais
      const subject = `Demande MasterIA : ${data.get('besoin')}`;
      const body = [
        `Nom : ${data.get('nom')}`,
        `Email : ${data.get('email')}`,
        `Téléphone : ${data.get('telephone') || 'non précisé'}`,
        `Profil : ${data.get('profil')}`,
        `Besoin : ${data.get('besoin')}`,
        '',
        String(data.get('message') || ''),
      ].join('\n');
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.innerHTML = fallbackHTML('Votre messagerie devrait s\'ouvrir avec le message prérempli, il ne reste qu\'à l\'envoyer. Rien ne s\'est ouvert ? Écrivez-nous à');
    });
  }

  /* ---------------------------------------------------------
     Mouvement (GSAP + ScrollTrigger)
     --------------------------------------------------------- */
  function initMotion() {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    root.classList.add('motion-ready');

    const reveal = (targets) => gsap.to(targets, {
      opacity: 1, y: 0, duration: 1.05, ease: 'expo.out', stagger: 0.08, overwrite: true,
    });

    /* Révélations à l'entrée dans l'écran */
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%', once: true,
      onEnter: reveal, onEnterBack: reveal,
    });
    $$('[data-reveal-group]').forEach((group) => {
      const kids = Array.from(group.children);
      ScrollTrigger.create({
        trigger: group, start: 'top 90%', once: true,
        onEnter: () => reveal(kids), onEnterBack: () => reveal(kids),
      });
    });

    /* Icônes qui se dessinent */
    $$('.tile').forEach((tile) => {
      const parts = $$('.feature-icon path, .feature-icon circle, .feature-icon rect', tile);
      parts.forEach((p) => p.setAttribute('pathLength', '1'));
      gsap.set(parts, { strokeDasharray: 1, strokeDashoffset: 1 });
      ScrollTrigger.create({
        trigger: tile, start: 'top 88%', once: true,
        onEnter: () => gsap.to(parts, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.06, delay: 0.15 }),
        onEnterBack: () => gsap.set(parts, { strokeDashoffset: 0 }),
      });
    });

    /* Manifeste : les mots s'allument au fil de la lecture */
    $$('[data-words]').forEach((el) => {
      const words = splitWords(el);
      // Départ à 38 % : le texte reste lisible (contraste ≥ 3:1) avant de s'allumer
      gsap.fromTo(words, { opacity: 0.38 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'top 30%', scrub: 0.5 },
      });
    });

    /* Visuels des cartes : légère profondeur */
    $$('[data-depth]').forEach((el) => {
      gsap.fromTo(el, { y: 36 }, {
        y: -24, ease: 'none',
        scrollTrigger: { trigger: el.closest('.frame') || el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    /* Étapes : ligne de progression + étape active */
    $$('.steps').forEach((sec) => {
      const line = $('.steps__line span', sec), list = $('.steps__list', sec);
      if (line && list) {
        gsap.fromTo(line, { '--p': 0 }, {
          '--p': 1, ease: 'none',
          scrollTrigger: { trigger: list, start: 'top 62%', end: 'bottom 62%', scrub: true },
        });
      }
      $$('.step', sec).forEach((step) => {
        ScrollTrigger.create({ trigger: step, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: step, className: 'is-active' } });
      });
    });

    /* Section claire : la feuille s'ouvre */
    $$('[data-sheet]').forEach((sec) => {
      gsap.fromTo(sec, { clipPath: 'inset(0% 3% 0% 3% round 36px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 35%', scrub: true },
      });
    });

    /* Exemples : transformation avant → avec l'IA */
    ScrollTrigger.batch('.example', {
      start: 'top 72%', once: true,
      onEnter: (els) => els.forEach((el, i) => setTimeout(() => el.classList.add('is-on'), i * 160)),
      onEnterBack: (els) => els.forEach((el) => el.classList.add('is-on')),
    });

    /* Titre final qui se remplit */
    $$('.cta-final__title[data-fill]').forEach((t) => {
      gsap.to(t, {
        backgroundPosition: '0% 0', ease: 'none',
        scrollTrigger: { trigger: t, start: 'top 92%', end: 'top 48%', scrub: true },
      });
    });

    /* Signature du pied de page */
    $$('[data-wordmark]').forEach((w) => {
      gsap.fromTo(w, { yPercent: 35 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: w.closest('footer') || w, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
    });

    /* Programme : défilement horizontal épinglé (desktop, souris) */
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (hover: hover) and (pointer: fine)', () => {
      const cleanups = $$('[data-programme]').map(pinProgramme);
      return () => cleanups.forEach((fn) => fn && fn());
    });

    function pinProgramme(section) {
      const viewport = $('.programme__viewport', section);
      const track = $('.programme__track', section);
      const pin = $('.programme__pin', section);
      const bar = $('.progress span', section);
      const cards = $$('.course', track);
      if (!viewport || !track || !pin || !cards.length) return null;

      section.classList.add('is-pinned');
      viewport.scrollLeft = 0;
      const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: section, pin, start: 'top top', end: () => '+=' + dist(),
          scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => { if (bar) bar.style.setProperty('--p', (0.18 + self.progress * 0.82).toFixed(3)); },
        },
      });
      cards.forEach((card) => {
        const num = $('.course__num', card);
        if (!num) return;
        gsap.fromTo(num, { xPercent: 22 }, {
          xPercent: -8, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
        });
      });

      // Clavier : le focus amène la carte concernée à l'écran
      const onFocus = (e) => {
        const card = e.target.closest('.course');
        if (!card) return;
        viewport.scrollLeft = 0;
        const st = tween.scrollTrigger;
        const target = clamp(card.offsetLeft - cards[0].offsetLeft, 0, dist());
        const p = dist() ? target / dist() : 0;
        window.scrollTo({ top: st.start + p * (st.end - st.start), behavior: 'instant' });
      };
      track.addEventListener('focusin', onFocus);
      return () => {
        track.removeEventListener('focusin', onFocus);
        section.classList.remove('is-pinned');
        gsap.set(track, { clearProps: 'transform' });
      };
    }

    /* Boutons magnétiques */
    if (finePointer) {
      $$('.btn--magnetic').forEach((btn) => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.22);
          yTo((e.clientY - r.top - r.height / 2) * 0.32);
        });
        btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }

    /* Recalcul quand la police et les images sont prêtes */
    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);

    /* Filet de sécurité : ce qui est déjà au-dessus ou dans l'écran est révélé */
    requestAnimationFrame(() => {
      const vh = window.innerHeight;
      $$('[data-reveal], [data-reveal-group] > *').forEach((el) => {
        if (el.getBoundingClientRect().top < vh * 0.9 && getComputedStyle(el).opacity === '0') reveal(el);
      });
    });
  }

  /* Découpe un texte en mots sans casser son balisage ni son accessibilité */
  function splitWords(el) {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    while (el.firstChild) visual.appendChild(el.firstChild);
    const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words = [];
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        frag.appendChild(s);
        words.push(s);
      });
      node.replaceWith(frag);
    });
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = label;
    el.append(sr, visual);
    return words;
  }
})();
