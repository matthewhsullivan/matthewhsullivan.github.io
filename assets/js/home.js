// Test layout (preview.html): story dialogs, résumé viewer, skills explorer, entrance animation.
(function () {
  var supports = typeof HTMLDialogElement === 'function';

  // ---- Story dialogs: "Full story" links open the project in a dialog; #id in the URL opens it too.
  function storyFor(id) { return document.getElementById('story-' + id); }
  var lastFocus = null;
  function openStory(id, push) {
    var d = storyFor(id);
    if (!d || !supports) return false;
    document.querySelectorAll('dialog.story[open]').forEach(function (o) { o.close(); });
    lastFocus = document.activeElement;
    d.showModal();
    var body = d.querySelector('.story-body'); if (body) body.scrollTop = 0;
    if (push) history.replaceState(null, '', '#' + id);
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-story]');
    if (!a) return;
    if (openStory(a.getAttribute('data-story'), true)) e.preventDefault();
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('dialog.story a[href^="#"]:not([data-story])');
    if (a) { var d = a.closest('dialog'); if (d && d.open) d.close(); }
  });
  document.querySelectorAll('dialog.story').forEach(function (d) {
    d.querySelector('.story-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () {
      if (location.hash && storyFor(location.hash.slice(1)) === d) history.replaceState(null, '', location.pathname + location.search);
      d.querySelectorAll('video').forEach(function (v) { v.pause(); });
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    });
  });
  function fromHash() {
    var id = location.hash.slice(1);
    if (id && storyFor(id)) {
      openStory(id, false);
      var c = document.getElementById(id);
      if (c) c.scrollIntoView({ block: 'center' });
    }
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  // ---- Résumé viewer on larger screens; phones just open the PDF.
  var rd = document.getElementById('resume');
  document.querySelectorAll('[data-resume]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!rd || !supports || window.matchMedia('(max-width: 760px)').matches) return;
      e.preventDefault();
      var f = rd.querySelector('iframe');
      if (!f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-src'));
      lastFocus = a; rd.showModal();
    });
  });

  // ---- Skills explorer
  var list = document.querySelector('.sk-list');
  if (list) {
    var items = Array.prototype.slice.call(list.querySelectorAll('li'));
    var k = document.getElementById('sk-k'), n = document.getElementById('sk-n'), w = document.getElementById('sk-w'), l = document.getElementById('sk-l');
    var count = document.getElementById('sk-count');
    function pick(b) {
      list.querySelectorAll('.sk.on').forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      k.textContent = 'Where I used it · ' + b.getAttribute('data-k');
      n.textContent = b.textContent;
      w.innerHTML = b.getAttribute('data-where');
      var id = b.getAttribute('data-link');
      if (id) {
        l.hidden = false; l.setAttribute('href', '#' + id);
        if (document.getElementById('story-' + id)) l.setAttribute('data-story', id); else l.removeAttribute('data-story');
        l.innerHTML = b.getAttribute('data-ll') + ' &rarr;';
      } else { l.hidden = true; }
    }
    list.addEventListener('click', function (e) { var b = e.target.closest('.sk'); if (b) pick(b); });
    document.querySelectorAll('.sk-tabs button').forEach(function (t) {
      t.addEventListener('click', function () {
        document.querySelectorAll('.sk-tabs button').forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-pressed', 'false'); });
        t.classList.add('on'); t.setAttribute('aria-pressed', 'true');
        var c = t.getAttribute('data-cat'), shown = 0, first = null;
        items.forEach(function (li) {
          var on = c === 'all' || li.getAttribute('data-cat') === c;
          li.hidden = !on;
          if (on) { shown++; if (!first) first = li.querySelector('.sk'); }
        });
        count.textContent = shown + (shown === 1 ? ' skill' : ' skills');
        var cur = list.querySelector('.sk.on');
        if (first && (!cur || cur.closest('li').hidden)) pick(first);
      });
    });
  }

  // ---- Highlight the section you're in
  var links = Array.prototype.slice.call(document.querySelectorAll('.top nav a[href^="#"]'));
  if ('IntersectionObserver' in window && links.length) {
    var map = {};
    links.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) map[s.id] = a; });
    var spy = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('on'); });
        var a = map[e.target.id]; if (!a) return; a.classList.add('on');
        var nv = a.closest('nav'); if (nv && nv.scrollWidth > nv.clientWidth) nv.scrollTo({ left: a.getBoundingClientRect().left - nv.getBoundingClientRect().left + nv.scrollLeft - 24, behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  // ---- Entrance: cards rise in, staggered by row
  var rv = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rv.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (en) {
    var batch = en.filter(function (e) { return e.isIntersecting; });
    batch.forEach(function (e, i) {
      e.target.style.setProperty('--d', (i * 0.08) + 's');
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  rv.forEach(function (el) { io.observe(el); });
})();
