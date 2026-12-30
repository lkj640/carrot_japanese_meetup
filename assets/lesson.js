/* リスニングページ: lesson.html?d=YYYY-MM-DD → assets/lesson-YYYY-MM-DD.js を読み込んで描画します。 */
(() => {
  const $ = id => document.getElementById(id);
  const d = new URLSearchParams(location.search).get('d') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { $('hero').innerHTML = '<p class="empty">資料が見つかりません。<a href="index.html">ホームへ</a></p>'; return; }
  const s = document.createElement('script');
  s.src = `assets/lesson-${d}.js`;
  s.onload = () => init(window.LESSON);
  s.onerror = () => { $('hero').innerHTML = '<p class="empty">この集まりにはリスニング資料がありません。<a href="index.html">ホームへ</a></p>'; };
  document.head.appendChild(s);

  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  // 漢字{よみ} → <ruby>。units=true なら1文字ずつ span で包み、読んでいる位置を表示できるようにします。
  function ruby(text, units) {
    const re = /([一-龯々ヶ]+)\{([^}]+)\}/g;
    let out = '', last = 0, m;
    const plain = str => units ? [...str].map(c => `<span class="u">${esc(c)}</span>`).join('') : esc(str);
    while ((m = re.exec(text))) {
      out += plain(text.slice(last, m.index));
      const r = `<ruby>${esc(m[1])}<rt>${esc(m[2])}</rt></ruby>`;
      out += units ? `<span class="u">${r}</span>` : r;
      last = re.lastIndex;
    }
    return out + plain(text.slice(last));
  }

  function init(L) {
    const meeting = MEETINGS.find(m => m.d === L.d);
    const au = $('au');
    au.src = L.audio;
    document.title = `${L.title} · ${fmt(L.d)} · ${SITE.name}`;
    $('ttl').textContent = `${fmt(L.d)}の集まり · ${L.src}`;
    $('backLink').href = `meeting.html?d=${L.d}`;
    $('backLink').textContent = '‹ 集まりのお知らせ';

    $('hero').innerHTML = `<div class="chips"><span class="chip yel">${esc(L.src)}</span><span class="chip">${esc(L.level)}</span><span class="chip">⏱ ${esc(L.dur)}</span></div>
      <h1>${L.em} ${esc(L.title)}</h1><div class="ja" lang="ja">${esc(L.ja)}</div>
      <p>${esc(L.summary)}</p>
      <div class="cast">出演：<b class="sp0c">${esc(L.cast[0])}</b> · <b class="sp1c">${esc(L.cast[1])}</b> <span class="ts">※ ${esc(L.note || '話者の区別は会話の流れによる推定 · 自動書き起こしを整えたスクリプト')}</span></div>`;

    // リスニング
    let html = '', si = 0;
    L.lines.forEach((l, i) => {
      while (si < L.secs.length && L.secs[si][1] <= l[0] + 0.01) {
        html += `<h2 class="secT" id="sec${si}">${esc(L.secs[si][0])} <span class="hint">${mmss(L.secs[si][1])}</span></h2>`; si++;
      }
      html += `<div class="line sp${l[1]}" data-i="${i}"><div class="who">${esc(L.cast[l[1]])}<span class="ts">${mmss(l[0])}</span></div>
        <div class="txt"><div class="es" lang="ja">${ruby(l[2], true)}</div><div class="ko">${esc(l[3])}</div></div></div>`;
    });
    $('lines').innerHTML = html;
    $('jump').innerHTML = '<option value="">📍 区間へ移動…</option>' + L.secs.map((x, i) => `<option value="${i}">${mmss(x[1])} · ${esc(x[0])}</option>`).join('');
    const els = [...document.querySelectorAll('.line')];
    const units = els.map(e => [...e.querySelectorAll('.u')]);
    const T = L.lines.map(l => l[0]);
    const endOf = i => i + 1 < T.length ? T[i + 1] : (au.duration || T[i] + 5);
    let cur = -1;

    const seekTo = (i, play) => { i = Math.max(0, Math.min(T.length - 1, i)); au.currentTime = T[i] + 0.01; if (play) au.play(); update(); };
    $('lines').addEventListener('click', e => { const l = e.target.closest('.line'); if (l) seekTo(+l.dataset.i, true); });
    $('jump').addEventListener('change', e => {
      if (e.target.value === '') return;
      const sec = L.secs[+e.target.value];
      au.currentTime = sec[1] + 0.01; update();
      $('sec' + e.target.value).scrollIntoView({ behavior: 'smooth', block: 'start' });
      e.target.value = '';
    });

    function update() {
      const t = au.currentTime;
      let i = -1; for (let k = 0; k < T.length; k++) { if (T[k] <= t + 0.02) i = k; else break; }
      if ($('optLoop').checked && cur >= 0 && i !== cur && !au.paused && Math.abs(t - endOf(cur)) < 0.6) { au.currentTime = T[cur] + 0.01; return; }
      if (i !== cur) {
        if (cur >= 0) { els[cur].classList.remove('active'); units[cur].forEach(u => u.classList.remove('on')); }
        cur = i;
        if (cur >= 0) {
          els[cur].classList.add('active');
          if ($('optScroll').checked && !au.paused && document.getElementById('pane-listen').classList.contains('on')) els[cur].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      if (cur >= 0) {
        const span = Math.max(0.3, endOf(cur) - T[cur]);
        const n = Math.ceil(Math.min(1, (t - T[cur]) / (span * 0.92)) * units[cur].length);
        units[cur].forEach((u, k) => u.classList.toggle('on', k < n));
      }
      $('curT').textContent = mmss(t);
      if (au.duration) $('seek').value = Math.round(t / au.duration * 1000);
    }
    au.addEventListener('timeupdate', update);
    au.addEventListener('loadedmetadata', () => { $('durT').textContent = mmss(au.duration); });
    au.addEventListener('play', () => { $('play').textContent = '⏸'; });
    au.addEventListener('pause', () => { $('play').textContent = '▶'; });
    let raf; const tick = () => { if (!au.paused) update(); raf = requestAnimationFrame(tick); }; tick();

    const toggle = () => au.paused ? au.play() : au.pause();
    $('play').addEventListener('click', toggle);
    $('prev').addEventListener('click', () => seekTo(cur - 1, !au.paused));
    $('next').addEventListener('click', () => seekTo(cur + 1, !au.paused));
    $('seek').addEventListener('input', e => { if (au.duration) { au.currentTime = e.target.value / 1000 * au.duration; update(); } });
    $('rate').addEventListener('change', e => { au.playbackRate = +e.target.value; });
    document.addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      if (e.code === 'ArrowLeft') seekTo(cur - 1, !au.paused);
      if (e.code === 'ArrowRight') seekTo(cur + 1, !au.paused);
    });

    // 表示オプション
    const bind = (id, cls, invert) => { const f = () => document.body.classList.toggle(cls, invert ? !$(id).checked : $(id).checked); $(id).addEventListener('change', f); f(); };
    bind('optPy', 'nopy', true); bind('optKo', 'noko', true); bind('optHide', 'hideja'); bind('optKara', 'kara');
    $('fseg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      document.querySelectorAll('#fseg button').forEach(x => x.setAttribute('aria-pressed', x === b));
      $('lines').style.setProperty('--z', b.dataset.z);
    });

    // 質問
    const qs = meeting && meeting.questions;
    $('pane-talk').innerHTML = qs ? `<h2 class="secT">💬 集まりで話す質問 ${qs.length}個</h2>
      <ol class="qs">${qs.map((q, i) => `<li lang="ja">${esc(q[0])}${L.qko && L.qko[i] ? `<small class="ko" lang="ko">${esc(L.qko[i])}</small>` : q[1] ? `<small>${esc(q[1])}</small>` : ''}</li>`).join('')}</ol>` : '<p class="empty">登録された質問はありません。</p>';

    // 単語帳
    $('pane-vocab').innerHTML = `<div class="vtools"><button id="vHide" aria-pressed="false">意味を隠す</button><button id="vGame">🎮 単語当てゲーム</button></div>
      <p class="empty" style="padding:0 2px">意味(韓国語)を隠した状態では、単語を押すと意味が見えます。</p>` +
      L.vocab.map(g => `<div class="vgroup"><h3>${esc(g[0])}</h3>${g[1].map(v => `<div class="vrow"><span class="w" lang="ja">${ruby(v[0])}</span><span class="m">${esc(v[1])}</span></div>`).join('')}</div>`).join('');
    $('vHide').addEventListener('click', e => { const on = document.body.classList.toggle('hidemean'); e.target.setAttribute('aria-pressed', on); document.querySelectorAll('.vrow.peek').forEach(r => r.classList.remove('peek')); });
    $('vGame').onclick = () => { location.href = `game.html?d=${L.d}`; };
    $('pane-vocab').addEventListener('click', e => { const r = e.target.closest('.vrow'); if (r) r.classList.toggle('peek'); });

    // タブ
    const show = name => {
      if (!document.getElementById('pane-' + name)) name = 'listen';
      document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
      document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + name));
    };
    document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', '#' + b.dataset.tab); show(b.dataset.tab); } });
    show(location.hash.slice(1) || 'listen');
    update();
  }
})();
