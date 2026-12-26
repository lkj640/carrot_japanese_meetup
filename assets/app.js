/* 共通 */
const DOW = ['日', '月', '火', '水', '木', '金', '土'];
const TYPE = { theme: ['テーマトーク', 'yel'], free: ['フリートーク', ''], game: ['ゲーム', 'grn'], special: ['特別な集まり', 'gray'] };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toDate = d => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day); };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmt = d => { const t = toDate(d); return `${t.getMonth() + 1}月${t.getDate()}日(${DOW[t.getDay()]})`; };
const daysTo = d => Math.round((toDate(d) - today()) / 864e5);
const dday = d => { const n = daysTo(d); return n === 0 ? '本日開催' : n > 0 ? 'あと' + n + '日' : ''; };
const mapUrl = p => 'https://map.naver.com/p/search/' + encodeURIComponent(p);
const sorted = () => MEETINGS.slice().sort((a, b) => a.d < b.d ? 1 : -1);
const nextMeeting = () => sorted().filter(m => daysTo(m.d) >= 0).pop();
const typeChip = m => { const [t, c] = TYPE[m.type] || TYPE.free; return `<span class="chip ${c}">${t}</span>`; };

function infoBlock(m) {
  return `<dl class="info">
    <dt>📅 日時</dt><dd>${fmt(m.d)} ${esc(m.time)}</dd>
    ${m.place ? `<dt>📍 場所</dt><dd><a href="${mapUrl(m.mapQ || m.place)}" target="_blank" rel="noopener">${esc(m.place)}</a>${m.placeNote ? `<small>${esc(m.placeNote)}</small>` : ''}</dd>` : ''}
    ${m.host ? `<dt>🙋 進行</dt><dd>${esc(m.host)}</dd>` : ''}
    ${m.people ? `<dt>👥 参加</dt><dd>${esc(m.people)}</dd>` : ''}
  </dl>`;
}
const topicsBlock = (m, label) => m.topics ? `<div class="sub">${label}</div><ul class="topics">${m.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
const qsBlock = m => m.questions ? `<ol class="qs">${m.questions.map(q => `<li>${esc(q[0])}${q[1] ? `<small>${esc(q[1])}</small>` : ''}</li>`).join('')}</ol>${m.questionsNote ? `<p class="empty" style="padding:4px 2px">${esc(m.questionsNote)}</p>` : ''}` : '';
const linksBlock = m => m.links ? `<div class="mats">${m.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span class="em">${l.em || '🔗'}</span><span><span class="t">${esc(l.t)}</span><br><span class="dd">${esc(l.d || l.url)}</span></span></a>`).join('')}</div>` : '';

const imgBlock = m => m.img ? `<img class="mimg" src="${esc(m.img.src)}" alt="${esc(m.img.alt)}" width="1200" height="1200">` : '';
const lessonBtn = m => m.lesson ? `<a class="btn primary" href="lesson.html?d=${m.d}#listen">🎧 スクリプトを見ながら聞く</a>` : '';
const audioBlock = m => m.lesson ? '' : m.audio ? `<div class="audio"><div class="t">🎧 ${esc(m.audio.t)}</div><audio controls preload="none" src="${esc(m.audio.src)}"></audio></div>` : '';

/* トップページ */
function renderHome() {
  const app = document.getElementById('app');
  const all = sorted();
  const next = nextMeeting();
  const past = all.filter(m => daysTo(m.d) < 0);
  let html = '';

  if (next) {
    const main = next.links && next.links[0];
    html += `<section class="card notice">
      <div class="top"><span class="chip red">📢 今週の集まりのお知らせ</span><span class="dday">${dday(next.d)}</span></div>
      ${typeChip(next)}
      <h2>${next.em} ${esc(next.name)}</h2>
      ${next.ja ? `<div class="ja">${esc(next.ja)}</div>` : ''}
      ${imgBlock(next)}
      ${infoBlock(next)}
      ${next.msg ? `<div class="msg">${esc(next.msg)}</div>` : ''}
      ${topicsBlock(next, '今週の資料で扱う内容')}
      ${audioBlock(next)}
      ${next.questions ? `<div class="sub">話してみたい質問</div><ol class="topics">${next.questions.map(q => `<li>${esc(q[0])}</li>`).join('')}</ol>` : ''}
      <div class="btns">
        ${!main ? lessonBtn(next) : ''}
        ${main ? `<a class="btn primary" href="${esc(main.url)}" target="_blank" rel="noopener">🎧 予習資料を聞く</a>` : ''}
        <a class="btn ghost" href="meeting.html?d=${next.d}"${main || next.lesson ? '' : ' style="grid-column:1/-1"'}>📋 集まりの詳細</a>
      </div>
    </section>`;
  } else {
    html += `<section class="card"><b>次の集まりの予定はまだ登録されていません。</b><p class="empty" style="padding:6px 0 0">assets/data.js の一番上に新しい集まりを追加すると、ここにお知らせが表示されます。</p></section>`;
  }

  const themes = past.filter(m => m.type === 'theme').length;
  const first = past[past.length - 1];
  html += `<div class="stats">
    <div class="stat"><b>${past.length}回</b><span>これまでの集まり</span></div>
    <div class="stat"><b>${themes}回</b><span>テーマトーク</span></div>
    <div class="stat"><b>${first ? toDate(first.d).getMonth() + 1 + '月〜' : '-'}</b><span>${first ? first.d.slice(0, 4) + '年から' : ''}</span></div>
  </div>`;

  html += `<h3 class="sec">🗂️ これまでの集まり</h3>
    <div class="filters" id="filters">
      <button data-f="all" aria-pressed="true">すべて ${past.length}</button>
      <button data-f="topic" aria-pressed="false">テーマ・ゲーム ${past.filter(m => m.type !== 'free').length}</button>
      <button data-f="free" aria-pressed="false">フリートーク ${past.filter(m => m.type === 'free').length}</button>
      <button data-f="mat" aria-pressed="false">🎧 資料あり ${past.filter(m => m.links || m.audio).length}</button>
    </div>
    <div id="list"></div>`;
  app.innerHTML = html;

  const list = document.getElementById('list');
  const draw = f => {
    const rows = past.filter(m => f === 'all' || (f === 'topic' && m.type !== 'free') || (f === 'free' && m.type === 'free') || (f === 'mat' && (m.links || m.audio)));
    if (!rows.length) { list.innerHTML = '<p class="empty">該当する集まりはありません。</p>'; return; }
    let out = '', cur = '';
    rows.forEach(m => {
      const key = m.d.slice(0, 7);
      if (key !== cur) { out += `${cur ? '</div>' : ''}<div class="month">${+key.slice(0, 4)}年${+key.slice(5)}月</div><div class="mlist">`; cur = key; }
      out += `<a class="mitem ${m.type}" href="meeting.html?d=${m.d}">
        <span class="em">${m.em}</span>
        <span class="b">
          <span class="d">${fmt(m.d)} ${esc(m.time)}${m.host ? ' · ' + esc(m.host) : ''} ${typeChip(m)}${m.links || m.audio ? '<span class="chip red">🎧 資料</span>' : ''}</span>
          <div class="t">${esc(m.name)}</div>
          <div class="s">${esc(m.ja || m.title)}</div>
        </span>
        <span class="go">›</span></a>`;
    });
    list.innerHTML = out + '</div>';
  };
  draw('all');
  document.getElementById('filters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
    draw(b.dataset.f);
  });
}

/* 集まりの詳細 */
function renderMeeting() {
  const app = document.getElementById('app');
  const all = sorted();
  const d = new URLSearchParams(location.search).get('d');
  const i = all.findIndex(m => m.d === d);
  if (i < 0) { app.innerHTML = '<p class="empty">集まりが見つかりません。<a href="index.html">ホームへ</a></p>'; return; }
  const m = all[i], upcoming = daysTo(m.d) >= 0;
  document.title = `${fmt(m.d)} · ${m.name} · ${SITE.name}`;
  document.getElementById('ttl').textContent = `${fmt(m.d)} · ${m.name}`;
  const newer = all[i - 1], older = all[i + 1];
  const nav = (x, cls, label) => x ? `<a class="${cls}" href="meeting.html?d=${x.d}"><small>${label} · ${fmt(x.d)}</small><span>${x.em} ${esc(x.name)}</span></a>` : '<span></span>';
  app.innerHTML = `<section class="hero">
      <div class="chips">${upcoming ? `<span class="chip red">📢 開催予定 ${dday(m.d)}</span>` : '<span class="chip gray">終了した集まり</span>'}${typeChip(m)}</div>
      <h1>${m.em} ${esc(m.name)}</h1>
      ${m.ja ? `<div class="ja">${esc(m.ja)}</div>` : ''}
      ${imgBlock(m)}
      ${infoBlock(m)}
      ${m.msg ? `<div class="msg">${esc(m.msg)}</div>` : ''}
    </section>
    ${m.links || m.audio ? `<h2 class="secT">🎧 集まりの資料</h2>${lessonBtn(m)}${audioBlock(m)}${linksBlock(m)}` : ''}
    ${m.questions ? `<h2 class="secT">💬 ${upcoming ? '話してみたい質問' : '話した質問'}</h2>${qsBlock(m)}` : ''}
    ${m.topics ? `<h2 class="secT">🧩 ${upcoming ? '資料で扱う内容' : '当日の内容'}</h2><ul class="topics" style="font-size:15px">${m.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${m.body ? `<h2 class="secT">📝 タングンの告知文</h2><p class="empty" style="padding:0 2px 8px">「${esc(m.title)}」${m.bodyTr ? '<br>※ 韓国語で書かれた告知を日本語に訳したものです。' : ''}</p><pre class="orig">${esc(m.body)}</pre>` : ''}
    <div class="pn">${nav(older, 'prev', '‹ 前の回')}${nav(newer, 'next', '次の回 ›')}</div>`;
}
