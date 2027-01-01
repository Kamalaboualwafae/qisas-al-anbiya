(function () {
  var D = window.DATA;
  var listEl = document.getElementById('list');
  var detailEl = document.getElementById('detail');
  var aboutEl = document.getElementById('about');
  var qEl = document.getElementById('q');
  var byId = {};
  D.prophets.forEach(function (p) { byId[p.id] = p; });
  var current = null;

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return '٠١٢٣٤٥٦٧٨٩'[+d];
    });
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function ref(key) {
    var parts = key.split(':');
    var s = D.surahs[parts[0]];
    var name = s ? s.name : 'سورة ' + parts[0];
    return name + ' ' + ar(parts[1]);
  }
  function verseCount(p) {
    var set = {};
    p.sections.forEach(function (s) { s.v.forEach(function (k) { set[k] = 1; }); });
    return Object.keys(set).length;
  }

  /* ---------------- list ---------------- */
  function tileHTML(p) {
    return '<button class="tile" data-id="' + p.id + '">' +
      '<span class="ord">' + ar(p.order) + '</span>' +
      '<div class="nm">' + esc(p.name) + '</div>' +
      '<div class="tg">' + esc(p.tag) + '</div>' +
      '<div class="ft"><span>' + esc(p.place) + '</span><span>' + ar(verseCount(p)) + ' آية</span></div>' +
      '</button>';
  }
  function renderList(filter) {
    var f = (filter || '').trim();
    var html = '';
    var shown = 0;
    D.eras.forEach(function (era) {
      var items = era.ids.map(function (id) { return byId[id]; }).filter(function (p) {
        if (!f) return true;
        return (p.name + ' ' + p.tag + ' ' + p.place + ' ' + p.era).indexOf(f) >= 0;
      });
      if (!items.length) return;
      shown += items.length;
      html += '<div class="era"><span class="ln"></span><h2>' + esc(era.name) + '</h2><span class="cnt">' +
        ar(items.length) + '</span><span class="ln"></span></div><div class="grid">' +
        items.map(tileHTML).join('') + '</div>';
    });
    if (!shown) html = '<div class="empty">ما لقيتش نبي بهذا الاسم</div>';
    listEl.innerHTML = html;
  }
  listEl.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.tile') : null;
    if (t) open(t.getAttribute('data-id'));
  });
  qEl.addEventListener('input', function () { renderList(qEl.value); });

  /* ---------------- detail ---------------- */
  function detailHTML(p) {
    var idx = D.prophets.indexOf(p);
    var prev = D.prophets[idx - 1];
    var next = D.prophets[idx + 1];
    var h = '';
    h += '<div class="dbar"><button class="bk" id="backBtn">← رجوع</button>' +
      '<div class="ttl">' + esc(p.name) + ' <span class="pos">· ' + ar(p.order) + ' / ' + ar(D.prophets.length) + '</span></div></div>';
    h += '<div class="hero">' +
      '<svg class="star" viewBox="0 0 48 48" width="76" height="76"><g fill="none" stroke="#BC9857" stroke-width="1"><rect x="9" y="9" width="30" height="30"/><rect x="9" y="9" width="30" height="30" transform="rotate(45 24 24)"/><circle cx="24" cy="24" r="4"/></g></svg>' +
      '<h2>' + esc(p.name) + '</h2>' +
      '<div class="byline">' +
        '<div class="pav">' + ar(p.order) + '</div>' +
        '<div class="bl"><b>' + esc(p.tag) + '</b><span>' + ar(p.order) + ' من ' + ar(D.prophets.length) +
          ' · ' + ar(verseCount(p)) + ' آية</span></div>' +
        '<button class="pill play" id="listenBtn" type="button">' +
          '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>' +
          '<span>اسمع</span></button>' +
        '<button class="pill" id="jumpBtn">القصة ↓</button>' +
      '</div>' +
      '<div class="chips"><span class="chip">' + esc(p.place) + '</span><span class="chip">' + esc(p.era) + '</span></div>' +
      '</div>';
    h += '<p class="summary">' + esc(p.summary) + '</p>';

    p.sections.forEach(function (s) {
      h += '<article class="sec"><h3>' + esc(s.h) + '</h3><p>' + esc(s.p) + '</p><div class="verses">';
      s.v.forEach(function (k) {
        h += '<figure class="verse" data-k="' + k + '"><blockquote>' + esc(D.verses[k] || '') + '</blockquote>' +
          '<figcaption><span class="vref">' + ref(k) + '</span>' +
          '<span class="vwho">مشاري العفاسي</span>' +
          '<button class="vf-play" type="button" data-k="' + k + '" aria-label="سماع الآية">' +
          '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg></button>' +
          '</figcaption></figure>';
      });
      h += '</div></article>';
    });

    (p.hadith || []).forEach(function (hd) {
      h += '<div class="card hadith"><h4>من السنة</h4><div class="txt">' + esc(hd.text) +
        '</div><div class="ref">' + esc(hd.book) + ' · حديث ' + esc(hd.num) + '</div></div>';
    });
    if (p.notes && p.notes.length) {
      h += '<div class="card notes"><h4>تنبيهات المصادر</h4><ul>' +
        p.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    }
    if (p.lessons && p.lessons.length) {
      h += '<div class="card lessons"><h4>دروس</h4><ul>' +
        p.lessons.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    }
    h += '<nav class="pager">';
    h += '<button id="prevBtn"' + (prev ? '' : ' disabled') + '>' + (prev ? '<small>السابق</small>' + esc(prev.name) : '') + '</button>';
    h += '<button id="nextBtn"' + (next ? '' : ' disabled') + '>' + (next ? '<small>التالي</small>' + esc(next.name) : '') + '</button>';
    h += '</nav>';
    return h;
  }
  function open(id) {
    var p = byId[id];
    if (!p) return;
    current = p;
    detailEl.innerHTML = detailHTML(p);
    detailEl.classList.remove('hidden');
    detailEl.scrollTop = 0;
    var b = document.getElementById('backBtn');
    if (b) b.onclick = close;
    var pv = document.getElementById('prevBtn');
    if (pv) pv.onclick = function () { var i = D.prophets.indexOf(current); if (i > 0) open(D.prophets[i - 1].id); };
    var nx = document.getElementById('nextBtn');
    if (nx) nx.onclick = function () { var i = D.prophets.indexOf(current); if (i < D.prophets.length - 1) open(D.prophets[i + 1].id); };
    var lb = document.getElementById('listenBtn');
    if (lb) lb.onclick = function () {
      if (PL.forId === current.id && PL.state === 'playing') pausePlay();
      else if (PL.forId === current.id && PL.state === 'paused') resumePlay();
      else start(0);
    };
    var jb = document.getElementById('jumpBtn');
    if (jb) jb.onclick = function () {
      var sec = detailEl.querySelector('.sec');
      if (sec) detailEl.scrollTo({ top: sec.offsetTop - 56, behavior: 'smooth' });
    };
  }
  function close() {
    if (typeof stopAll === 'function') stopAll();
    detailEl.classList.add('hidden');
    detailEl.innerHTML = '';
    current = null;
  }

  /* ---------------- about ---------------- */
  function openAbout() {
    aboutEl.innerHTML =
      '<div class="dbar"><button class="bk" id="backBtn2">← رجوع</button><div class="ttl">عن التطبيق</div></div>' +
      '<div class="about-body">' +
      '<h2>قصص الأنبياء</h2>' +
      '<p>خمسة وعشرون نبيًّا، مرتّبين على ترتيب الأزمنة، من آدم عليه السلام إلى محمد ﷺ. كل نبي في خانة، وكل قصة مبنيّة على آيات القرآن مع نصّها ورقمها، ومن السنة الصحيحة ما ثبت منها بنصّه ومرجعه.</p>' +
      '<h3>من أين جاء النصّ</h3>' +
      '<div class="kv"><b>القرآن</b><span>' + esc(D.meta.quranSource) + ' — ' + ar(D.meta.verses) + ' آية في التطبيق</span></div>' +
      '<div class="kv"><b>الحديث</b><span>' + esc(D.meta.hadithSource) + '، بنصّ الحديث ورقمه</span></div>' +
      '<p>نصّ القرآن أُخذ من مصدرين مستقلّين وقوبل بينهما حرفًا بحرف، والمجموع ٦٢٣٦ آية. لم يُكتب نصّ آية واحدة من الذاكرة ولا من الترجمة.</p>' +
      '<h3>الترتيب</h3>' +
      '<p>الترتيب الزمني اجتهاد في بعض المواضع، لا نصّ قطعي؛ لأن القرآن لا يسرد الأنبياء على ترتيب الزمن. اتّبعنا الترتيب المشهور عند أهل العلم: آدم، إدريس، نوح، هود، صالح، إبراهيم، لوط، إسماعيل، إسحاق، يعقوب، يوسف، أيوب، شعيب، موسى، هارون، ذو الكفل، داود، سليمان، إلياس، اليسع، يونس، زكريا، يحيى، عيسى، محمد ﷺ.</p>' +
      '<p>وقد اختلفت كتب التفسير والتاريخ في ترتيب بعضهم (مثل موضع شعيب وأيوب وذي الكفل)، وذكرنا في صفحة كل نبي ما يخصّه من ذلك.</p>' +
      '<h3>بلا خلط</h3>' +
      '<ul>' +
      '<li>كل آية في صفحة نبي من قصته هو، ولم تُنسب إليه آية نبيّ آخر.</li>' +
      '<li>ما لم يسمّه القرآن لم نسمّه (اسم امرأة العزيز، اسم أم موسى، اسم ملكة سبأ، اسم الذبيح…).</li>' +
      '<li>ما اختلفت فيه المصادر قلناه صريحًا في «تنبيهات المصادر» ولم نُسوّ عليه.</li>' +
      '<li>ما كان من أخبار أهل الكتاب (الإسرائيليات) لم نقدّمه على أنه وحي.</li>' +
      '</ul>' +
      '<h3>الصوت</h3>' +
      '<p>كل قصة فيها زرّ «اسمع»: الراوي كيقرا القصة بصوت مسجّل داخل التطبيق (نفس صوت سلسلة الأنبياء)، وملي كيوصل لآية كيتبدّل الصوت لتلاوة مشاري العفاسي — الآيات كلها مسجّلة داخل التطبيق، بلا إنترنت. تقدر توقف وتكمّل منين بغيت، وتقدر تضغط على زر صغير حدا أي آية باش تسمعها بوحدها.</p>' +
      '<h3>الاستعمال</h3>' +
      '<p>اضغط على أي خانة لتقرأ قصة النبي، وكل آية معها اسم السورة ورقم الآية، وكل حديث معه اسم الكتاب ورقمه. وفي أسفل كل صفحة انتقال إلى النبي الذي قبله أو بعده.</p>' +
      '<div class="foot">قصص الأنبياء · ' + ar(D.meta.prophets) + ' نبيًّا · ' + ar(D.meta.verses) + ' آية · نسخة ١٫٥</div>' +
      '<div style="margin-top:12px;text-align:center;font-family:var(--f-ui);font-size:11.5px;line-height:1.75;color:var(--muted);opacity:.9;letter-spacing:.2px">صنعة من طرف <span style="unicode-bidi:isolate;direction:ltr;white-space:nowrap">Kamal Aboualwafaee</span></div>' +
      '</div>';
    aboutEl.classList.remove('hidden');
    aboutEl.scrollTop = 0;
    document.getElementById('backBtn2').onclick = function () { aboutEl.classList.add('hidden'); };
  }
  document.getElementById('infoBtn').onclick = openAbout;

  /* ---------------- android back ---------------- */
  window.onAndroidBack = function () {
    if (PL && PL.state !== 'idle') { stopAll(); return 'handled'; }
    if (!aboutEl.classList.contains('hidden')) { aboutEl.classList.add('hidden'); return 'handled'; }
    if (!detailEl.classList.contains('hidden')) { close(); return 'handled'; }
    return 'exit';
  };

  /* ================= narrator + recitation player ================= */
  var PL = {
    items: [], i: 0, state: 'idle', tok: 0, pending: null, forId: null,
    audio: new Audio(), nar: new Audio(), rate: 1.0, lastTouch: 0, ttsReady: null, ttsProblem: ''
  };
  PL.audio.preload = 'auto';
  PL.nar.preload = 'auto';
  var RATES = [0.9, 1.0, 1.1];
  var RATE_LABELS = ['هادية', 'عادية', 'سريعة'];
  var PLAY_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>';
  var PAUSE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>';

  function arn(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function bridge() { return (window.Narrator && typeof window.Narrator.speak === 'function') ? window.Narrator : null; }
  function pad3(n) { return ('00' + n).slice(-3); }
  function ayahFile(key) {
    var p = String(key).split(':');
    return ('00' + p[0]).slice(-3) + ('00' + p[1]).slice(-3) + '.ogg';
  }
  /* unit ids follow the same numbering as the narration manifest:
     for every prophet in order: one intro unit, then one unit per section */
  function unitStart(p) {
    var n = 1;
    for (var i = 0; i < D.prophets.indexOf(p); i++) n += 1 + D.prophets[i].sections.length;
    return n;
  }

  function buildScript() {
    var p = current;
    if (!p) return [];
    var items = [];
    var hero = detailEl.querySelector('.hero h2');
    var sum = detailEl.querySelector('.summary');
    var secEls = detailEl.querySelectorAll('.sec');
    var k = unitStart(p);
    items.push({
      kind: 'say', unit: pad3(k) + '_' + p.id + '_intro',
      text: 'قصة ' + p.name + ' عليه السلام. ' + (p.summary || ''),
      el: sum || hero, who: 'الراوي', where: 'مقدمة'
    });
    k++;
    p.sections.forEach(function (s, si) {
      var sec = secEls[si];
      if (!sec) return;
      var para = sec.querySelector('p') || sec.querySelector('h3');
      items.push({
        kind: 'say', unit: pad3(k) + '_' + p.id + '_s' + (si + 1),
        text: s.h + '. ' + s.p,
        el: para, who: 'الراوي', where: s.h
      });
      k++;
      var figs = sec.querySelectorAll('.verse');
      s.v.forEach(function (key, vi) {
        if (figs[vi]) items.push({ kind: 'ayah', key: key, el: figs[vi], who: 'مشاري العفاسي', where: ref(key) });
      });
    });
    return items;
  }

  function plEl(id) { return document.getElementById(id); }
  function showPlayer(on) {
    var b = plEl('player');
    if (b) b.classList.toggle('hidden', !on);
    document.body.classList.toggle('playing', !!on);
    var kb = bridge();
    if (kb && kb.keepAwake) { try { kb.keepAwake(!!on); } catch (e) {} }
  }
  function setIcon(playing) {
    var b = plEl('plPlay');
    if (b) { b.innerHTML = playing ? PAUSE_SVG : PLAY_SVG; b.classList.toggle('on', !!playing); }
  }
  function highlight(el) {
    var prev = detailEl.querySelectorAll('.say-on,.verse.on');
    for (var i = 0; i < prev.length; i++) { prev[i].classList.remove('say-on'); prev[i].classList.remove('on'); }
    if (!el) return;
    el.classList.add(el.classList.contains('verse') ? 'on' : 'say-on');
    if (Date.now() - PL.lastTouch > 2800) {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    }
  }
  function updateBar() {
    var it = PL.items[PL.i];
    if (!it) return;
    if (plEl('plWho')) plEl('plWho').textContent = it.who;
    if (plEl('plWhere')) plEl('plWhere').textContent = it.where || '';
    if (plEl('plCount')) plEl('plCount').textContent = arn(PL.i + 1) + ' من ' + arn(PL.items.length);
    if (plEl('plFill')) plEl('plFill').style.width = Math.round((PL.i / PL.items.length) * 100) + '%';
  }
  function toast(msg) {
    var t = plEl('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }

  /* ---- recorded narrator (bundled per unit) with TTS fallback ---- */
  function playUnit(it) {
    PL.pending = null;
    var a = PL.nar, src = 'voice/' + it.unit + '.ogg';
    var tok = ++PL.tok;
    if (a.getAttribute('data-src') !== src) { a.setAttribute('data-src', src); a.src = src; }
    try { a.currentTime = 0; } catch (e) {}
    a.playbackRate = PL.rate;
    a.onended = function () { if (PL.tok === tok) advance(); };
    a.onerror = function () { if (PL.tok === tok) speakUnit(it); };
    var pr = null;
    try { pr = a.play(); } catch (e) { speakUnit(it); return; }
    if (pr && pr.catch) pr.catch(function () { if (PL.tok === tok) speakUnit(it); });
    preloadNext();
  }
  function speakUnit(it) {
    /* only used when the recorded file is missing on this build */
    var b = bridge(), tok = ++PL.tok;
    PL.pending = tok;
    if (b) {
      try { b.speak(String(tok), it.text, PL.rate); }
      catch (e) { PL.pending = null; advance(); return; }
      setTimeout(function () { if (PL.pending === tok && PL.state === 'playing') advance(); }, 3000 + it.text.length * 150);
      return;
    }
    if (window.speechSynthesis) {
      try {
        var u = new SpeechSynthesisUtterance(it.text);
        u.lang = 'ar-SA'; u.rate = PL.rate;
        u.onend = function () { if (PL.pending === tok && PL.state === 'playing') advance(); };
        u.onerror = function () { if (PL.pending === tok && PL.state === 'playing') { PL.pending = null; advance(); } };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
        return;
      } catch (e) {}
    }
    PL.pending = null;
    advance();
  }

  function preloadNext() {
    for (var j = PL.i + 1; j < Math.min(PL.items.length, PL.i + 3); j++) {
      var it = PL.items[j];
      if (it.kind === 'say') { var a = new Audio(); a.preload = 'auto'; a.src = 'voice/' + it.unit + '.ogg'; return; }
      if (it.kind === 'ayah') { var v = new Audio(); v.preload = 'auto'; v.src = 'audio/' + ayahFile(it.key); return; }
    }
  }
  function ayahFallback(it) {
    var txt = D.verses[it.key] || '';
    if (!txt) { advance(); return; }
    speakUnit({ text: txt, where: it.where });
  }
  function playAyah(it) {
    PL.pending = null;
    var a = PL.audio, src = 'audio/' + ayahFile(it.key);
    if (a.getAttribute('data-src') !== src) { a.setAttribute('data-src', src); a.src = src; }
    try { a.currentTime = 0; } catch (e) {}
    a.playbackRate = 1;
    var tok = ++PL.tok;
    a.onended = function () { if (PL.tok === tok) advance(); };
    a.onerror = function () { if (PL.tok === tok) ayahFallback(it); };
    var pr = null;
    try { pr = a.play(); } catch (e) { ayahFallback(it); return; }
    if (pr && pr.catch) pr.catch(function () { if (PL.tok === tok) ayahFallback(it); });
    preloadNext();
  }

  function step() {
    if (PL.state !== 'playing') return;
    if (PL.i >= PL.items.length) { finish(); return; }
    var it = PL.items[PL.i];
    highlight(it.el);
    updateBar();
    if (it.kind === 'ayah') playAyah(it); else playUnit(it);
  }
  function advance() {
    PL.pending = null;
    if (PL.state !== 'playing') return;
    PL.i++;
    step();
  }
  function start(atIndex) {
    if (!current) return;
    PL.items = buildScript();
    if (!PL.items.length) return;
    PL.forId = current.id;
    PL.i = Math.max(0, Math.min(atIndex || 0, PL.items.length - 1));
    PL.state = 'playing';
    showPlayer(true);
    setIcon(true);
    step();
  }
  function pausePlay() {
    PL.state = 'paused';
    PL.pending = null;
    PL.tok++;
    setIcon(false);
    var b = bridge();
    if (b) { try { b.stop(); } catch (e) {} }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    if (!PL.audio.paused) { try { PL.audio.pause(); } catch (e) {} }
    if (!PL.nar.paused) { try { PL.nar.pause(); } catch (e) {} }
  }
  function resumePlay() {
    PL.state = 'playing';
    setIcon(true);
    var it = PL.items[PL.i];
    if (!it) { step(); return; }
    var src = it.kind === 'ayah' ? 'audio/' + ayahFile(it.key) : 'voice/' + it.unit + '.ogg';
    var el = it.kind === 'ayah' ? PL.audio : PL.nar;
    if (el.getAttribute('data-src') === src && el.currentTime > 0 && !el.ended) {
      var tok = ++PL.tok;
      el.onended = function () { if (PL.tok === tok) advance(); };
      el.onerror = function () { if (PL.tok === tok) { if (it.kind === 'ayah') ayahFallback(it); else speakUnit(it); } };
      var pr = null;
      try { pr = el.play(); } catch (e) { step(); return; }
      if (pr && pr.catch) pr.catch(function () { if (PL.tok === tok) step(); });
      return;
    }
    step();
  }
  function stopAll() {
    PL.state = 'idle';
    PL.pending = null;
    PL.tok++;
    var b = bridge();
    if (b) { try { b.stop(); } catch (e) {} }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    try { PL.audio.pause(); } catch (e) {}
    try { PL.nar.pause(); } catch (e) {}
    PL.audio.onended = null;
    PL.audio.onerror = null;
    PL.nar.onended = null;
    PL.nar.onerror = null;
    highlight(null);
    showPlayer(false);
    setIcon(false);
  }
  function finish() { stopAll(); toast('خلصت القصة'); }

  function playVerse(k) {
    if (!current) return;
    if (PL.forId !== current.id || !PL.items.length) { PL.items = buildScript(); PL.forId = current.id; }
    var idx = -1;
    for (var i = 0; i < PL.items.length; i++) { if (PL.items[i].kind === 'ayah' && PL.items[i].key === k) { idx = i; break; } }
    if (idx < 0) return;
    PL.i = idx;
    PL.state = 'playing';
    showPlayer(true);
    setIcon(true);
    step();
  }

  window.NarratorCb = {
    done: function (id) { if (PL.state === 'playing' && String(PL.pending) === String(id)) advance(); },
    fail: function (id) {
      if (PL.state === 'playing' && String(PL.pending) === String(id)) { PL.ttsProblem = PL.ttsProblem || 'fail'; PL.pending = null; advance(); }
    },
    state: function (info) {
      PL.ttsReady = info && info.ready;
      PL.ttsProblem = (info && info.problem) || '';
    }
  };

  function wirePlayer() {
    var pp = plEl('plPlay');
    if (pp) pp.onclick = function () {
      if (PL.state === 'playing') pausePlay();
      else if (PL.state === 'paused' && PL.forId === (current && current.id)) resumePlay();
      else start(0);
    };
    var ps = plEl('plStop');
    if (ps) ps.onclick = stopAll;
    var pr = plEl('plRate');
    if (pr) pr.onclick = function () {
      var k = (RATES.indexOf(PL.rate) + 1) % RATES.length;
      PL.rate = RATES[k];
      pr.textContent = RATE_LABELS[k];
      if (PL.state === 'playing') {
        var it = PL.items[PL.i];
        if (it && it.kind === 'say') PL.nar.playbackRate = PL.rate;
      }
    };
    if (detailEl) {
      detailEl.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.vf-play') : null;
        if (t) { e.preventDefault(); e.stopPropagation(); playVerse(t.getAttribute('data-k')); }
      }, true);
      detailEl.addEventListener('touchstart', function () { PL.lastTouch = Date.now(); }, { passive: true });
      detailEl.addEventListener('wheel', function () { PL.lastTouch = Date.now(); }, { passive: true });
    }
  }
  wirePlayer();

  window.AppPause = function () { if (PL.state === 'playing') pausePlay(); };
  window.AppStartNarration = function () { start(0); };

  renderList('');
  var h = (location.hash || '').replace('#','');
  if (h === 'about') openAbout();
  else if (h && byId[h]) open(h);
})();
