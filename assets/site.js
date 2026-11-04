(function () {
  'use strict';

  var root = document.documentElement;
  /* The live site is real pages (data-multipage). The preview keeps all six pages in one file. */
  var MULTI = root.hasAttribute('data-multipage');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calmQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var calm = function () { return calmQ.matches; };

  var head = $('[data-head]');
  var subnav = $('[data-subnav]');
  var shutter = $('[data-shutter]');
  var plate = $('[data-shutter-plate]');
  var presetEnquiry = function () {};

  function jump(y, smooth) {
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !calm() ? 'smooth' : 'instant' });
  }

  var SK = ' skewX(-45deg)';
  function wipe(from, to, ms) {
    var anim = plate.animate(
      [{ transform: 'translateX(' + from + ')' + SK }, { transform: 'translateX(' + to + ')' + SK }],
      { duration: ms, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }
    );
    return Promise.race([
      anim.finished,
      new Promise(function (done) { setTimeout(done, ms + 160); })
    ]);
  }

  /* ---------- Theme ---------- */
  var themeBtn = $('[data-theme-toggle]');
  var darkQ = window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return darkQ.matches ? 'dark' : 'light';
  }
  function labelTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    themeBtn.setAttribute('aria-label', 'Switch to ' + next + ' mode');
    themeBtn.title = 'Switch to ' + next + ' mode';
  }
  labelTheme();
  if (darkQ.addEventListener) darkQ.addEventListener('change', labelTheme);
  new MutationObserver(labelTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  themeBtn.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    function apply() {
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('kk-theme', next); } catch (e) { /* preference simply won't persist */ }
    }
    if (!document.startViewTransition || calm()) { apply(); return; }
    var r = themeBtn.getBoundingClientRect();
    var x = r.left + r.width / 2;
    var y = r.top + r.height / 2;
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () { /* the theme has still been applied */ });
  });

  /* ---------- Mobile menu ---------- */
  var menu = $('[data-menu]');
  var menuBtn = $('[data-menu-toggle]');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    [$('#main'), $('.foot')].forEach(function (el) { if (el) el.inert = open; });
  }
  menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* ---------- Scroll-armed reveals ---------- */
  var armOnScroll = true;
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.remove('armed'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 }) : null;

  function arm() {
    armOnScroll = false;
    if (!io || calm()) return;
    var view = $('.view.is-active');
    var items = (view ? $$('[data-reveal]', view) : []).concat($$('.cta [data-reveal]'));
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top > innerHeight * 0.98) {
        el.classList.add('armed');
        io.observe(el);
      }
    });
  }
  function disarm() {
    $$('.armed').forEach(function (el) { el.classList.remove('armed'); if (io) io.unobserve(el); });
    armOnScroll = true;
  }

  /* ---------- Scroll-driven details ---------- */
  var progress = $('.head-progress');
  var ticking = false;
  function onFrame() {
    ticking = false;
    var y = window.scrollY;
    head.classList.toggle('is-stuck', y > 6);
    var max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max).toFixed(4) : 0) + ')';
    $$('.view.is-active [data-steps]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = (innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.3);
      el.style.setProperty('--p', Math.max(0.02, Math.min(1, p)).toFixed(3));
    });
  }
  window.addEventListener('scroll', function () {
    if (armOnScroll) arm();
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }, { passive: true });
  head.classList.toggle('is-stuck', window.scrollY > 6);

  /* Supply schedule: the row in focus drives the large image */
  $$('[data-sched]').forEach(function (block) {
    var imgs = $$('[data-sched-img]', block);
    var rows = $$('[data-sched-row]', block);
    function show(name) {
      imgs.forEach(function (i) { i.classList.toggle('is-on', i.getAttribute('data-sched-img') === name); });
      rows.forEach(function (r) { r.classList.toggle('is-on', r.getAttribute('data-sched-row') === name); });
    }
    rows.forEach(function (r) {
      var name = r.getAttribute('data-sched-row');
      r.addEventListener('pointerenter', function () { show(name); });
      r.addEventListener('focus', function () { show(name); });
    });
  });

  /* Services: highlight the category in view */
  if (subnav && io) {
    var subLinks = $$('[data-sub]', subnav);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var name = en.target.getAttribute('data-anchor');
        subLinks.forEach(function (a) {
          var on = a.getAttribute('data-sub') === name;
          a.classList.toggle('is-on', on);
          if (on && a.parentNode.scrollWidth > a.parentNode.clientWidth) {
            a.parentNode.scrollTo({ left: a.offsetLeft - 24, behavior: calm() ? 'auto' : 'smooth' });
          }
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('[data-anchor]').forEach(function (el) { spy.observe(el); });
  }

  /* Hero K: the photographs pan gently inside the logo with the pointer */
  (function () {
    var kw = $('[data-kw]');
    var scope = $('.hero');
    if (!kw || !scope || calm() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function tick() {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      kw.style.setProperty('--px', cx.toFixed(3));
      kw.style.setProperty('--py', cy.toFixed(3));
      raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(tick) : null;
    }
    scope.addEventListener('pointermove', function (e) {
      var r = scope.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    scope.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    });
  })();

  /* ---------- Accordion ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.acc-q button') : null;
    if (!btn) return;
    var item = btn.closest('.acc-item');
    var open = !item.classList.contains('is-open');
    $$('.acc-item.is-open', btn.closest('.acc')).forEach(function (it) {
      it.classList.remove('is-open');
      $('.acc-q button', it).setAttribute('aria-expanded', 'false');
    });
    if (open) {
      item.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
    }
  });

  /* ---------- FAQ search and filter ---------- */
  (function () {
    var box = $('[data-faq]');
    if (!box) return;
    var input = $('[data-faq-q]');
    var chips = $$('[data-faq-group]');
    var count = $('[data-faq-count]');
    var empty = $('[data-faq-empty]');
    var groups = $$('.faq-group', box);
    var group = 'all';
    function apply() {
      var q = input.value.trim().toLowerCase();
      var total = 0;
      groups.forEach(function (g) {
        var shown = 0;
        var inGroup = group === 'all' || g.getAttribute('data-group') === group;
        $$('.acc-item', g).forEach(function (it) {
          var match = inGroup && (!q || it.textContent.toLowerCase().indexOf(q) !== -1);
          it.hidden = !match;
          if (match) shown++;
        });
        g.hidden = shown === 0;
        total += shown;
      });
      empty.hidden = total > 0;
      count.textContent = total === 1 ? '1 question' : total + ' questions';
    }
    input.addEventListener('input', apply);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        group = c.getAttribute('data-faq-group');
        chips.forEach(function (x) {
          var on = x === c;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', String(on));
        });
        apply();
      });
    });
    apply();
  })();

  /* ---------- Copy ---------- */
  function flash(btn, ok) {
    var label = $('[data-copy-label]', btn);
    if (label) {
      if (!btn.dataset.orig) btn.dataset.orig = label.textContent;
      label.textContent = ok ? 'Copied' : 'Selected. Press Ctrl+C or Cmd+C';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { label.textContent = btn.dataset.orig; }, 2400);
    } else {
      btn.classList.add('is-done');
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove('is-done'); }, 1600);
    }
  }
  function selectNode(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  function copy(text, btn, source) {
    function fail() {
      if (source) selectNode(source);
      flash(btn, false);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, true); }, fail);
    } else {
      fail();
    }
  }
  function particularsText(el) {
    return $$('div', el).map(function (row) {
      return $('dt', row).textContent.trim() + ': ' + $('dd', row).textContent.trim();
    }).join('\n');
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-copy],[data-copy-from]') : null;
    if (!btn) return;
    if (btn.hasAttribute('data-copy')) {
      copy(btn.getAttribute('data-copy'), btn, btn.previousElementSibling);
      return;
    }
    var src = $(btn.getAttribute('data-copy-from'));
    if (!src) return;
    copy(src.tagName === 'DL' ? particularsText(src) : src.textContent, btn, src);
  });

  /* ---------- Enquiry form ---------- */
  (function () {
    var form = $('[data-form]');
    if (!form) return;
    var done = $('[data-done]');
    var catSet = $('[data-cats]');
    var reqBox = $('#f-req');
    var placeholders = {
      'Supply quote': 'For example: 25 reams A4 80gsm, 10 HP 26A toner, 4 split ACs 1.5 ton, delivery to Islamabad by month end.',
      'Tender or BoQ': 'Tender reference, closing date and the items required. You can attach the document when you send this.',
      'Indenting (buyer)': 'Product, specification, quantity and where the goods need to arrive.',
      'Overseas manufacturer': 'Your company, your country and the products you want to place in Pakistan.'
    };
    function currentType() {
      var r = $('input[name="type"]:checked', form);
      return r ? r.value : 'Supply quote';
    }
    function syncType() {
      var t = currentType();
      catSet.hidden = t === 'Indenting (buyer)' || t === 'Overseas manufacturer';
      reqBox.placeholder = placeholders[t];
    }
    $$('input[name="type"]', form).forEach(function (r) { r.addEventListener('change', syncType); });
    syncType();

    presetEnquiry = function (sub) {
      var map = { indent: 'type-indent', principal: 'type-principal', tender: 'type-tender' };
      var el = map[sub] ? document.getElementById(map[sub]) : null;
      if (el) { el.checked = true; syncType(); }
    };

    function setError(input, msgEl, bad) {
      msgEl.hidden = !bad;
      if (input) {
        if (bad) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }
    function field(id) { return document.getElementById(id); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = field('f-name'), phone = field('f-phone'), email = field('f-email'), req = field('f-req');
      var badName = !name.value.trim();
      var badReach = !phone.value.trim() && !email.value.trim();
      var badReq = !req.value.trim();
      setError(name, field('e-name'), badName);
      setError(phone, field('e-reach'), badReach);
      if (badReach) email.setAttribute('aria-invalid', 'true'); else email.removeAttribute('aria-invalid');
      setError(req, field('e-req'), badReq);
      if (badName || badReach || badReq) {
        (badName ? name : badReach ? phone : req).focus();
        return;
      }

      var type = currentType();
      var cats = catSet.hidden ? [] : $$('input[name="cat"]:checked', form).map(function (c) { return c.value; });
      var lines = ['Enquiry for Khan & Khan Suppliers & Trade', 'Type: ' + type];
      if (cats.length) lines.push('Categories: ' + cats.join(', '));
      lines.push('Name: ' + name.value.trim());
      if (field('f-org').value.trim()) lines.push('Organisation: ' + field('f-org').value.trim());
      if (phone.value.trim()) lines.push('Phone: ' + phone.value.trim());
      if (email.value.trim()) lines.push('Email: ' + email.value.trim());
      lines.push('', 'Requirement:', req.value.trim());
      var text = lines.join('\n');

      $('[data-done-text]').textContent = text;
      $('[data-send-wa]').href = 'https://wa.me/923455935190?text=' + encodeURIComponent(text);
      $('[data-send-mail]').href = 'mailto:info@khankhansupplierstrade.com?subject=' +
        encodeURIComponent(type + ' enquiry from ' + name.value.trim()) + '&body=' + encodeURIComponent(text);
      form.hidden = true;
      done.hidden = false;
      $('[data-done-title]').focus({ preventScroll: true });
      var top = done.getBoundingClientRect().top + window.scrollY - head.offsetHeight - 24;
      jump(top, true);
    });
    ['f-name', 'f-phone', 'f-email', 'f-req'].forEach(function (id) {
      field(id).addEventListener('input', function () {
        if (id === 'f-name' && field(id).value.trim()) setError(field(id), field('e-name'), false);
        if (id === 'f-req' && field(id).value.trim()) setError(field(id), field('e-req'), false);
        if ((id === 'f-phone' || id === 'f-email') && field(id).value.trim()) {
          setError(field('f-phone'), field('e-reach'), false);
          field('f-email').removeAttribute('aria-invalid');
        }
      });
    });
    $('[data-edit]').addEventListener('click', function () {
      done.hidden = true;
      form.hidden = false;
      field('f-req').focus();
    });
  })();

  /* ---------- Footer wordmark fills its column exactly ---------- */
  var word = $('.foot-word');
  function fitWord() {
    if (!word) return;
    var range = document.createRange();
    range.selectNodeContents(word);
    var w = range.getBoundingClientRect().width;
    var box = word.clientWidth;
    if (!w || !box) return;
    var size = parseFloat(getComputedStyle(word).fontSize);
    word.style.fontSize = (size * box / w * 0.998).toFixed(2) + 'px';
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWord);
  fitWord();
  var resizeT;
  window.addEventListener('resize', function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(fitWord, 120);
  });

  /* ---------- Navigation: real pages on the live site ---------- */
  function initPages() {
    /* Opened from disk there is no web server to resolve /services, so point links at the files */
    if (location.protocol === 'file:') {
      $$('a[href]').forEach(function (a) {
        var m = a.getAttribute('href').match(/^(\.\/|services|indenting|company|faq|contact)(#.*)?$/);
        if (m) a.setAttribute('href', (m[1] === './' ? 'index' : m[1]) + '.html' + (m[2] || ''));
      });
    }

    function pageKey(pathname) { return pathname.replace(/\.html$/, '').replace(/\/index$/, '/'); }
    function internalUrl(a) {
      if (a.target && a.target !== '_self') return null;
      var url = new URL(a.href, location.href);
      if (!/^(https?|file):$/.test(url.protocol) || url.host !== location.host) return null;
      return url;
    }

    /* Fetch the next page as soon as a pointer or finger heads for its link */
    var fetched = {};
    function prefetch(e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || location.protocol === 'file:') return;
      var url = internalUrl(a);
      if (!url || pageKey(url.pathname) === pageKey(location.pathname) || fetched[url.pathname]) return;
      fetched[url.pathname] = true;
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = url.pathname;
      document.head.appendChild(link);
    }
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('touchstart', prefetch, { passive: true });

    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var url = internalUrl(a);
      if (!url) return;
      setMenu(false);
      if (pageKey(url.pathname) === pageKey(location.pathname)) {
        if (!url.hash) { e.preventDefault(); jump(0, true); }
        return;
      }
      if (calm() || !plate.animate) return;
      e.preventDefault();
      try { sessionStorage.setItem('kk-nav', '1'); } catch (err) { /* the next page simply skips its wipe */ }
      shutter.classList.add('is-on');
      var target = a.href;
      wipe('-100%', '0', 420).then(function () { location.href = target; });
      setTimeout(function () { shutter.classList.remove('is-on'); plate.getAnimations().forEach(function (x) { x.cancel(); }); }, 9000);
    });

    /* Returning with the Back button can restore this page mid-wipe from the browser's cache */
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      shutter.classList.remove('is-on');
      plate.getAnimations().forEach(function (x) { x.cancel(); });
      root.classList.remove('arriving');
    });

    function applyHash() {
      var h = location.hash.replace(/^#/, '');
      if (!h) return;
      presetEnquiry(h);
      if (h === 'credits') {
        var credits = $('#credits');
        if (credits) { credits.open = true; credits.scrollIntoView(); }
      }
    }
    applyHash();
    window.addEventListener('hashchange', applyHash);
  }

  /* ---------- Navigation: the one-file preview ---------- */
  function initPreview() {
    var views = {};
    $$('[data-view]').forEach(function (v) { views[v.getAttribute('data-view')] = v; });
    var titles = {
      home: 'Khan & Khan Suppliers & Trade',
      services: 'Services · Khan & Khan Suppliers & Trade',
      indenting: 'Indenting · Khan & Khan Suppliers & Trade',
      company: 'Company · Khan & Khan Suppliers & Trade',
      faq: 'FAQ · Khan & Khan Suppliers & Trade',
      contact: 'Request a Quote · Khan & Khan Suppliers & Trade'
    };
    var current = null;
    var positions = {};
    var viaClick = false;
    var wiping = false;

    function parse() {
      var h = location.hash.replace(/^#/, '');
      if (views[h]) return { view: h, key: h };
      var m = h.match(/^(services|contact)-([a-z]+)$/);
      if (m) return { view: m[1], sub: m[2], key: h };
      return { view: 'home', key: 'home' };
    }

    function anchorTop(name) {
      var el = $('[data-anchor="' + name + '"]');
      if (!el) return null;
      var offset = head.offsetHeight + (subnav && subnav.offsetParent ? subnav.offsetHeight : 0) + 20;
      return el.getBoundingClientRect().top + window.scrollY - offset;
    }

    function swap(route) {
      Object.keys(views).forEach(function (k) { views[k].classList.toggle('is-active', k === route.view); });
      $$('[data-nav]').forEach(function (a) {
        var on = a.getAttribute('data-nav') === route.view;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      document.title = titles[route.view] || titles.home;
      root.setAttribute('data-page', route.view);
      disarm();
    }

    function applySub(route) {
      if (route.view === 'contact' && route.sub) presetEnquiry(route.sub);
    }

    function place(route, y) {
      if (route.view === 'services' && route.sub) {
        var top = anchorTop(route.sub);
        if (top !== null) { jump(top, false); return; }
      }
      jump(y || 0, false);
    }

    function focusHeading(view) {
      var h = $('h1', views[view]);
      if (h) h.focus({ preventScroll: true });
    }

    function go(route, y) {
      if (current && route.view === current.view) {
        current = route;
        applySub(route);
        if (route.view === 'services' && route.sub) {
          var top = anchorTop(route.sub);
          if (top !== null) jump(top, true);
        } else if (viaClick) {
          jump(0, true);
        }
        return;
      }
      if (!current || calm() || !plate.animate) {
        var first = !current;
        swap(route); place(route, y); applySub(route);
        current = route;
        if (!first) focusHeading(route.view);
        return;
      }
      if (wiping) return;
      wiping = true;
      setMenu(false);
      root.style.setProperty('--enter', '.28s');
      root.classList.add('routed');
      shutter.classList.add('is-on');
      wipe('-100%', '0', 440).then(function () {
        var latest = parse();
        swap(latest); place(latest, y); applySub(latest);
        current = latest;
        focusHeading(latest.view);
        return wipe('0', '100%', 560);
      }).then(function () {
        shutter.classList.remove('is-on');
        wiping = false;
        var again = parse();
        if (again.key !== current.key) go(again, 0);
      });
    }

    window.addEventListener('hashchange', function () {
      if (current) positions[current.key] = window.scrollY;
      var route = parse();
      var y = viaClick ? 0 : (positions[route.key] || 0);
      go(route, y);
      viaClick = false;
    });

    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      if (a.hasAttribute('data-skip')) {
        e.preventDefault();
        if (current) focusHeading(current.view);
        return;
      }
      viaClick = true;
      setMenu(false);
      var target = a.getAttribute('href');
      var sameHash = target === location.hash || (!location.hash && target === '#home');
      if (sameHash) {
        var route = parse();
        go(route, 0);
        viaClick = false;
      }
    }, true);

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    go(parse(), 0);
  }

  if (MULTI) initPages(); else initPreview();
})();
