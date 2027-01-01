/* NIAA Systems: site behaviour. One script, loaded at the end of <body>.
   Sections: config · menu + header · reveal · scenes · pointer depth · forms */
(function () {
  'use strict';

  // Set endpoint to a Formspree/Getform URL to POST forms instead of opening the mail client.
  var CONFIG = { email: 'hello@niaasystems.com', endpoint: '' };

  var d = document;
  var root = d.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = matchMedia('(hover: hover)').matches;
  var hasIO = 'IntersectionObserver' in window;

  root.classList.remove('no-js');
  root.classList.add('js');

  /* ---------- menu ---------- */
  var hd = d.querySelector('.hd');
  var burger = d.querySelector('.burger');
  var menu = d.querySelector('.mnav');
  var inertEls = d.querySelectorAll('main,footer,.skip');

  if (menu) {
    menu.setAttribute('inert', '');
    menu.setAttribute('aria-hidden', 'true');
  }

  function setMenu(open) {
    if (!menu) return;
    inertEls.forEach(function (e) {
      if (open) e.setAttribute('inert', '');
      else e.removeAttribute('inert');
    });
    if (open) {
      menu.removeAttribute('inert');
      menu.removeAttribute('aria-hidden');
    } else {
      menu.setAttribute('inert', '');
      menu.setAttribute('aria-hidden', 'true');
    }
    menu.classList.toggle('open', open);
    hd.classList.toggle('open', open);
    d.body.classList.toggle('lock', open);
    burger.setAttribute('aria-expanded', open);
        if (open) {
      var first = menu.querySelector('a');
      if (first) first.focus();
    } else {
      burger.focus();
    }
  }

  if (burger) burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });

  d.addEventListener('keydown', function (e) {
    if (!menu || !menu.classList.contains('open')) return;
    if (e.key === 'Escape') setMenu(false);
    if (e.key === 'Tab') {
      var f = [burger].concat([].slice.call(menu.querySelectorAll('a')));
      var i = f.indexOf(d.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); burger.focus(); }
    }
  });
  if (menu) menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ---------- header: solid after 24px, dark variant over dark sections ---------- */
  var sections = [];
  var darkFrame = 0;

  function luminance(c) {
    var m = c.match(/[\d.]+/g);
    if (!m) return 1;
    if (m[3] !== undefined && +m[3] < 0.5) return 1; // transparent counts as light
    return (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255;
  }
  function measureSections() {
    sections = [].slice.call(d.querySelectorAll('main > *,footer')).map(function (e) {
      return { el: e, dark: luminance(getComputedStyle(e).backgroundColor) < 0.2 };
    });
  }
  function updateHeaderTheme() {
    darkFrame = 0;
    if (!hd) return;
    if (!hd.classList.contains('solid')) { hd.classList.remove('on-dark'); return; }
    var y = hd.offsetHeight - 4, on = false;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { on = sections[i].dark; break; }
    }
    hd.classList.toggle('on-dark', on);
  }
  function onScroll() {
    if (!hd) return;
    hd.classList.toggle('solid', scrollY > 24);
    if (!darkFrame) darkFrame = requestAnimationFrame(updateHeaderTheme);
  }
  if (hd) {
    measureSections();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', function () {
      measureSections();
      if (innerWidth >= 1100 && menu && menu.classList.contains('open')) setMenu(false);
      onScroll();
    });
    addEventListener('load', function () { measureSections(); onScroll(); });
    onScroll();
  }

  /* ---------- reveal (.rv) ---------- */
  var rv = [].slice.call(d.querySelectorAll('.rv'));
  var groups = new Map();
  rv.forEach(function (e) {
    var list = groups.get(e.parentNode);
    if (!list) { list = []; groups.set(e.parentNode, list); }
    list.push(e);
  });
  groups.forEach(function (list) {
    list.forEach(function (e, i) { e.style.setProperty('--dl', Math.min(i, 5) * 0.07 + 's'); });
  });

  // Once the reveal transition ends, `.rd` swaps in the quick hover transitions.
  function settleAfterReveal(el) {
    el.addEventListener('transitionend', function done(ev) {
      if (ev.target !== el || ev.propertyName !== 'transform') return;
      el.removeEventListener('transitionend', done);
      el.classList.add('rd');
    });
  }
  if (hasIO && !reduced) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        settleAfterReveal(e.target);
        e.target.classList.add('v');
        revealIO.unobserve(e.target);
      });
    }, { threshold: 0.1 });
    rv.forEach(function (e) { revealIO.observe(e); });
  } else {
    rv.forEach(function (e) { e.classList.add('v'); });
  }

  /* ---------- scenes: one controller ----------
     - stroke width: --sw keeps outlines at 1 CSS px at any scale (computed from the
       viewBox and the element size, no layout reads)
     - draw-on: svg gets .sc-in once 20% visible, .sc-done when the animation is over
     - pause: the parent gets .sc-off while the scene is offscreen */
  var scenes = [].slice.call(d.querySelectorAll('svg.sc,.hbg svg,.hfx svg'));
  var DRAW_MS = 1300;

  function prepare(svg) {
    svg.setAttribute('data-sc', '');
    if (svg.closest('.hfx')) return; // decorative field: no draw-on
    var hbg = !!svg.closest('.hbg');
    [].forEach.call(svg.querySelectorAll(hbg ? 'path:not(.sc-pu)' : '.sc-pt,.sc-ps'), function (p) {
      p.setAttribute('pathLength', '1');
      p.setAttribute('data-draw', '');
    });
    if (!hbg) {
      [].forEach.call(svg.querySelectorAll('.sc-ct,.sc-cl,.sc-cr'), function (p) { p.setAttribute('data-fade', ''); });
    }
  }
  function strokeScale(svg, w, h) {
    var vb = svg.viewBox && svg.viewBox.baseVal;
    if (!vb || !vb.width || !vb.height || !w || !h) return;
    var slice = svg.preserveAspectRatio && svg.preserveAspectRatio.baseVal.meetOrSlice === 2;
    var kx = w / vb.width, ky = h / vb.height;
    var k = slice ? Math.max(kx, ky) : Math.min(kx, ky);
    svg.style.setProperty('--sw', (1 / k).toFixed(3) + 'px');
  }
  function reveal(svg) {
    if (svg.classList.contains('sc-in')) return;
    svg.classList.add('sc-in');
    setTimeout(function () { svg.classList.add('sc-done'); }, DRAW_MS);
  }

  scenes.forEach(prepare);

  if ('ResizeObserver' in window) {
    var sizeRO = new ResizeObserver(function (entries) {
      entries.forEach(function (e) { strokeScale(e.target, e.contentRect.width, e.contentRect.height); });
    });
    scenes.forEach(function (s) { sizeRO.observe(s); });
  }

  if (hasIO) {
    var sceneIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var svg = e.target;
        svg.parentElement.classList.toggle('sc-off', !e.isIntersecting);
        if (e.isIntersecting && e.intersectionRatio >= 0.2 && !svg.closest('.hfx')) reveal(svg);
      });
    }, { threshold: [0, 0.2] });
    scenes.forEach(function (s) {
      if (s.closest('.hfx')) s.classList.add('sc-in', 'sc-done');
      sceneIO.observe(s);
    });
  } else {
    scenes.forEach(function (s) { s.classList.add('sc-in', 'sc-done'); });
  }

  /* ---------- pointer depth (hover devices, motion allowed) ----------
     Variables are written only to the scene boxes, never to the whole hero,
     so text and buttons are not restyled while the pointer moves. */
  function pointerDepth(host, targets, varX, varY, clamp) {
    var raf = 0, cx = 0, cy = 0, lx = NaN, ly = NaN;
    function put(x, y) {
      targets.forEach(function (t) { t.style.setProperty(varX, x); t.style.setProperty(varY, y); });
    }
    host.addEventListener('pointermove', function (e) {
      if (root.classList.contains('motion-off')) return;
      cx = e.clientX; cy = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = host.getBoundingClientRect();
        var x = (cx - r.left) / r.width * 2 - 1, y = (cy - r.top) / r.height * 2 - 1;
        if (clamp) { x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); }
        if (Math.abs(x - lx) < 0.02 && Math.abs(y - ly) < 0.02) return;
        lx = x; ly = y;
        put(x.toFixed(3), y.toFixed(3));
      });
    });
    host.addEventListener('pointerleave', function () {
      if (root.classList.contains('motion-off')) return; lx = ly = NaN; put(0, 0); });
  }
  if (canHover && !reduced) {
    var hero = d.querySelector('.hero');
    if (hero) pointerDepth(hero, [].slice.call(hero.querySelectorAll('.vis.sc-box,.hbg,.hfx')), '--px', '--py', false);
    d.querySelectorAll('.vis.sc-box').forEach(function (box) {
      if (box.closest('.hero')) return;
      pointerDepth(box.closest('.card') || box, [box], '--bx', '--by', true);
    });
  }

  /* ---------- pause / play motion (remembered per browser) ---------- */
  if (scenes.length && !reduced) {
    var off = false, controls = [];
    try { off = localStorage.getItem('motion') === 'off'; } catch (e) {}
    var apply = function () {
      root.classList.toggle('motion-off', off);
      controls.forEach(function (b) { var t = off ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-label', t); b.title = t; });
      d.querySelectorAll('svg').forEach(function (s) { if (s.pauseAnimations) s[off ? 'pauseAnimations' : 'unpauseAnimations'](); });
    };
    var toggle = d.querySelector('.hero > .motion');
    if (toggle) {
      controls.push(toggle);
      toggle.addEventListener('click', function () {
        off = !off;
        try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch (e) {}
        apply();
      });
    }
    apply();
  }

  /* ---------- service cards fold on phones ---------- */
  var phone = window.matchMedia('(max-width:599px)');
  var cards = d.querySelectorAll('.sv-grid .card.sv');
  function fold() {
    cards.forEach(function (card) {
      var h = card.querySelector('h3'), b = h.querySelector('button');
      card.classList.toggle('fold', phone.matches);
      if (phone.matches && !b) {
        b = d.createElement('button');
        b.type = 'button'; b.className = 'sv-tg'; b.textContent = h.textContent;
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', function () {
          b.setAttribute('aria-expanded', card.classList.toggle('open'));
        });
        h.textContent = ''; h.appendChild(b);
      } else if (!phone.matches && b) {
        h.textContent = b.textContent; card.classList.remove('open');
      }
    });
  }
  if (cards.length) { fold(); phone.addEventListener('change', fold); }

  /* ---------- hovering, focusing or choosing a service lights its layer ---------- */
  d.querySelectorAll('.sv-body').forEach(function (body) {
    var pinned = null;
    var light = function (key) {
      body.querySelectorAll('[data-layer]').forEach(function (el) { el.classList.toggle('lit', el.getAttribute('data-layer') === key); });
      body.classList.toggle('has-lit', !!key);
    };
    body.querySelectorAll('.card[data-layer], .layers button').forEach(function (el) {
      var key = el.getAttribute('data-layer');
      el.addEventListener('pointerenter', function () { light(key); });
      el.addEventListener('pointerleave', function () { light(pinned); });
      el.addEventListener('focusin', function () { light(key); });
      el.addEventListener('focusout', function () { light(pinned); });
      el.addEventListener('click', function () {
        if (el.tagName !== 'BUTTON') return;
        pinned = pinned === key ? null : key;
        body.querySelectorAll('.layers button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-layer') === pinned); });
        light(pinned);
      });
    });
  });

  /* ---------- forms ---------- */
  d.querySelectorAll('a[data-type]').forEach(function (a) {
    a.addEventListener('click', function () {
      var s = d.getElementById('inquiry_type');
      if (s) s.value = a.getAttribute('data-type');
    });
  });

  function fieldError(i) {
    var l = i.id && d.querySelector('label[for="' + i.id + '"]');
    var name = (l ? l.textContent : i.name).replace(/\s*\(required\)/, '').trim();
    var e = d.createElement('span');
    e.className = 'ferr';
    e.id = i.id + '-error';
    e.textContent = i.type === 'checkbox' ? 'select the box to agree to the Privacy Policy.'
      : i.type === 'email' ? name + ': enter a full address, such as name@company.com.'
      : name + ': enter a value.';
    (i.closest('.chk, .frow') || i).insertAdjacentElement('afterend', e);
    i.setAttribute('aria-describedby', e.id);
  }

  d.querySelectorAll('form[data-form]').forEach(function (f) {
    var msg = f.querySelector('.msg');
    function say(text, isError) {
      if (!msg) return;
      msg.textContent = text;
      msg.className = 'msg show' + (isError ? ' err' : '');
      msg.setAttribute('role', isError ? 'alert' : 'status'); // errors interrupt, confirmations do not
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var trap = f.querySelector('.hpot input');
      if (trap && trap.value) return;
      var bad = [];
      f.querySelectorAll('.ferr').forEach(function (x) { x.remove(); });
      f.querySelectorAll('[required]').forEach(function (i) {
        var ok = i.type === 'checkbox' ? i.checked : (i.value.trim() && (i.type !== 'email' || /^\S+@\S+\.\S+$/.test(i.value)));
        i.setAttribute('aria-invalid', !ok);
        i.removeAttribute('aria-describedby');
        if (!ok) { bad.push(i); fieldError(i); }
      });
      if (bad.length) { say('Check the fields marked with an error.', true); bad[0].focus(); return; }

      var fd = new FormData(f);
      var subject = f.getAttribute('data-subject') || 'Website inquiry';
      var kind = fd.get('inquiry_type') || fd.get('partner_type');
      if (kind) subject += ': ' + kind;
      var okText = f.getAttribute('data-ok') || 'Thank you. Your message has been received.';

      if (CONFIG.endpoint) {
        fetch(CONFIG.endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
          .then(function (res) { if (!res.ok) throw 0; f.reset(); say(okText); })
          .catch(function () { say('Submission failed. Please email ' + CONFIG.email + '.', true); });
        return;
      }
      var body = '';
      fd.forEach(function (v, k) { if (k !== 'hp' && v) body += k.replace(/_/g, ' ') + ': ' + v + '\n'; });
      location.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      say('Your email app should open with this message prepared. If it does not, write to ' + CONFIG.email + '.');
    });
    f.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid');
      var x = e.target.id && d.getElementById(e.target.id + '-error');
      if (x) { x.remove(); e.target.removeAttribute('aria-describedby'); }
    });
  });

  /* ---------- ?topic=… pre-fills the contact form ---------- */
  var topic = new URLSearchParams(location.search).get('topic');
  if (topic) {
    var ta = d.querySelector('textarea[name=message]');
    if (ta && !ta.value) ta.value = 'I would like to discuss: ' + topic + '.';
    var sel = d.querySelector('select[name=inquiry_type]');
    if (sel) sel.value = 'General inquiry';
  }
})();
