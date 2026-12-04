// Small enhancements only. Every page works without this file.
(function () {
  // Copy buttons: <button class="copy" data-copy="text">
  document.querySelectorAll('.copy[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var label = btn.textContent;
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = label; }, 1600); };
      var fallback = function () {
        var addr = btn.parentElement.querySelector('.addr');
        if (!addr) return;
        var range = document.createRange(); range.selectNodeContents(addr);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        btn.textContent = 'Selected';
        setTimeout(function () { btn.textContent = label; }, 1600);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else { fallback(); }
      } catch (e) { fallback(); }
    });
  });

  // Only one reel plays at a time.
  var videos = Array.prototype.slice.call(document.querySelectorAll('video'));
  videos.forEach(function (v) {
    v.addEventListener('play', function () {
      videos.forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
    });
  });

  // Footer year
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();

// Photo viewer for the Photography page
(function () {
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  if (!shots.length) return;
  var dlg = document.getElementById('lightbox');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'lightbox'; dlg.id = 'lightbox'; dlg.setAttribute('aria-label', 'Photo viewer');
    dlg.innerHTML = '<figure><img id="lb-img" alt=""><figcaption id="lb-cap"></figcaption></figure>' +
      '<div class="lb-controls"><button type="button" id="lb-prev" aria-label="Previous photo">&larr;</button>' +
      '<button type="button" id="lb-close" aria-label="Close">Close</button>' +
      '<button type="button" id="lb-next" aria-label="Next photo">&rarr;</button></div>';
    document.body.appendChild(dlg);
  }
  if (typeof dlg.showModal !== 'function') return; // without <dialog>, photos simply stay inline
  var img = document.getElementById('lb-img'), cap = document.getElementById('lb-cap');
  var set = shots, i = 0;
  function show(n) {
    i = (n + set.length) % set.length;
    var src = set[i].querySelector('img');
    var fc = set[i].parentElement.querySelector('figcaption');
    img.src = src.getAttribute('src'); img.alt = src.alt;
    cap.textContent = fc ? fc.textContent : '';
  }
  shots.forEach(function (b) {
    b.addEventListener('click', function () {
      // On project pages, step through that project's photos only; on the gallery, through all of them.
      var group = b.closest('.case-photos');
      set = group ? Array.prototype.slice.call(group.querySelectorAll('.shot')) : shots.filter(function (x) { return !x.closest('.case-photos'); });
      show(set.indexOf(b)); dlg.showModal();
    });
  });
  document.getElementById('lb-prev').addEventListener('click', function () { show(i - 1); });
  document.getElementById('lb-next').addEventListener('click', function () { show(i + 1); });
  document.getElementById('lb-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  // Swipe between photos on touch screens.
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
  }, { passive: true });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
})();

// Homepage phone: a reel feed you scroll like a real phone. The reel in view plays; the others pause.
(function () {
  var feed = document.querySelector('.reel-feed');
  if (!feed) return;
  var slides = Array.prototype.slice.call(feed.querySelectorAll('.reel-slide'));
  var vids = slides.map(function (s) { return s.querySelector('video'); });
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.phone-tabs button'));
  var soundBtn = document.querySelector('.reel-sound');
  var cur = 0, onScreen = false, sound = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setTabs(n) {
    tabs.forEach(function (t, k) { var on = k === n; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function sync() {
    vids.forEach(function (v, k) {
      if (k === cur && onScreen && !reduce) {
        if (v.preload !== 'auto') v.preload = 'auto';
        v.muted = !sound;
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      } else { v.pause(); }
    });
    var next = vids[cur + 1]; if (next && next.preload === 'none') next.preload = 'metadata';
  }
  function go(n) { feed.scrollTo({ top: n * feed.clientHeight, behavior: reduce ? 'auto' : 'smooth' }); }
  if ('IntersectionObserver' in window) {
    var slideIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { cur = slides.indexOf(e.target); setTabs(cur); sync(); }
      });
    }, { root: feed, threshold: 0.6 });
    slides.forEach(function (s) { slideIO.observe(s); });
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(feed);
  }
  tabs.forEach(function (t, k) { t.addEventListener('click', function () { go(k); }); });
  // Mouse wheel / trackpad: one flick = one reel, like a phone. At either end, the page scrolls as normal.
  var acc = 0, lock = 0;
  feed.addEventListener('wheel', function (e) {
    var dir = e.deltaY > 0 ? 1 : -1;
    var target = cur + dir;
    if (target < 0 || target >= slides.length) return;
    e.preventDefault();
    if (Date.now() < lock) return;
    acc += e.deltaY;
    if (Math.abs(acc) > 25) { acc = 0; lock = Date.now() + 650; cur = target; setTabs(cur); go(cur); }
  }, { passive: false });
  feed.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(Math.min(cur + 1, slides.length - 1)); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(Math.max(cur - 1, 0)); }
  });
  function toggleSound() {
    sound = !sound;
    soundBtn.setAttribute('aria-pressed', sound ? 'true' : 'false');
    soundBtn.textContent = sound ? 'Sound on' : 'Tap for sound';
    sync();
  }
  soundBtn.addEventListener('click', toggleSound);
  // Tapping a reel pauses/plays it, like the apps
  feed.addEventListener('click', function () {
    var v = vids[cur]; if (!v) return;
    if (v.paused) { reduce = false; onScreen = true; sync(); } else v.pause();
  });
})();

// Homepage camera: photo slideshow on the screen.
(function () {
  var screen = document.querySelector('.cam-screen');
  if (!screen) return;
  var imgs = Array.prototype.slice.call(screen.querySelectorAll('img'));
  var setEl = document.getElementById('cam-set'), countEl = document.getElementById('cam-count');
  var playBtn = document.getElementById('cam-play');
  var i = 0, timer = null, visible = true;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var playing = !reduce;
  function show(n) {
    imgs[i].classList.remove('on');
    i = (n + imgs.length) % imgs.length;
    var img = imgs[i];
    img.loading = 'eager';
    img.classList.add('on');
    imgs[(i + 1) % imgs.length].loading = 'eager';   // warm up the next one
    setEl.textContent = img.getAttribute('data-set');
    countEl.textContent = (i + 1) + '/' + imgs.length;
  }
  function tick() { show(i + 1); }
  function sync() {
    clearInterval(timer); timer = null;
    if (playing && visible) timer = setInterval(tick, 3500);
    playBtn.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
  }
  document.getElementById('cam-prev').addEventListener('click', function () { show(i - 1); sync(); });
  document.getElementById('cam-next').addEventListener('click', function () { show(i + 1); sync(); });
  playBtn.addEventListener('click', function () { playing = !playing; sync(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }).observe(screen);
  }
  sync();
})();

// One calm fade-in for sections and project rows (once each).
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = document.querySelectorAll('.sec-head, .feature > *, .proj-group, .tl-group, .about > *, .tools, .cert-shots, .side, .lens > *, .photo-grid, .contact-in > *');
  var vh = window.innerHeight;
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.forEach(function (el) {
    if (el.getBoundingClientRect().top < vh) return;   // already on screen: leave it alone
    el.classList.add('fade'); io.observe(el);
  });
})();

// Highlight the section you're reading in the top menu.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.top nav a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var map = {};
  links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) map[s.id] = a; });
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
      var a = map[e.target.id]; if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
})();

// Opening a link to a project (e.g. #brazil) opens that project's details.
(function () {
  function openFromHash() {
    var id = location.hash.slice(1); if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView({ block: 'start' }); }
  }
  window.addEventListener('hashchange', openFromHash); openFromHash();
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var el = document.getElementById(a.getAttribute('href').slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
  });
})();

// Camera "zoom into the lens": the camera screen grows to fill the window, then the gallery opens with an iris reveal.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Gallery side: finish the reveal
  var root = document.documentElement;
  if (root.classList.contains('lens-in')) {
    var done = function () { root.classList.remove('lens-in'); };
    document.body.addEventListener('animationend', done, { once: true });
    setTimeout(done, 1400);
  }
  window.addEventListener('pageshow', function () {
    var o = document.querySelector('.lens-zoom'); if (o) o.remove();
    var cam = document.querySelector('.camera'); if (cam) cam.style.transform = '';
  });
  // Homepage side: start the zoom
  var screen = document.querySelector('.cam-screen');
  if (!screen || reduce || !Element.prototype.animate) return;
  var links = Array.prototype.slice.call(document.querySelectorAll('.lens-copy a[href="gallery.html"], a.cam-screen'));
  links.forEach(function (a) {
    a.addEventListener('mouseenter', function () {
      if (document.querySelector('link[data-pre]')) return;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'gallery.html'; l.setAttribute('data-pre', ''); document.head.appendChild(l);
    });
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      var href = a.getAttribute('href');
      var r = screen.getBoundingClientRect();
      var img = screen.querySelector('img.on') || screen.querySelector('img');
      var o = document.createElement('div');
      o.className = 'lens-zoom';
      o.style.cssText = 'position:fixed;z-index:9999;background:#000;overflow:hidden;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:4px;';
      if (img) { var c = img.cloneNode(); c.removeAttribute('class'); c.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;'; o.appendChild(c); }
      document.body.appendChild(o);
      var W = window.innerWidth, H = window.innerHeight;
      var cam = document.querySelector('.camera');
      if (cam) cam.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', opacity: .6 }], { duration: 700, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
      var anim = o.animate([
        { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '4px' },
        { left: '0px', top: '0px', width: W + 'px', height: H + 'px', borderRadius: '0px' }
      ], { duration: 700, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
      o.firstChild && o.firstChild.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1)', offset: .6 }, { filter: 'brightness(0)' }], { duration: 760, fill: 'forwards' });
      try { sessionStorage.setItem('lensIn', '1'); } catch (err) {}
      anim.onfinish = function () { location.href = href; };
    });
  });
})();
