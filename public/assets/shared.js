(function () {
  var d = document;
  var h = d.documentElement;
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  h.classList.remove('no-js');
  h.classList.add('js');

  /* Header & Mobile Navigation */
  var hd = d.querySelector('.hd');
  var b = d.querySelector('.burger');
  var m = d.querySelector('.mnav');

  function onScroll() {
    if (hd) hd.classList.toggle('solid', scrollY > 24);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var inertEls = d.querySelectorAll('main, footer, .skip');
  if (m) {
    m.setAttribute('inert', '');
    m.setAttribute('aria-hidden', 'true');
  }

  function setMenu(o) {
    if (!m) return;

    inertEls.forEach(function (e) {
      o ? e.setAttribute('inert', '') : e.removeAttribute('inert');
    });

    if (o) {
      m.removeAttribute('inert');
      m.removeAttribute('aria-hidden');
    } else {
      m.setAttribute('inert', '');
      m.setAttribute('aria-hidden', 'true');
    }

    m.classList.toggle('open', o);
    hd.classList.toggle('open', o);
    d.body.classList.toggle('lock', o);
    b.setAttribute('aria-expanded', o);
    b.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');

    if (o) {
      var f = m.querySelector('a');
      if (f) f.focus();
    } else {
      b.focus();
    }
  }

  if (b) {
    b.addEventListener('click', function () {
      setMenu(!m.classList.contains('open'));
    });
  }

  d.addEventListener('keydown', function (e) {
    if (!m || !m.classList.contains('open')) return;

    if (e.key === 'Escape') {
      setMenu(false);
    }

    if (e.key === 'Tab') {
      var f = [b].concat([].slice.call(m.querySelectorAll('a')));
      var i = f.indexOf(d.activeElement);

      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        b.focus();
      }
    }
  });

  if (m) {
    m.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        setMenu(false);
      });
    });
  }

  addEventListener('resize', function () {
    if (innerWidth >= 1100 && m && m.classList.contains('open')) {
      setMenu(false);
    }
  });

  /* Scroll Reveal */
  var r = d.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !rm) {
    var io = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('v');
            var t = e.target;
            setTimeout(function () {
              t.classList.add('rd');
            }, 900);
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    r.forEach(function (x, i) {
      x.style.setProperty('--dl', (i % 3) * 0.08 + 's');
      io.observe(x);
    });
  } else {
    r.forEach(function (x) {
      x.classList.add('v');
    });
  }

  /* Slow Parallax (Desktop Only) */
  var par = d.querySelectorAll('.par');
  if (par.length && !rm) {
    var ticking = false;
    addEventListener(
      'scroll',
      function () {
        if (ticking || innerWidth < 1100) return;
        ticking = true;
        requestAnimationFrame(function () {
          par.forEach(function (p) {
            p.style.transform = 'translateY(' + scrollY * 0.06 + 'px)';
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* Quick-Inquiry Cards Preselect Form Inquiry Type */
  d.querySelectorAll('a[data-type]').forEach(function (a) {
    a.addEventListener('click', function () {
      var s = d.getElementById('inquiry_type');
      if (s) s.value = a.getAttribute('data-type');
    });
  });

  /* Forms Handler */
  d.querySelectorAll('form[data-form]').forEach(function (f) {
    var msg = f.querySelector('.msg');

    function say(text, isError) {
      msg.textContent = text;
      msg.className = 'msg show' + (isError ? ' err' : '');
    }

    f.addEventListener('submit', function (e) {
      e.preventDefault();

      // 1. Honeypot Spam Trap Check
      var hpEl = f.querySelector('.hp input');
      if (hpEl && hpEl.value) return;

      // 2. Required Fields Validation
      var bad = [];
      f.querySelectorAll('[required]').forEach(function (i) {
        var ok =
          i.type === 'checkbox'
            ? i.checked
            : i.value.trim() && (i.type !== 'email' || /^\S+@\S+\.\S+$/.test(i.value));
        i.setAttribute('aria-invalid', !ok);
        if (!ok) bad.push(i);
      });

      if (bad.length) {
        say('Please complete the required fields.', 1);
        bad[0].focus();
        return;
      }

      var okMsg = f.getAttribute('data-ok') || 'Thank you. Your message has been received.';

      // 3. Newsletter Subscription Handler (Cloudflare Worker + D1 + Turnstile)
      var isNewsletter =
        f.classList.contains('fnl') ||
        f.getAttribute('data-subject') === 'Newsletter subscription';

      if (isNewsletter) {
        var emailVal = f.querySelector('input[name="email"]').value.trim();
        var agreedVal = f.querySelector('input[type="checkbox"]').checked;
        var hpVal = hpEl ? hpEl.value : '';
        var tokenEl = f.querySelector('input[name="cf-turnstile-response"]');
        var tokenVal = tokenEl ? tokenEl.value : '';

        if (!tokenVal) {
          say('Please complete the security check.', 1);
          return;
        }

        var btn = f.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        say('Subscribing...');

        fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailVal,
            agreed: agreedVal,
            hp: hpVal,
            token: tokenVal,
          }),
        })
          .then(function (r) {
            return r.json().then(function (data) {
              return { ok: r.ok, data: data };
            });
          })
          .then(function (res) {
            if (res.ok) {
              f.reset();
              say(res.data.alreadySubscribed ? 'You are already subscribed.' : okMsg);
            } else {
              say(res.data.error || 'Subscription failed. Please try again.', 1);
            }
          })
          .catch(function () {
            say('Network error. Please try again.', 1);
          })
          .finally(function () {
            if (btn) btn.disabled = false;
            if (window.turnstile) {
              d.querySelectorAll('.cf-turnstile').forEach(function (w) {
                window.turnstile.reset(w);
              });
            }
          });

        return;
      }

      // 4. Contact & Partnership Forms Handler (Cloudflare Worker + D1 + Turnstile)
      var nameVal = f.querySelector('input[name="name"]').value.trim();
      var contactEmailVal = f.querySelector('input[name="email"]').value.trim();
      var companyVal = f.querySelector('input[name="company"]').value.trim();
      var typeEl =
        f.querySelector('select[name="partner_type"]') ||
        f.querySelector('select[name="inquiry_type"]');
      var typeVal = typeEl ? typeEl.value : '';
      var formSource =
        f.getAttribute('data-source') ||
        (f.querySelector('select[name="partner_type"]') ? 'partners' : 'contact');
      var messageVal = f.querySelector('textarea[name="message"]').value.trim();
      var contactAgreedVal = f.querySelector('input[type="checkbox"]').checked;
      var contactHpVal = hpEl ? hpEl.value : '';
      var contactTokenEl = f.querySelector('input[name="cf-turnstile-response"]');
      var contactTokenVal = contactTokenEl ? contactTokenEl.value : '';

      if (!contactTokenVal) {
        say('Please complete the security check.', 1);
        return;
      }

      var contactBtn = f.querySelector('button[type="submit"]');
      if (contactBtn) contactBtn.disabled = true;
      say('Sending message...');

      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: formSource,
          page_url: window.location.pathname,
          name: nameVal,
          email: contactEmailVal,
          company: companyVal,
          type: typeVal,
          message: messageVal,
          agreed: contactAgreedVal,
          hp: contactHpVal,
          token: contactTokenVal,
        }),
      })
        .then(function (r) {
          return r.json().then(function (data) {
            return { ok: r.ok, data: data };
          });
        })
        .then(function (res) {
          if (res.ok) {
            f.reset();
            say(okMsg);
          } else {
            say(res.data.error || 'Submission failed. Please try again.', 1);
          }
        })
        .catch(function () {
          say('Network error. Please try again.', 1);
        })
        .finally(function () {
          if (contactBtn) contactBtn.disabled = false;
          if (window.turnstile) {
            d.querySelectorAll('.cf-turnstile').forEach(function (w) {
              window.turnstile.reset(w);
            });
          }
        });
    });

    f.addEventListener('input', function (e) {
      e.target.removeAttribute('aria-invalid');
    });
  });
})();
