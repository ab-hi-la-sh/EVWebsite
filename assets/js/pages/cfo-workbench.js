/* CFO Workbench microsite: sticky menu offset, in-page anchors, scenario tabs, access form, reveals. */
(function(){
  var root = document.querySelector('.cw');
  if (!root) return;

  /* The site header is sticky; park the section menu directly beneath it. */
  var siteNav = document.querySelector('.hp-nav');
  function navH(){ return siteNav && getComputedStyle(siteNav).position !== 'static' ? siteNav.offsetHeight : 0; }
  function setNavH(){ root.style.setProperty('--cw-navh', navH() + 'px'); }
  setNavH();
  window.addEventListener('resize', setNavH);

  /* Anchor jumps land below the sticky section menu. */
  var sub = root.querySelector('.cw-sub');
  root.addEventListener('click', function(e){
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    var offset = navH() + (sub ? sub.offsetHeight : 0) + 8;
    var top = a.getAttribute('href') === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  /* Floating on-page rail: the inline pills stay at the top of the page; once they
     scroll away, a copy follows the reader (side rail on wide screens, bottom bar
     otherwise) and highlights the section in view. Scroll back up and it tucks away. */
  var jump = root.querySelector('.cw-jump');
  if (jump) (function(){   // own scope: keeps the minifier from colliding hoisted names
    var rail = document.createElement('nav');
    rail.className = 'cw-rail';
    rail.setAttribute('aria-label', 'Jump to section');
    rail.innerHTML = jump.innerHTML;
    root.appendChild(rail);
    var railLinks = [].slice.call(rail.querySelectorAll('a'));
    var targets = railLinks.map(function(a){ return document.querySelector(a.getAttribute('href')); });
    var subBar = root.querySelector('.cw-sub');
    function railUpdate(){
      var bar = navH() + (subBar ? subBar.offsetHeight : 0);
      var show = jump.getBoundingClientRect().bottom < bar;
      rail.classList.toggle('is-on', show);
      rail.setAttribute('aria-hidden', show ? 'false' : 'true');
      railLinks.forEach(function(a){ a.tabIndex = show ? 0 : -1; });
      var line = bar + window.innerHeight * 0.3, cur = -1;
      targets.forEach(function(t, i){ if (t && t.getBoundingClientRect().top <= line) cur = i; });
      railLinks.forEach(function(a, i){
        var on = i === cur;
        a.classList.toggle('is-active', on);
        if (on && rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: a.offsetLeft - 40, behavior: 'smooth' });
      });
    }
    var rTick = false;
    window.addEventListener('scroll', function(){ if (!rTick){ rTick = true; requestAnimationFrame(function(){ railUpdate(); rTick = false; }); } }, { passive: true });
    window.addEventListener('resize', railUpdate);
    railUpdate();
  })();

  /* Monthly cycle: step around the ring; hover or focus a stage to hold it. */
  var orbit = root.querySelector('[data-cw-cycle]');
  if (orbit) (function(){   // own scope: keeps the minifier from colliding hoisted names
    var stepsEl = [].slice.call(orbit.querySelectorAll('[data-step]'));
    var nodesEl = [].slice.call(orbit.querySelectorAll('[data-node]'));
    var run = orbit.querySelector('.cw-orbit__run');
    var active = 1, deg = 0, timer = null, held = false;
    function setStep(n){
      var diff = ((n - active) % 6 + 6) % 6;
      if (diff > 3) diff -= 6;           // take the short way round
      deg += diff * 60; active = n;
      run.style.transform = 'rotate(' + deg + 'deg)';
      stepsEl.forEach(function(el){ el.classList.toggle('is-active', +el.getAttribute('data-step') === n); });
      nodesEl.forEach(function(el){ el.classList.toggle('is-active', +el.getAttribute('data-node') === n); });
    }
    setStep(1);
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function start(){ if (reduce || timer) return; timer = setInterval(function(){ if (!held) setStep(active % 6 + 1); }, 3200); }
    function stop(){ clearInterval(timer); timer = null; }
    stepsEl.forEach(function(el){
      el.tabIndex = 0;
      el.addEventListener('mouseenter', function(){ held = true; setStep(+el.getAttribute('data-step')); });
      el.addEventListener('focus', function(){ held = true; setStep(+el.getAttribute('data-step')); });
      el.addEventListener('mouseleave', function(){ held = false; });
      el.addEventListener('blur', function(){ held = false; });
    });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(en){ en.forEach(function(e){ e.isIntersecting ? start() : stop(); }); }, { threshold: 0.25 }).observe(orbit);
    } else { start(); }
  })();

  /* Academy: load lessons into the featured player; chapters seek and follow playback. */
  var acadData = document.getElementById('cw-academy-data');
  if (acadData) (function(){   // own scope: keeps the minifier from colliding hoisted names
    var lessons = JSON.parse(acadData.textContent);
    var video = document.getElementById('cw-video');
    var P = function(k){ return root.querySelector('[data-p="' + k + '"]'); };
    var cards = [].slice.call(root.querySelectorAll('.cw-lesson'));
    var cur = 0;
    function fmt(t){ return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
    function renderChapters(l){
      P('chapters').innerHTML = l.chapters.map(function(c){
        return '<li><button type="button" data-t="' + c[0] + '"><span class="cw-chapters__t">' + fmt(c[0]) + '</span>' + c[1].replace(/</g, '&lt;') + '</button></li>';
      }).join('');
    }
    function load(i, play){
      cur = i; var l = lessons[i];
      video.pause(); video.poster = l.poster; video.src = l.src; video.setAttribute('aria-label', l.title);
      P('n').textContent = 'Lesson ' + l.id; P('dur').textContent = fmt(l.duration);
      P('title').textContent = l.title; P('desc').textContent = l.desc;
      P('guide').href = l.guide; P('guidemeta').textContent = l.guideMeta;
      renderChapters(l);
      P('prev').disabled = i === 0; P('next').disabled = i === lessons.length - 1;
      cards.forEach(function(c){ c.classList.toggle('is-current', +c.getAttribute('data-lesson') === i); });
      if (play){ var pr = video.play(); if (pr && pr.catch) pr.catch(function(){}); }
    }
    function toPlayer(){
      var y = document.getElementById('player').getBoundingClientRect().top + window.scrollY - navH() - 70;
      window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    cards.forEach(function(c){
      c.querySelector('.cw-lesson__main').addEventListener('click', function(e){
        e.preventDefault(); e.stopPropagation();
        load(+c.getAttribute('data-lesson'), true); toPlayer();
        history.replaceState(null, '', '#lesson-' + lessons[cur].id);
      });
    });
    P('chapters').addEventListener('click', function(e){
      var b = e.target.closest('button[data-t]'); if (!b) return;
      var go = function(){ video.currentTime = +b.getAttribute('data-t'); var pr = video.play(); if (pr && pr.catch) pr.catch(function(){}); };
      if (video.readyState >= 1) go(); else { video.addEventListener('loadedmetadata', go, { once: true }); video.load(); }
    });
    P('prev').addEventListener('click', function(){ if (cur > 0){ load(cur - 1, true); history.replaceState(null, '', '#lesson-' + lessons[cur].id); } });
    P('next').addEventListener('click', function(){ if (cur < lessons.length - 1){ load(cur + 1, true); history.replaceState(null, '', '#lesson-' + lessons[cur].id); } });
    video.addEventListener('timeupdate', function(){
      var t = video.currentTime, btns = [].slice.call(P('chapters').querySelectorAll('button')), on = -1;
      btns.forEach(function(b, i){ if (+b.getAttribute('data-t') <= t + 0.25) on = i; });
      btns.forEach(function(b, i){ b.classList.toggle('is-on', i === on); });
    });
    var m = location.hash.match(/^#lesson-(\d\d)$/);
    var start = 0;
    if (m) lessons.forEach(function(l, i){ if (l.id === m[1]) start = i; });
    load(start, false);
    if (m) setTimeout(toPlayer, 60);
  })();

  /* Scenario library tabs (arrow keys move between categories). */
  [].slice.call(root.querySelectorAll('[data-cw-tabs]')).forEach(function(lib){
    var tabs = [].slice.call(lib.querySelectorAll('[data-cw-tab]'));
    var panels = [].slice.call(lib.querySelectorAll('[data-cw-panel]'));
    function select(i, focus){
      tabs.forEach(function(t, j){
        var on = j === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach(function(p, j){ p.classList.toggle('is-active', j === i); });
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ select(i); });
      t.addEventListener('keydown', function(e){
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select((i + d + tabs.length) % tabs.length, true);
      });
    });
  });

  /* Forms (early access + sample books). DRAFT: no form backend is connected yet, so
     they validate and say plainly that nothing was sent. Wire to HubSpot before launch. */
  [].slice.call(root.querySelectorAll('[data-cw-form]')).forEach(function(form){
    var msg = form.querySelector('.cw-form__msg');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var bad = null;
      [].slice.call(form.querySelectorAll('input:not([type=hidden]), textarea')).forEach(function(inp){
        var ok = inp.checkValidity();
        inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) bad = inp;
      });
      if (bad){ msg.textContent = 'Please complete the highlighted fields.'; msg.classList.add('is-error'); bad.focus(); return; }
      msg.classList.remove('is-error');
      msg.textContent = 'This form is not connected yet, so nothing was sent.';
    });
  });

  /* Video player: any [data-cw-play] opens the lesson in an accessible modal at a chapter. */
  (function(){
    var dataEl = document.getElementById('cw-lessons-data');
    var dlg = document.getElementById('cw-modal');
    if (!dataEl || !dlg || typeof dlg.showModal !== 'function') return;
    var lessons = JSON.parse(dataEl.textContent);
    var v = dlg.querySelector('video'), title = dlg.querySelector('.cw-modal__t'), acad = dlg.querySelector('[data-modal-acad]');
    var opener = null;
    var open = function(id, t, from){
      var l = lessons[id]; if (!l) return;
      opener = from;
      title.textContent = 'Lesson ' + id + ' · ' + l.title;
      acad.href = '/triplets/cfo-workbench/academy/#lesson-' + id;
      v.poster = l.poster; v.src = l.src;
      v.setAttribute('aria-label', 'Lesson ' + id + ': ' + l.title);
      dlg.showModal();
      var go = function(){ try { v.currentTime = t || 0; } catch (err) {} var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); };
      if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
      v.load();
    };
    var close = function(){ v.pause(); v.removeAttribute('src'); v.load(); if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', function(){ v.pause(); if (opener) opener.focus(); });
    dlg.querySelector('[data-modal-close]').addEventListener('click', close);
    dlg.addEventListener('click', function(e){ if (e.target === dlg) close(); });
    root.addEventListener('click', function(e){
      var b = e.target.closest('[data-cw-play]'); if (!b) return;
      e.preventDefault();
      open(b.getAttribute('data-vid'), +b.getAttribute('data-t') || 0, b);
    });
  })();

  /* Delayed-grant example: choosing a response updates the February result and the chart. */
  [].slice.call(root.querySelectorAll('[data-cw-delay]')).forEach(function(box){
    var D = JSON.parse(box.querySelector('.cw-delay__data').textContent);
    var btns = [].slice.call(box.querySelectorAll('[role=radio]'));
    var Q = function(k){ return box.querySelector('[data-d="' + k + '"]'); };
    var money = function(n){ return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US'); };
    var signed = function(n){ return (n < 0 ? '−$' : '+$') + Math.abs(n).toLocaleString('en-US'); };
    var lo = -40000, hi = 120000, pct = function(n){ return (n - lo) / (hi - lo) * 100; };
    var zero = pct(0);
    var bars = Q('bars');
    var drawBars = function(o){
      bars.innerHTML = '<span class="cw-dbar__zero" style="bottom:' + zero + '%"></span>' + D.months.map(function(m, i){
        var col = function(v, cls){ var top = Math.max(pct(v), zero), bot = Math.min(pct(v), zero); return '<i class="' + cls + (v < 0 ? ' is-neg' : '') + '" style="bottom:' + bot + '%;height:' + (top - bot) + '%"></i>'; };
        return '<span class="cw-dbar__m">' + col(D.delayed[i], 'd') + col(o.months[i], 'r') + '<em>' + m + '</em><b>' + money(o.months[i]) + '</b></span>';
      }).join('') + '<span class="cw-dbar__key"><span class="d">Payment delayed</span><span class="r">With this response</span></span>';
    };
    var pick = function(key, focus){
      var o = D.options[key], feb = o.months[2], diff = feb - D.delayed[2];
      btns.forEach(function(b){ var on = b.getAttribute('data-opt') === key; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      Q('feb').textContent = money(feb);
      Q('feb').classList.toggle('is-neg', feb < 0);
      Q('diff').textContent = signed(diff) + ' compared with the delay alone, which leaves February at ' + money(D.delayed[2]);
      Q('status').innerHTML = feb < 0 ? '<span class="cw-st cw-st--no">February is still ' + money(-feb).replace('−','') + ' short</span>' : '<span class="cw-st cw-st--ok">No shortfall in February</span>';
      Q('changes').innerHTML = o.changes.map(function(c){ return '<li>' + c + '</li>'; }).join('');
      Q('perm').textContent = o.perm;
      Q('watch').textContent = o.watch;
      drawBars(o);
    };
    btns.forEach(function(b, i){
      b.addEventListener('click', function(){ pick(b.getAttribute('data-opt')); });
      b.addEventListener('keydown', function(e){
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return; e.preventDefault();
        pick(btns[(i + d + btns.length) % btns.length].getAttribute('data-opt'), true);
      });
    });
    pick('a');
  });

  /* Gentle reveal for major blocks. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
    var els = [].slice.call(root.querySelectorAll('.cw-sec .np-h2, .cw-sec .cw-display, .cw-framed, .cw-personas, .cw-orbit, .cw-means, .cw-shot, .cw-arch, .cw-pillars, .cw-priv, .cw-int, .cw-delay, .cw-gov, .cw-vrow, .cw-stages, .cw-cost, .cw-tablewrap, .cw-lib, .cw-opts, .cw-life, .cw-flow, .cw-pack, .cw-start, .cw-roles, .cw-trust, .cw-stats__grid, .cw-explore'));
    els.forEach(function(el){ if (!el.closest('.cw-hero, .cw-phead')) el.setAttribute('data-cw-reveal', ''); });
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function(el){ if (el.hasAttribute('data-cw-reveal')) io.observe(el); });
  }
})();
