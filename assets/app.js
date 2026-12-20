/* 공통 */
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const TYPE = { theme: ['주제 토크', 'yel'], free: ['프리토킹', ''], game: ['게임', 'grn'], special: ['특별 모임', 'gray'] };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toDate = d => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day); };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmt = d => { const t = toDate(d); return `${t.getMonth() + 1}월 ${t.getDate()}일 (${DOW[t.getDay()]})`; };
const daysTo = d => Math.round((toDate(d) - today()) / 864e5);
const dday = d => { const n = daysTo(d); return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : ''; };
const mapUrl = p => 'https://map.naver.com/p/search/' + encodeURIComponent(p);
const sorted = () => MEETINGS.slice().sort((a, b) => a.d < b.d ? 1 : -1);
const nextMeeting = () => sorted().filter(m => daysTo(m.d) >= 0).pop();
const typeChip = m => { const [t, c] = TYPE[m.type] || TYPE.free; return `<span class="chip ${c}">${t}</span>`; };

function infoBlock(m) {
  return `<dl class="info">
    <dt>📅 일시</dt><dd>${fmt(m.d)} ${esc(m.time)}</dd>
    ${m.place ? `<dt>📍 장소</dt><dd><a href="${mapUrl(m.place)}" target="_blank" rel="noopener">${esc(m.place)}</a>${m.placeNote ? `<small>${esc(m.placeNote)}</small>` : ''}</dd>` : ''}
    ${m.host ? `<dt>🙋 진행</dt><dd>${esc(m.host)}</dd>` : ''}
    ${m.people ? `<dt>👥 참여</dt><dd>${esc(m.people)}</dd>` : ''}
  </dl>`;
}
const topicsBlock = (m, label) => m.topics ? `<div class="sub">${label}</div><ul class="topics">${m.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
const qsBlock = m => m.questions ? `<ol class="qs">${m.questions.map(q => `<li>${esc(q[0])}${q[1] ? `<small>${esc(q[1])}</small>` : ''}</li>`).join('')}</ol>${m.questionsNote ? `<p class="empty" style="padding:4px 2px">${esc(m.questionsNote)}</p>` : ''}` : '';
const linksBlock = m => m.links ? `<div class="mats">${m.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span class="em">${l.em || '🔗'}</span><span><span class="t">${esc(l.t)}</span><br><span class="dd">${esc(l.d || l.url)}</span></span></a>`).join('')}</div>` : '';

const audioBlock = m => m.audio ? `<div class="audio"><div class="t">🎧 ${esc(m.audio.t)}</div><audio controls preload="none" src="${esc(m.audio.src)}"></audio></div>` : '';

const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const scriptBlock = m => m.script ? `<h2 class="secT" id="script">📜 스크립트</h2>
  <p class="empty" style="padding:0 2px 6px">${esc(m.scriptNote || '')} 문장을 누르면 그 부분부터 재생돼요.</p>
  <label class="opt"><input type="checkbox" id="koToggle" checked> 한국어 번역 보기</label>
  <div class="script">${m.script.map(l => `${l[4] ? `<h3>${esc(l[4])} <small>${mmss(l[0])}</small></h3>` : ''}<div class="line ${l[1]}" data-t="${l[0]}"><span class="who">${l[1]}<small>${mmss(l[0])}</small></span><span><span class="jl">${esc(l[2])}</span><span class="kl">${esc(l[3])}</span></span></div>`).join('')}</div>` : '';
function wireScript() {
  const a = document.querySelector('.audio audio'), box = document.querySelector('.script');
  if (!box) return;
  const lines = [...box.querySelectorAll('.line')];
  document.getElementById('koToggle').addEventListener('change', e => box.classList.toggle('noko', !e.target.checked));
  if (!a) return;
  box.addEventListener('click', e => { const l = e.target.closest('.line'); if (!l) return; a.currentTime = +l.dataset.t; a.play(); });
  a.addEventListener('timeupdate', () => {
    let cur = null; lines.forEach(l => { if (+l.dataset.t <= a.currentTime + 0.05) cur = l; });
    lines.forEach(l => l.classList.toggle('active', l === cur));
  });
}

/* 첫 화면 */
function renderHome() {
  const app = document.getElementById('app');
  const all = sorted();
  const next = nextMeeting();
  const past = all.filter(m => daysTo(m.d) < 0);
  let html = '';

  if (next) {
    const main = next.links && next.links[0];
    html += `<section class="card notice">
      <div class="top"><span class="chip red">📢 이번 주 모임 공지</span><span class="dday">${dday(next.d)}</span></div>
      ${typeChip(next)}
      <h2>${next.em} ${esc(next.ko)}</h2>
      ${next.ja ? `<div class="ja">${esc(next.ja)}</div>` : ''}
      ${infoBlock(next)}
      ${next.msg ? `<div class="msg">${esc(next.msg)}</div>` : ''}
      ${topicsBlock(next, '이번 주 자료에서 다루는 내용')}
      ${audioBlock(next)}
      ${next.questions ? `<div class="sub">이야기해 볼 질문</div><ol class="topics">${next.questions.map(q => `<li>${esc(q[0])}</li>`).join('')}</ol>` : ''}
      <div class="btns">
        ${!main && next.script ? `<a class="btn primary" href="meeting.html?d=${next.d}#script">📜 스크립트 보며 듣기</a>` : ''}
        ${main ? `<a class="btn primary" href="${esc(main.url)}" target="_blank" rel="noopener">🎧 예습 자료 듣기</a>` : ''}
        <a class="btn ghost" href="meeting.html?d=${next.d}"${main || next.script ? '' : ' style="grid-column:1/-1"'}>📋 모임 상세 보기</a>
      </div>
    </section>`;
  } else {
    html += `<section class="card"><b>다음 모임 일정이 아직 등록되지 않았어요.</b><p class="empty" style="padding:6px 0 0">assets/data.js 맨 위에 새 모임을 추가하면 여기에 공지가 나타나요.</p></section>`;
  }

  const themes = past.filter(m => m.type === 'theme').length;
  const first = past[past.length - 1];
  html += `<div class="stats">
    <div class="stat"><b>${past.length}회</b><span>지난 모임</span></div>
    <div class="stat"><b>${themes}회</b><span>주제 토크</span></div>
    <div class="stat"><b>${first ? toDate(first.d).getMonth() + 1 + '월~' : '-'}</b><span>${first ? first.d.slice(0, 4) + '년부터' : ''}</span></div>
  </div>`;

  html += `<h3 class="sec">🗂️ 지난 모임</h3>
    <div class="filters" id="filters">
      <button data-f="all" aria-pressed="true">전체 ${past.length}</button>
      <button data-f="topic" aria-pressed="false">주제·게임 ${past.filter(m => m.type !== 'free').length}</button>
      <button data-f="free" aria-pressed="false">프리토킹 ${past.filter(m => m.type === 'free').length}</button>
      <button data-f="mat" aria-pressed="false">🎧 자료 있음 ${past.filter(m => m.links || m.audio).length}</button>
    </div>
    <div id="list"></div>`;
  app.innerHTML = html;

  const list = document.getElementById('list');
  const draw = f => {
    const rows = past.filter(m => f === 'all' || (f === 'topic' && m.type !== 'free') || (f === 'free' && m.type === 'free') || (f === 'mat' && (m.links || m.audio)));
    if (!rows.length) { list.innerHTML = '<p class="empty">해당하는 모임이 없어요.</p>'; return; }
    let out = '', cur = '';
    rows.forEach(m => {
      const key = m.d.slice(0, 7);
      if (key !== cur) { out += `${cur ? '</div>' : ''}<div class="month">${+key.slice(0, 4)}년 ${+key.slice(5)}월</div><div class="mlist">`; cur = key; }
      out += `<a class="mitem ${m.type}" href="meeting.html?d=${m.d}">
        <span class="em">${m.em}</span>
        <span class="b">
          <span class="d">${fmt(m.d)} ${esc(m.time)}${m.host ? ' · ' + esc(m.host) : ''} ${typeChip(m)}${m.links || m.audio ? '<span class="chip red">🎧 자료</span>' : ''}</span>
          <div class="t">${esc(m.ko)}</div>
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

/* 모임 상세 */
function renderMeeting() {
  const app = document.getElementById('app');
  const all = sorted();
  const d = new URLSearchParams(location.search).get('d');
  const i = all.findIndex(m => m.d === d);
  if (i < 0) { app.innerHTML = '<p class="empty">모임을 찾을 수 없어요. <a href="index.html">홈으로</a></p>'; return; }
  const m = all[i], upcoming = daysTo(m.d) >= 0;
  document.title = `${fmt(m.d)} · ${m.ko} · ${SITE.name}`;
  document.getElementById('ttl').textContent = `${fmt(m.d)} · ${m.ko}`;
  const newer = all[i - 1], older = all[i + 1];
  const nav = (x, cls, label) => x ? `<a class="${cls}" href="meeting.html?d=${x.d}"><small>${label} · ${fmt(x.d)}</small><span>${x.em} ${esc(x.ko)}</span></a>` : '<span></span>';
  app.innerHTML = `<section class="hero">
      <div class="chips">${upcoming ? `<span class="chip red">📢 예정 ${dday(m.d)}</span>` : '<span class="chip gray">지난 모임</span>'}${typeChip(m)}</div>
      <h1>${m.em} ${esc(m.ko)}</h1>
      ${m.ja ? `<div class="ja">${esc(m.ja)}</div>` : ''}
      ${infoBlock(m)}
      ${m.msg ? `<div class="msg">${esc(m.msg)}</div>` : ''}
    </section>
    ${m.links || m.audio ? `<h2 class="secT">🎧 모임 자료</h2>${audioBlock(m)}${linksBlock(m)}` : ''}
    ${scriptBlock(m)}
    ${m.questions ? `<h2 class="secT">💬 이야기한 질문</h2>${qsBlock(m)}`.replace('이야기한', upcoming ? '이야기해 볼' : '이야기한') : ''}
    ${m.topics ? `<h2 class="secT">🧩 ${upcoming ? '자료에서 다루는 내용' : '진행 내용'}</h2><ul class="topics" style="font-size:15px">${m.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${m.body ? `<h2 class="secT">📝 당근 공지 원문</h2><p class="empty" style="padding:0 2px 8px">「${esc(m.title)}」</p><pre class="orig">${esc(m.body)}</pre>` : ''}
    <div class="pn">${nav(older, 'prev', '‹ 이전')}${nav(newer, 'next', '다음 ›')}</div>`;
  wireScript();
  if (location.hash === '#script') { const t = document.getElementById('script'); if (t) t.scrollIntoView(); }
}
