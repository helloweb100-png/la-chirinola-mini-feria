/* ==========================================================================
   LA CHIRINOLA MINI FERIA · «La Gran Carpa»
   JS nativo + canvas 2D. Sin librerías. Todo el contenido es visible sin JS;
   aquí solo se mejora (cada módulo está aislado: si uno falla, los demás siguen).
   ========================================================================== */

/* Número de WhatsApp: UNA sola constante (lada + número, sin signos) */
const WHATSAPP_NUMERO = "525549097813";

(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const html = document.documentElement;
  const RM = html.classList.contains('rm');
  const FINO = window.matchMedia('(pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const seguro = (fn, nombre) => { try { fn(); } catch (e) { if (window.console) console.warn('[chirinola] ' + (nombre || ''), e); } };
  const COLORES = ['#F26B1D', '#6F2DA8', '#E6197A', '#FFC21A', '#12A8D8', '#78BE20'];
  const MXN = n => '$' + Math.round(n).toLocaleString('es-MX');
  const wa = msg => 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(msg);
  const MSG_BASE = 'Hola, quiero información de la mini feria para mi fiesta.';

  /* ------------------------------------------------------------------
     0 · Estado de scroll compartido + planificador rAF
     ------------------------------------------------------------------ */
  const tareas = [];
  let programado = false;
  function programar() {
    if (programado) return;
    programado = true;
    requestAnimationFrame(() => { programado = false; tareas.forEach(t => seguro(t, 'tarea')); });
  }
  window.addEventListener('scroll', programar, { passive: true });
  window.addEventListener('resize', () => { seguro(prepararPasillo, 'pasillo'); seguro(prepararMarquee, 'marquee'); programar(); }, { passive: true });

  /* ------------------------------------------------------------------
     1 · Cargador «Abriendo la feria»
     ------------------------------------------------------------------ */
  seguro(function cargador() {
    const el = $('#cargador');
    if (!el) return;
    const anillo = $('#anilloFocos');
    if (anillo) {
      const n = 14;
      for (let k = 0; k < n; k++) {
        const i = document.createElement('i');
        i.style.setProperty('--a', (k * 360 / n).toFixed(2));
        i.style.setProperty('--k', k);
        i.style.setProperty('--c', COLORES[k % COLORES.length]);
        anillo.appendChild(i);
      }
    }
    if (RM) { el.remove(); return; }
    const num = $('#cargaNum');
    const t0 = performance.now();
    let cerrado = false;
    function pinta() {
      if (cerrado) return;
      const p = clamp((performance.now() - t0) / 1600);
      if (num) num.textContent = String(Math.max(1, Math.round(p * 100))).padStart(3, '0');
      requestAnimationFrame(pinta);
    }
    requestAnimationFrame(pinta);
    function cerrar() {
      if (cerrado) return;
      cerrado = true;
      if (num) num.textContent = '100';
      el.classList.add('fuera');
      setTimeout(() => { el.remove(); programar(); }, 650);
    }
    const minimo = 1200;
    if (document.readyState === 'complete') setTimeout(cerrar, Math.max(0, minimo - (performance.now() - t0)));
    else window.addEventListener('load', () => setTimeout(cerrar, Math.max(0, minimo - (performance.now() - t0))));
    setTimeout(cerrar, 1800);
  }, 'cargador');

  /* ------------------------------------------------------------------
     2 · Revelado (IntersectionObserver + respaldo por geometría)
     ------------------------------------------------------------------ */
  let pendientes = [];
  seguro(function revelado() {
    pendientes = $$('.rv, #pieWm');
    const revelar = el => {
      el.classList.add('in');
      pendientes = pendientes.filter(x => x !== el);
      if (io) io.unobserve(el);
    };
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) revelar(e.target); }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
      pendientes.forEach(el => io.observe(el));
    }
    function porGeometria() {
      const vh = window.innerHeight;
      pendientes.slice().forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.95 && r.bottom > 0) revelar(el);
      });
    }
    tareas.push(porGeometria);
    setTimeout(porGeometria, 2000);
    window.addEventListener('load', () => setTimeout(porGeometria, 300));
    setTimeout(porGeometria, 600);
    if (RM) pendientes.slice().forEach(revelar);
  }, 'revelado');

  /* ------------------------------------------------------------------
     3 · Guirnaldas de focos (catenaria)
     ------------------------------------------------------------------ */
  seguro(function guirnaldas() {
    $$('[data-guirnalda]').forEach(c => {
      const n = parseInt(c.dataset.guirnalda, 10) || 14;
      c.innerHTML = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q50 62 100 2"/></svg>';
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const y = 2 + 120 * t * (1 - t);
        const f = document.createElement('i');
        f.className = 'foco';
        f.style.left = (t * 100).toFixed(2) + '%';
        f.style.top = (y / 40 * 100).toFixed(2) + '%';
        f.style.setProperty('--c', COLORES[i % COLORES.length]);
        f.style.setProperty('--k', i);
        c.appendChild(f);
      }
    });
  }, 'guirnaldas');

  /* ------------------------------------------------------------------
     4 · Letras del hero en onda
     ------------------------------------------------------------------ */
  seguro(function letras() {
    $$('[data-letras]').forEach(el => {
      const texto = el.textContent.trim();
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = texto;
      const vis = document.createElement('span');
      vis.setAttribute('aria-hidden', 'true');
      let idx = 0;
      texto.split(' ').forEach((pal, wi, arr) => {
        const w = document.createElement('span');
        w.className = 'pal';
        Array.from(pal).forEach(ch => {
          const l = document.createElement('span');
          l.className = 'l';
          l.style.setProperty('--i', idx++);
          l.textContent = ch;
          w.appendChild(l);
        });
        vis.appendChild(w);
        if (wi < arr.length - 1) { vis.appendChild(document.createTextNode(' ')); idx++; }
      });
      el.textContent = '';
      el.appendChild(sr);
      el.appendChild(vis);
    });
  }, 'letras');

  /* ------------------------------------------------------------------
     5 · Motor de confeti (canvas 2D)
     ------------------------------------------------------------------ */
  const PAL_CONF = ['#F26B1D', '#6F2DA8', '#E6197A', '#FFC21A', '#12A8D8', '#78BE20', '#FF8FB8', '#FFFFFF'];
  const puntero = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', e => { puntero.x = e.clientX; puntero.y = e.clientY; }, { passive: true });

  function crearConfeti(canvas, opt) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { burst() {}, ambient() {} };
    let W = 0, H = 0, dpr = 1, parts = [], visible = !!opt.global, raf = 0, last = 0;
    function tam() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.max(1, (W * dpr) | 0);
      canvas.height = Math.max(1, (H * dpr) | 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function pieza(x, y, b, vx, vy) {
      return { x, y, vx: vx || 0, vy: vy || 0.35 + Math.random() * 0.8, s: 5 + Math.random() * 7, t: (Math.random() * 3) | 0, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.14, ph: Math.random() * 6.28, col: PAL_CONF[(Math.random() * PAL_CONF.length) | 0], b: !!b, life: 90 + Math.random() * 60 };
    }
    function ambient(n) {
      parts = parts.filter(p => p.b);
      for (let i = 0; i < n; i++) parts.push(pieza(Math.random() * W, Math.random() * H, false));
    }
    function burst(x, y, n, ancho) {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * (ancho || Math.PI * 1.1);
        const v = 4 + Math.random() * 8;
        parts.push(pieza(x, y, true, Math.cos(a) * v, Math.sin(a) * v));
      }
      arrancar();
    }
    function paso(dt) {
      const r = opt.huir ? canvas.getBoundingClientRect() : null;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.r += p.vr * dt;
        if (p.b) {
          p.vy += 0.2 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0 || p.y > H + 30) parts.splice(i, 1);
        } else {
          p.ph += 0.03 * dt;
          if (r) {
            const dx = p.x - (puntero.x - r.left), dy = p.y - (puntero.y - r.top), d2 = dx * dx + dy * dy;
            if (d2 < 9000) { const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * 0.9; p.vy += (dy / d) * 0.25; }
          }
          p.vx *= 0.95;
          p.x += (Math.sin(p.ph) * 0.7 + p.vx) * dt;
          p.vy += (0.7 - p.vy) * 0.01 * dt;
          p.y += p.vy * dt;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; p.vy = 0.4 + Math.random() * 0.8; }
          if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
        }
      }
    }
    function dibujar() {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = p.b ? clamp(p.life / 30) : 0.9;
        ctx.fillStyle = p.col;
        if (p.t === 0) ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
        else if (p.t === 1) { ctx.beginPath(); ctx.arc(0, 0, p.s * 0.38, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-p.s * 1.1, -1.4, p.s * 2.2, 2.8);
        ctx.restore();
      }
    }
    function activo() { return (visible && !document.hidden && !RM && !opt.global) || parts.some(p => p.b); }
    function bucle(t) {
      raf = 0;
      if (!activo()) { if (opt.global) ctx.clearRect(0, 0, W, H); return; }
      const dt = Math.min(3, (t - last) / 16.67 || 1);
      last = t;
      paso(dt); dibujar();
      raf = requestAnimationFrame(bucle);
    }
    function arrancar() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(bucle); } }
    tam();
    window.addEventListener('resize', () => { tam(); if (RM) dibujar(); }, { passive: true });
    if (opt.n && !opt.global) {
      ambient(opt.n);
      if (RM) dibujar();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) arrancar(); }, { threshold: 0 }).observe(canvas.parentElement || canvas);
      } else { visible = true; arrancar(); }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) arrancar(); });
    }
    return { burst, ambient, tam };
  }

  let confHero = null, confContacto = null, confGlobal = null;
  seguro(function () {
    const hc = $('#heroConfeti');
    if (hc) {
      confHero = crearConfeti(hc, { n: window.innerWidth < 700 ? 55 : 90, huir: FINO });
      if (!RM) setInterval(() => {
        const r = hc.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight || document.hidden) return;
        const e = $('#escenario');
        const er = e ? e.getBoundingClientRect() : r;
        confHero.burst(er.left + er.width / 2 - r.left, er.top - r.top + er.height * 0.15, 40);
      }, 7000);
    }
    const cc = $('#contConfeti');
    if (cc) confContacto = crearConfeti(cc, { n: window.innerWidth < 700 ? 30 : 55, huir: false });
    const gc = $('#confGlobal');
    if (gc) confGlobal = crearConfeti(gc, { global: true });
  }, 'confeti');
  function explosion(x, y, n) { if (confGlobal && !RM) confGlobal.burst(x, y, n || 26); }

  /* ------------------------------------------------------------------
     6 · Escenario 3D del hero (parallax con puntero / oscilación en táctil)
     ------------------------------------------------------------------ */
  seguro(function escenario() {
    const hero = $('#inicio'), inner = $('#escInner');
    if (!hero || !inner) return;
    const capas = $$('.capa', inner);
    if (!FINO || RM) { if (!RM) inner.classList.add('auto'); return; }
    let tx = 0, ty = 0, cx = 0, cy = 0, visible = true, raf = 0;
    hero.addEventListener('pointermove', e => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      arrancar();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; arrancar(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) arrancar(); }).observe(hero);
    function bucle() {
      raf = 0;
      cx = lerp(cx, tx, 0.08); cy = lerp(cy, ty, 0.08);
      inner.style.transform = 'rotateX(' + (-cy * 7).toFixed(2) + 'deg) rotateY(' + (cx * 7).toFixed(2) + 'deg)';
      capas.forEach(c => {
        const f = parseFloat(c.dataset.prof) || 0;
        c.style.setProperty('--px', (cx * 22 * f).toFixed(1));
        c.style.setProperty('--py', (cy * 12 * f).toFixed(1));
      });
      if (visible && (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002)) raf = requestAnimationFrame(bucle);
    }
    function arrancar() { if (!raf && visible) raf = requestAnimationFrame(bucle); }
  }, 'escenario');

  /* ------------------------------------------------------------------
     7 · Marquees (clonado + sesgo por velocidad de scroll)
     ------------------------------------------------------------------ */
  function prepararMarquee() {
    $$('[data-marquee]').forEach(p => {
      if (!p.dataset.base) {
        p.dataset.base = '1';
        const g = document.createElement('div');
        g.style.display = 'contents';
        while (p.firstChild) g.appendChild(p.firstChild);
        p.appendChild(g);
      }
      const base = p.firstElementChild;
      while (p.children.length > 1) p.removeChild(p.lastChild);
      const gw = p.scrollWidth || 1;
      const vw = (p.parentElement ? p.parentElement.clientWidth : window.innerWidth) || window.innerWidth;
      const copias = Math.max(2, Math.ceil(vw / gw) + 1);
      for (let i = 1; i < copias; i++) {
        const c = base.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        p.appendChild(c);
      }
      p.style.setProperty('--mv', (-100 / copias).toFixed(4) + '%');
      p.classList.add('dup');
    });
  }
  seguro(prepararMarquee, 'marquee');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => seguro(prepararMarquee, 'marquee'));
  window.addEventListener('load', () => seguro(prepararMarquee, 'marquee'));

  let skew = 0, skewObj = 0, ultimoY = window.scrollY, skewRaf = 0;
  function bucleSkew() {
    skewRaf = 0;
    skew = lerp(skew, skewObj, 0.12);
    skewObj *= 0.9;
    const c = $('.cinta');
    if (c) c.style.setProperty('--sk', skew.toFixed(2) + 'deg');
    if (Math.abs(skew) > 0.04 || Math.abs(skewObj) > 0.04) skewRaf = requestAnimationFrame(bucleSkew);
  }
  if (!RM) tareas.push(function () {
    const y = window.scrollY, v = y - ultimoY;
    ultimoY = y;
    skewObj = clamp(v * 0.35, -6, 6);
    if (!skewRaf) skewRaf = requestAnimationFrame(bucleSkew);
  });

  /* ------------------------------------------------------------------
     8 · Manifiesto palabra por palabra
     ------------------------------------------------------------------ */
  let palabras = [], palActivas = -1;
  seguro(function manifiesto() {
    const f = $('#frase');
    if (!f) return;
    (function dividir(nodo) {
      Array.from(nodo.childNodes).forEach(h => {
        if (h.nodeType === 3) {
          const frag = document.createDocumentFragment();
          h.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s); }
          });
          nodo.replaceChild(frag, h);
        } else if (h.nodeType === 1) dividir(h);
      });
    })(f);
    palabras = $$('.w', f);
    if (RM) palabras.forEach(w => w.classList.add('on'));
  }, 'manifiesto');

  /* ------------------------------------------------------------------
     9 · Pasillo horizontal (≥1024 px)
     ------------------------------------------------------------------ */
  const pasillo = $('#pasillo'), pasVista = $('#pasVista'), pasPista = $('#pasPista'), pasTira = $('#pasTira');
  const tiraBox = pasTira ? pasTira.parentElement : null;
  function prepararPasillo() {
    if (!pasillo || !pasPista) return;
    const horizontal = window.innerWidth >= 1024 && !RM;
    if (horizontal) {
      pasillo.classList.add('horizontal');
      pasillo.style.height = '';
      const ancho = pasPista.scrollWidth;
      pasillo.style.height = Math.round(ancho - window.innerWidth + window.innerHeight) + 'px';
      if (tiraBox && tiraBox.parentElement !== pasVista) pasVista.appendChild(tiraBox);
    } else {
      pasillo.classList.remove('horizontal');
      pasillo.style.height = '';
      pasPista.style.transform = '';
      if (tiraBox && tiraBox.parentElement !== pasillo) pasillo.appendChild(tiraBox);
      $$('.carta-in', pasPista).forEach(c => { c.style.removeProperty('--ry'); c.style.removeProperty('--sc'); });
    }
  }
  seguro(prepararPasillo, 'pasillo');
  window.addEventListener('load', () => { seguro(prepararPasillo, 'pasillo'); programar(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { seguro(prepararPasillo, 'pasillo'); programar(); });
  if (pasVista) pasVista.addEventListener('scroll', () => {
    if (pasillo.classList.contains('horizontal')) return;
    const max = pasVista.scrollWidth - pasVista.clientWidth;
    if (pasTira) pasTira.parentElement.style.setProperty('--pt', (max > 0 ? clamp(pasVista.scrollLeft / max, 0.05, 1) : 1).toFixed(3));
    if (pasTira) pasTira.style.setProperty('--pt', (max > 0 ? clamp(pasVista.scrollLeft / max, 0.05, 1) : 1).toFixed(3));
  }, { passive: true });

  /* ------------------------------------------------------------------
     10 · Tarea principal de scroll
     ------------------------------------------------------------------ */
  const el = {
    hero: $('#inicio'), header: $('#header'), man: $('#quienes'), din: $('#dinamica'),
    jardin: $('#jardin'), jardinEsc: $('#jardinEsc'), tl: $('#timeline'), arma: $('.arma-boleto'), boleto: $('#boleto'),
    cont: $('#contBol')
  };
  let pasoActual = 0, hitosOn = -1;

  function contar(nodo, desde, hasta, ms) {
    if (!nodo) return;
    if (RM) { nodo.textContent = hasta; return; }
    const t0 = performance.now();
    (function f(t) {
      const p = clamp((t - t0) / ms);
      nodo.textContent = Math.round(lerp(desde, hasta, easeOut(p)));
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }

  tareas.push(function principal() {
    const vh = window.innerHeight, y = window.scrollY;
    const doc = document.documentElement;

    // Tira de focos de progreso + encabezado
    const total = doc.scrollHeight - vh;
    doc.style.setProperty('--progreso', total > 0 ? clamp(y / total).toFixed(4) : 0);
    if (el.header) el.header.classList.toggle('min', y > 40);

    // Hero: texto sube y se desvanece, escenario se aleja
    if (el.hero && !RM) {
      const hp = clamp(y / (el.hero.offsetHeight * 0.8));
      el.hero.style.setProperty('--hp', hp.toFixed(3));
    }

    // Manifiesto
    if (el.man && palabras.length && !RM) {
      const r = el.man.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const k = p <= 0 ? 0 : Math.ceil(clamp(p / 0.85) * palabras.length);
      if (k !== palActivas) {
        palabras.forEach((w, i) => w.classList.toggle('on', i < k));
        palActivas = k;
      }
    }

    // Dinámica del boletito (3 pasos)
    if (el.din && !RM) {
      const r = el.din.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const paso = p < 0.34 ? 1 : p < 0.67 ? 2 : 3;
      if (paso !== pasoActual) {
        const antes = pasoActual;
        pasoActual = paso;
        el.din.dataset.paso = paso;
        $$('.riel-foco', el.din).forEach((f, i) => f.classList.toggle('on', i < paso));
        if (paso === 3) contar(el.cont, 0, 12, 1400);
        else if (antes === 3 && el.cont) el.cont.textContent = '12';
      }
    }

    // Pasillo horizontal
    if (pasillo && pasillo.classList.contains('horizontal')) {
      const r = pasillo.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const maxX = Math.max(0, pasPista.scrollWidth - window.innerWidth);
      pasPista.style.transform = 'translate3d(' + (-p * maxX).toFixed(1) + 'px,0,0)';
      if (pasTira) pasTira.style.setProperty('--pt', clamp(p, 0.04, 1).toFixed(3));
      const mid = window.innerWidth / 2;
      $$('.carta-in', pasPista).forEach(c => {
        const cr = c.parentElement.getBoundingClientRect();
        const d = clamp((cr.left + cr.width / 2 - mid) / mid, -1.3, 1.3);
        c.style.setProperty('--ry', (-d * 10).toFixed(2) + 'deg');
        c.style.setProperty('--sc', (1 - Math.min(Math.abs(d), 1) * 0.1).toFixed(3));
      });
    }

    // Boleto del armador: entra desde abajo con rotación 3D y se endereza
    if (el.arma && el.boleto && !RM) {
      const r = el.arma.getBoundingClientRect();
      const t = clamp((r.top + r.height / 2 - vh / 2) / (vh * 0.55), 0, 1);
      el.boleto.style.setProperty('--ex', (t * 26).toFixed(2) + 'deg');
    }

    // Jardín: la escena se abre a pantalla completa
    if (el.jardin && el.jardinEsc && !RM) {
      const r = el.jardin.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const e = easeOut(clamp(p / 0.5));
      el.jardinEsc.style.setProperty('--c', (1 - e).toFixed(3));
      el.jardin.style.setProperty('--jp', p.toFixed(3));
    }

    // Reserva: línea que se dibuja y focos que se encienden
    if (el.tl) {
      const r = el.tl.getBoundingClientRect();
      const lp = RM ? 1 : clamp((vh * 0.72 - r.top) / Math.max(1, r.height));
      el.tl.style.setProperty('--lp', lp.toFixed(3));
      const hitos = $$('.hito', el.tl);
      let on = -1;
      hitos.forEach((h, i) => { if (lp >= (i / Math.max(1, hitos.length - 1)) * 0.92 + 0.04) on = i; });
      if (on !== hitosOn) {
        hitosOn = on;
        hitos.forEach((h, i) => h.classList.toggle('on', i <= on));
      }
    }
  });

  /* ------------------------------------------------------------------
     11 · Pausar loops fuera de pantalla
     ------------------------------------------------------------------ */
  seguro(function pausas() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('pausa', !e.isIntersecting)), { rootMargin: '120px' });
    ['#inicio', '#dinamica', '#snacks', '#jardin', '#contacto', '.cinta', '.pie'].forEach(s => { const n = $(s); if (n) io.observe(n); });
  }, 'pausas');

  /* ------------------------------------------------------------------
     12 · Menú móvil
     ------------------------------------------------------------------ */
  seguro(function menu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    function abrir(v) {
      m.classList.toggle('abierto', v);
      m.setAttribute('aria-hidden', v ? 'false' : 'true');
      b.setAttribute('aria-expanded', v ? 'true' : 'false');
      b.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú');
      document.body.style.overflow = v ? 'hidden' : '';
    }
    b.addEventListener('click', () => abrir(!m.classList.contains('abierto')));
    $$('a', m).forEach(a => a.addEventListener('click', () => abrir(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) abrir(false); });
  }, 'menu');

  /* ------------------------------------------------------------------
     13 · Botones: magnéticos, confeti al clic, volver arriba
     ------------------------------------------------------------------ */
  seguro(function botones() {
    if (FINO && !RM) {
      $$('[data-magnetic]').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          b.style.transform = 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)';
        });
        b.addEventListener('pointerleave', () => { b.style.transform = ''; });
      });
    }
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('.btn, .wa-flot');
      if (b) explosion(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2, 24);
    });
    const arriba = $('#btnArriba');
    if (arriba) arriba.addEventListener('click', () => window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
  }, 'botones');

  /* ------------------------------------------------------------------
     14 · Tilt 3D (cartas y boleto) y foco que sigue el cursor (bento)
     ------------------------------------------------------------------ */
  seguro(function tilt() {
    if (!FINO || RM) return;
    $$('.carta-in').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--tx', ((0.5 - y) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--ty', ((x - 0.5) * 12).toFixed(2) + 'deg');
        c.style.setProperty('--bx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--by', (y * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg'); });
    });
    const b = $('#boleto');
    if (b) {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        b.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
        b.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        b.style.setProperty('--bx', (x * 100).toFixed(1) + '%');
        b.style.setProperty('--by', (y * 100).toFixed(1) + '%');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); });
    }
  }, 'tilt');
  seguro(function bento() {
    $$('.celda').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true }));
  }, 'bento');

  /* ------------------------------------------------------------------
     15 · Armador de feria + formulario + WhatsApp
     ------------------------------------------------------------------ */
  const JUEGOS = ['Canicas', 'Aros', 'Pesca', 'Plinko', 'Dardos', 'Jenga', 'Lotería', 'Caballetes', 'Pinta Caritas'];
  const PAQ = {
    3: { nombre: 'Uno', precio: 3950, premios: 15 },
    4: { nombre: 'Dos', precio: 5200, premios: 20 },
    5: { nombre: 'Tres', precio: 6250, premios: 25 },
    6: { nombre: 'Cuatro', precio: 7500, premios: 30 },
    7: { nombre: 'Cinco', precio: 8400, premios: 35 },
    8: { nombre: 'Seis', precio: 9600, premios: 40 }
  };
  const PRECIO_PINTA = 2000, PRECIO_SNACK = 4000;
  const estado = { n: 5, juegos: [], pinta: false, snack: false };

  seguro(function armador() {
    const rango = $('#rango'), rangoVal = $('#rangoVal'), chipsCont = $('#chipsCont');
    const swPinta = $('#swPinta'), swSnack = $('#swSnack'), fSnack = $('#fSnack') || $('#f-snack');
    const bNombre = $('#bNombre'), bLista = $('#bLista'), bJuegos = $('#bJuegos'), bExtras = $('#bExtras'), bTotal = $('#bTotal'), bBase = $('#bBase');
    const contChips = [$('#chips'), $('#fChips')].filter(Boolean);
    if (!rango || !bTotal) return;
    let totalMostrado = PAQ[5].precio, animTotal = 0;

    contChips.forEach(c => JUEGOS.forEach(j => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.j = j;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = j;
      b.addEventListener('click', () => alternar(j));
      c.appendChild(b);
    }));

    function vibrar(j) {
      $$('.chip[data-j="' + j + '"]').forEach(b => { b.classList.remove('vibra'); void b.offsetWidth; b.classList.add('vibra'); });
      if (chipsCont) { chipsCont.classList.remove('vibra'); void chipsCont.offsetWidth; chipsCont.classList.add('vibra'); }
    }
    function alternar(j) {
      if (j === 'Pinta Caritas') estado.pinta = !estado.pinta;
      else {
        const i = estado.juegos.indexOf(j);
        if (i >= 0) estado.juegos.splice(i, 1);
        else if (estado.juegos.length >= estado.n) { vibrar(j); return; }
        else estado.juegos.push(j);
      }
      pintar();
    }
    function ajustarN(n) {
      estado.n = clamp(n, 3, 8);
      while (estado.juegos.length > estado.n) estado.juegos.pop();
    }
    function animar(a) {
      cancelAnimationFrame(animTotal);
      if (RM) { totalMostrado = a; bTotal.textContent = MXN(a); return; }
      const de = totalMostrado, t0 = performance.now();
      (function f(t) {
        const p = clamp((t - t0) / 700);
        totalMostrado = lerp(de, a, easeOut(p));
        bTotal.textContent = MXN(totalMostrado);
        if (p < 1) animTotal = requestAnimationFrame(f); else totalMostrado = a;
      })(t0);
    }
    function pintar() {
      const p = PAQ[estado.n];
      if (+rango.value !== estado.n) rango.value = estado.n;
      rango.style.setProperty('--rp', ((estado.n - 3) / 5 * 100) + '%');
      if (rangoVal.textContent !== String(estado.n)) {
        rangoVal.textContent = estado.n;
        rangoVal.classList.add('pop'); setTimeout(() => rangoVal.classList.remove('pop'), 220);
      }
      if (chipsCont) chipsCont.textContent = estado.juegos.length + ' de ' + estado.n;
      $$('.chip').forEach(b => {
        const j = b.dataset.j;
        b.setAttribute('aria-pressed', (j === 'Pinta Caritas' ? estado.pinta : estado.juegos.indexOf(j) >= 0) ? 'true' : 'false');
      });
      swPinta.checked = estado.pinta;
      swSnack.checked = estado.snack;
      if (fSnack) {
        if (estado.snack && fSnack.value === 'Ninguno') fSnack.value = 'Vasos locos';
        if (!estado.snack && /^(Vasos|Elotes)/.test(fSnack.value)) fSnack.value = 'Ninguno';
      }
      bNombre.textContent = 'Paquete ' + p.nombre;
      bLista.innerHTML = '<li>' + estado.n + ' juegos a elegir</li><li>3 horas de servicio</li><li>Personal que atiende cada juego</li><li>' + p.premios + ' premios</li>';
      bJuegos.textContent = estado.juegos.length ? 'Tus juegos: ' + estado.juegos.join(', ') : 'Aún no eliges juegos: toca los puestos que quieras.';
      bExtras.innerHTML = '';
      if (estado.pinta) bExtras.insertAdjacentHTML('beforeend', '<span>+ Pinta Caritas</span>');
      if (estado.snack) bExtras.insertAdjacentHTML('beforeend', '<span>+ Barra de snacks</span>');
      bBase.textContent = 'Paquete de juegos: ' + MXN(p.precio) + (estado.pinta ? ' · Pinta Caritas: ' + MXN(PRECIO_PINTA) : '') + (estado.snack ? ' · Snacks: ' + MXN(PRECIO_SNACK) : '');
      animar(p.precio + (estado.pinta ? PRECIO_PINTA : 0) + (estado.snack ? PRECIO_SNACK : 0));
      $$('.talon').forEach(t => t.classList.toggle('act', +t.dataset.n === estado.n));
      $$('[data-elegir]').forEach(b => {
        const j = b.dataset.elegir;
        const sel = j === 'Pinta Caritas' ? estado.pinta : estado.juegos.indexOf(j) >= 0;
        b.classList.toggle('elegido', sel);
        b.textContent = sel ? '¡En tu feria! ✓' : 'Lo quiero en mi fiesta';
      });
    }

    rango.addEventListener('input', () => { ajustarN(+rango.value); pintar(); });
    swPinta.addEventListener('change', () => { estado.pinta = swPinta.checked; pintar(); });
    swSnack.addEventListener('change', () => { estado.snack = swSnack.checked; pintar(); });
    if (fSnack) fSnack.addEventListener('change', () => { estado.snack = /^(Vasos|Elotes)/.test(fSnack.value); pintar(); });
    $$('.talon').forEach(t => t.addEventListener('click', () => {
      ajustarN(+t.dataset.n); pintar();
      if (window.innerWidth < 1024) { const b = $('#boleto'); if (b) b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); }
    }));
    $$('[data-elegir]').forEach(b => b.addEventListener('click', () => {
      const j = b.dataset.elegir;
      if (j === 'Pinta Caritas') estado.pinta = true;
      else if (estado.juegos.indexOf(j) < 0) {
        if (estado.juegos.length >= estado.n) { if (estado.n < 8) ajustarN(estado.n + 1); else vibrar(j); }
        if (estado.juegos.length < estado.n) estado.juegos.push(j);
      }
      pintar();
      const dest = $('#paquetes');
      if (dest) dest.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    }));
    pintar();
    window.__pintarFeria = pintar;
  }, 'armador');

  function armarMensaje(conForm) {
    const p = PAQ[estado.n];
    const v = id => { const n = document.getElementById(id); return n ? n.value.trim() : ''; };
    const l = [];
    if (conForm && v('f-nombre')) l.push('Hola, soy ' + v('f-nombre') + '.');
    else l.push('Hola, quiero apartar mi mini feria.');
    if (conForm && v('f-fecha')) { const [a, m, d] = v('f-fecha').split('-'); l.push('Fecha del evento: ' + d + '/' + m + '/' + a); }
    if (conForm && v('f-ninos')) l.push('Niñas y niños (aprox.): ' + v('f-ninos'));
    if (conForm && v('f-lugar')) l.push('Lugar: ' + v('f-lugar'));
    l.push('Paquete ' + p.nombre + ': ' + estado.n + ' juegos, 3 horas, ' + p.premios + ' premios.');
    l.push('Juegos: ' + (estado.juegos.length ? estado.juegos.join(', ') : 'me gustaría que me ayuden a elegir') + '.');
    if (estado.pinta) l.push('Extra: Pinta Caritas.');
    const sn = v('f-snack');
    if (conForm && sn && sn !== 'Ninguno') l.push('Snacks: ' + sn + '.');
    else if (estado.snack) l.push('Extra: barra de snacks.');
    const total = p.precio + (estado.pinta ? PRECIO_PINTA : 0) + (estado.snack ? PRECIO_SNACK : 0);
    l.push('Total de referencia: ' + MXN(total) + '.');
    if (conForm && v('f-msg')) l.push('Mensaje: ' + v('f-msg'));
    return l.join('\n');
  }
  function abrirWA(msg) {
    const url = wa(msg);
    const w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }

  seguro(function whatsapp() {
    const flot = $('#waFlot'), etq = $('#waEtiq');
    const btnAp = $('#btnApartar'), btnEnv = $('#btnEnviar'), nota = $('.form-nota');
    const hayNumero = !!WHATSAPP_NUMERO;

    if (!hayNumero) {
      if (flot) flot.hidden = true;
      if (btnEnv) btnEnv.hidden = true;
      if (btnAp) btnAp.hidden = true;
      if (nota) nota.textContent = 'Muy pronto podrás reservar por WhatsApp. Mientras tanto, escríbenos por correo.';
      $$('[data-wa]').forEach(a => { a.setAttribute('href', '#contacto'); });
      return;
    }

    $$('[data-wa]').forEach(a => {
      a.href = wa(a.dataset.msg || MSG_BASE);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    if (flot) {
      flot.href = wa(MSG_BASE);
      if (etq) {
        let visto = false;
        setTimeout(() => { if (!visto) etq.classList.add('ver'); }, 6000);
        setTimeout(() => etq.classList.remove('ver'), 15000);
        ['pointerenter', 'click', 'focus'].forEach(ev => flot.addEventListener(ev, () => { visto = true; etq.classList.remove('ver'); }));
      }
    }
    if (btnAp) btnAp.addEventListener('click', () => abrirWA(armarMensaje(true)));

    const form = $('#form');
    if (!form) return;
    const fecha = $('#f-fecha');
    if (fecha) { const h = new Date(); fecha.min = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0'); }
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true, primero = null;
      [['f-nombre', 'e-nombre', 'Dinos cómo te llamas.'], ['f-fecha', 'e-fecha', 'Elige la fecha de tu evento.']].forEach(([i, er, txt]) => {
        const inp = document.getElementById(i), err = document.getElementById(er);
        const malo = !inp.value.trim();
        inp.parentElement.classList.toggle('malo', malo);
        inp.setAttribute('aria-invalid', malo ? 'true' : 'false');
        if (err) err.textContent = malo ? txt : '';
        if (malo) { ok = false; if (!primero) primero = inp; }
      });
      if (!ok) { primero.focus(); return; }
      if (confContacto) { const r = form.getBoundingClientRect(), c = $('#contConfeti').getBoundingClientRect(); confContacto.burst(r.left + r.width / 2 - c.left, r.top - c.top + r.height * 0.5, 60, Math.PI * 2); }
      explosion(window.innerWidth / 2, window.innerHeight * 0.6, 60);
      setTimeout(() => abrirWA(armarMensaje(true)), 450);
    });
    ['f-nombre', 'f-fecha'].forEach(i => document.getElementById(i).addEventListener('input', ev => {
      if (ev.target.value.trim()) { ev.target.parentElement.classList.remove('malo'); const er = document.getElementById(i === 'f-nombre' ? 'e-nombre' : 'e-fecha'); if (er) er.textContent = ''; }
    }));
  }, 'whatsapp');

  /* ------------------------------------------------------------------
     16 · Arranque
     ------------------------------------------------------------------ */
  programar();
  window.addEventListener('load', programar);
  document.addEventListener('DOMContentLoaded', programar);
})();
