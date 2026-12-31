let iptvShards = { 0: loadCache('iptvI', []), 1: [], 2: [], 3: [], 4: [] }, iptvMaxShow = 300;
const IPTV_PRESETS = [
  { id: 'ara', name: '🇸🇦 العربية', url: 'https://iptv-org.github.io/iptv/languages/ara.m3u' },
  { id: 'ma', name: '🇲🇦 المغرب', url: 'https://iptv-org.github.io/iptv/countries/ma.m3u' },
  { id: 'sports', name: '⚽ رياضة', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'movies', name: '🎬 أفلام', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'series', name: '📺 مسلسلات', url: 'https://iptv-org.github.io/iptv/categories/series.m3u' },
  { id: 'news', name: '📰 أخبار', url: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { id: 'kids', name: '🧸 أطفال', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'rel', name: '🕌 دينية', url: 'https://iptv-org.github.io/iptv/categories/religious.m3u' },
  { id: 'doc', name: '📚 وثائقية', url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u' },
  { id: 'music', name: '🎵 موسيقى', url: 'https://iptv-org.github.io/iptv/categories/music.m3u' },
  { id: 'freetv', name: '🌍 Free-TV', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8' },
  { id: 'all', name: '🌐 كل العالم', url: 'https://iptv-org.github.io/iptv/index.m3u' }
];

function rebuildImportedIptv() {
  iptvImported = [].concat(iptvShards[0], iptvShards[1], iptvShards[2], iptvShards[3], iptvShards[4]);
  saveCache('iptvI', iptvImported);
  renderUserIptv(); renderMedia();
}
function setUserIptvGroup(idx) { iptvMaxShow = 300; userIptvGroup = userIptvGroupsArr[idx] || tr('all'); renderUserIptv(); }

function parseUserM3uText(text) {
  const lines = (text || '').split(/\r?\n/), list = []; let cur = null, grpCur = 'M3U';
  for (let l of lines) {
    l = l.trim(); if (!l) continue;
    if (l.startsWith('#EXTGRP:')) grpCur = l.slice(8).trim() || 'M3U';
    else if (l.startsWith('#EXTINF:')) cur = { kind: 'قنوات', name: l.split(',').slice(1).join(',').trim() || 'CH', group: (l.match(/group-title=["']([^"']*)["']/i) || [])[1] || grpCur, logo: (l.match(/tvg-logo=["']([^"']*)["']/i) || [])[1] || '' };
    else if (/^(https?|rtmp|rtsp|mms):\/\//i.test(l)) {
      const grp = cur ? cur.group : grpCur;
      const kd = /movie|vod|film|أفلام/i.test(grp + ' ' + l) ? 'أفلام' : (/series|مسلسل/i.test(grp + ' ' + l) ? 'مسلسلات' : 'قنوات');
      list.push({ kind: kd, name: cur ? cur.name : 'CH', group: grp, logo: cur ? cur.logo : '', url: l }); cur = null;
    }
  }
  return list;
}

function handleLocalM3u(e) {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = ev => {
    const list = parseUserM3uText(ev.target.result);
    if (list.length) { iptvLocal = list; saveCache('iptvL', list); renderUserIptv(); alert("✅ " + list.length); }
  }; r.readAsText(f);
}

async function smartFetchUserText(u) {
  if (/^https:\/\//i.test(u)) { try { const r = await fetch(u); if (r.ok) return await r.text(); } catch(e) {} }
  const proxies = ['https://api.allorigins.win/raw?url=' + encodeURIComponent(u), 'https://corsproxy.io/?url=' + encodeURIComponent(u)];
  for (const px of proxies) { try { const r = await fetch(px); if (r.ok) return await r.text(); } catch(e) {} }
  throw new Error('fetch failed');
}

function buildUserPresetBar() {
  const bar = document.getElementById('iptvPresetBar'); if (!bar || bar.children.length) return;
  bar.innerHTML = IPTV_PRESETS.map(p => '<button onclick="loadUserIptvPreset(\'' + p.id + '\')" class="bg-[#090d1a] hover:bg-purple-700 text-blue-200 border border-blue-800/70 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap">' + p.name + '</button>').join('');
}

async function loadUserIptvPreset(id) {
  const p = IPTV_PRESETS.find(x => x.id === id); if (!p) return;
  const st = document.getElementById('userIptvStatus');
  if (st) { st.classList.remove('hidden'); st.innerText = "⏳ جاري تحميل سيرفر " + p.name + "..."; }
  try {
    const txt = await smartFetchUserText(p.url);
    const list = parseUserM3uText(txt);
    if (!list.length) { if (st) st.innerText = "⚠️ السيرفر فارغ حالياً."; return; }
    iptvPresetList = list; saveCache('iptvP', list); iptvMaxShow = 300; userIptvGroup = tr('all');
    renderUserIptv(); renderMedia();
    if (st) st.innerText = "✅ تم تحميل " + list.length + " قناة من " + p.name + " (محفوظة للعمل أوفلاين)";
  } catch (e) { if (st) st.innerText = "❌ تعذر الاتصال بالسيرفر، تأكد من الإنترنت."; }
}

async function loadUserCustomM3u() {
  const u = (document.getElementById('userCustomM3uUrl').value || '').trim(); if (!u) return;
  if (/\.(m3u8|ts|mpd|flv|mp4|mkv)(\?|$)/i.test(u) && !/get\.php|m3u(\?|$)/i.test(u)) { openPlayer(u, 'بث مباشر', true, -1); return; }
  const st = document.getElementById('userIptvStatus');
  if (st) { st.classList.remove('hidden'); st.innerText = "⏳ جاري جلب القائمة..."; }
  try {
    const list = parseUserM3uText(await smartFetchUserText(u));
    if (list.length) { iptvLocal = list; saveCache('iptvL', list); renderUserIptv(); if (st) st.innerText = "✅ تم تحميل " + list.length + " قناة!"; }
    else openPlayer(u, 'بث مباشر', true, -1);
  } catch(e) { openPlayer(u, 'بث مباشر', true, -1); }
}

async function connectUserXtream() {
  const h = (document.getElementById('uXtHost').value || '').trim().replace(/\/+$/, '');
  const u = (document.getElementById('uXtUser').value || '').trim();
  const p = (document.getElementById('uXtPass').value || '').trim();
  const out = document.getElementById('uXtOutput').value;
  if (!h || !u || !p) return alert("⚠️ أدخل السيرفر واسم المستخدم وكلمة المرور.");
  const st = document.getElementById('userIptvStatus');
  if (st) { st.classList.remove('hidden'); st.innerText = "⏳ جاري الاتصال بسيرفر Xtream..."; }
  try {
    const api = h + '/player_api.php?username=' + encodeURIComponent(u) + '&password=' + encodeURIComponent(p);
    const cats = {};
    try { const cr = JSON.parse(await smartFetchUserText(api + '&action=get_live_categories')); if (Array.isArray(cr)) cr.forEach(c => cats[c.category_id] = c.category_name); } catch(e) {}
    const arr = JSON.parse(await smartFetchUserText(api + '&action=get_live_streams'));
    if (Array.isArray(arr) && arr.length) {
      const ext = out === 'ts' ? 'ts' : 'm3u8';
      iptvLocal = arr.map(ch => ({ kind: 'قنوات', name: ch.name || ('CH ' + ch.stream_id), group: cats[ch.category_id] || 'Xtream', logo: ch.stream_icon || '', url: h + '/live/' + encodeURIComponent(u) + '/' + encodeURIComponent(p) + '/' + ch.stream_id + '.' + ext }));
      saveCache('iptvL', iptvLocal); renderUserIptv();
      if (st) st.innerText = "✅ تم الاتصال بـ Xtream (" + iptvLocal.length + " قناة)!";
      return;
    }
  } catch(e) {}
  try {
    const m3uUrl = h + '/get.php?username=' + encodeURIComponent(u) + '&password=' + encodeURIComponent(p) + '&type=m3u_plus&output=' + out;
    const list = parseUserM3uText(await smartFetchUserText(m3uUrl));
    if (list.length) { iptvLocal = list; saveCache('iptvL', list); renderUserIptv(); if (st) st.innerText = "✅ تم جلب " + list.length + " قناة من Xtream!"; return; }
  } catch(e) {}
  if (st) st.innerText = "❌ تعذر الاتصال بسيرفر Xtream.";
}

function showMoreIptv() { iptvMaxShow += 300; renderUserIptv(); }

function renderUserIptv() {
  buildUserPresetBar();
  const all = [...iptvSaved, ...iptvImported, ...iptvPresetList, ...iptvLocal].filter(x => !x.kind || x.kind === 'قنوات');
  const c = document.getElementById('iptvUserContainer'), mw = document.getElementById('iptvMoreWrap');
  if (!c) return;
  if (!all.length) {
    document.getElementById('userIptvGroups').innerHTML = '';
    if (mw) mw.classList.add('hidden');
    c.className = 'text-center py-8 text-blue-300 text-xs col-span-full';
    c.innerHTML = 'اختر سيرفراً من الأعلى (مثل 🇸🇦 العربية أو ⚽ رياضة) أو أضف سيرفرك الخاص.';
    return;
  }
  const cleanGrp = g => (!g || g.toUpperCase() === 'IPTV') ? tr('ch') : g;
  userIptvGroupsArr = [tr('all'), ...new Set(all.map(x => cleanGrp(x.group)))].slice(0, 40);
  if (!userIptvGroupsArr.includes(userIptvGroup)) userIptvGroup = tr('all');
  document.getElementById('userIptvGroups').innerHTML = userIptvGroupsArr.map((g, idx) => {
    const cls = userIptvGroup === g ? 'bg-yellow-400 text-black' : 'bg-[#121833] text-blue-200 border border-blue-800/60';
    return '<button onclick="setUserIptvGroup(' + idx + ')" class="' + cls + ' px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap">' + escapeHtml(g) + '</button>';
  }).join('');
  const q = (document.getElementById('iptvUserSearch').value || '').toLowerCase();
  renderedUserIptv = all.filter((x, idx) => {
    const g = cleanGrp(x.group), num = String(idx + 1).padStart(3, '0');
    return (userIptvGroup === tr('all') || g === userIptvGroup) && ((x.name || '').toLowerCase().includes(q) || g.toLowerCase().includes(q) || num.includes(q));
  });
  c.className = 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5';
  c.innerHTML = renderedUserIptv.slice(0, iptvMaxShow).map((ch, i) => {
    const img = ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'" class="max-h-14 max-w-full object-contain">' : '<span class="text-2xl">📺</span>';
    return '<button onclick="openIptvUser(' + i + ')" class="bg-white rounded-2xl border-2 border-red-600 p-2 aspect-square flex flex-col items-center justify-between text-center shadow"><div class="w-full flex-1 flex items-center justify-center overflow-hidden">' + img + '</div><p class="text-[10px] font-bold text-gray-900 truncate w-full mt-1">' + escapeHtml(ch.name) + '</p></button>';
  }).join('');
  if (mw) mw.classList.toggle('hidden', renderedUserIptv.length <= iptvMaxShow);
}

function renderMatches() {
  const c = document.getElementById('matchesContainer'); if (!c) return;
  if (!matchesList.length) { c.innerHTML = '<div class="card-d text-center py-6 text-blue-300 text-xs col-span-full">...</div>'; return; }
  c.innerHTML = matchesList.map(m => {
    const b = m.status === 'مباشر الآن' ? 'bg-red-600 text-white animate-pulse' : (m.status === 'انتهى' || m.status === 'انتهت' ? 'bg-gray-700 text-gray-300' : 'bg-amber-500/20 text-amber-300');
    const firstLink = String(m.link || '').split('||')[0].trim().replace(/^[^=]+=/, '');
    const btns = m.link ? '<div class="grid grid-cols-2 gap-2 pt-1"><button onclick="openMatchPlayer(\'' + m.id + '\')" class="bg-red-600 text-white text-xs font-bold py-2 rounded-xl">▶️ ' + tr('int') + '</button><a href="' + escapeHtml(safeUrl(firstLink)) + '" target="_blank" class="text-center bg-white/10 text-white border border-white/20 text-xs font-bold py-2 rounded-xl">🌐 ' + tr('ext') + '</a></div>' : '';
    return '<div class="card-d p-4 shadow space-y-2.5"><div class="flex justify-between items-center text-[11px]"><span class="text-blue-300 font-bold">🏆 ' + escapeHtml(m.league || '') + '</span><span class="px-2.5 py-0.5 rounded-full font-bold ' + b + '">' + escapeHtml(m.status) + '</span></div><div class="flex items-center justify-between text-center gap-2 py-1"><div class="flex-1 font-bold text-sm text-white">' + escapeHtml(m.team1) + '</div><div class="bg-blue-900/80 text-yellow-300 font-extrabold text-xs px-3 py-1 rounded-lg border border-blue-700">🕒 ' + escapeHtml(m.matchTime) + '</div><div class="flex-1 font-bold text-sm text-white">' + escapeHtml(m.team2) + '</div></div>' + btns + '</div>';
  }).join('');
}

function renderMedia() {
  const c = document.getElementById('mediaContainer'); if (!c) return;
  const iptvVod = [...iptvSaved, ...iptvImported, ...iptvPresetList, ...iptvLocal].filter(x => x.kind === 'أفلام' || x.kind === 'مسلسلات').map(x => ({ mediaType: x.kind, title: x.name, image: x.logo, link: x.url, description: x.group || '', fromIptv: true }));
  const allMedia = [...mediaList, ...iptvVod], q = (document.getElementById('mediaSearch').value || '').toLowerCase();
  renderedMedia = allMedia.filter(m => (currentMediaType === 'الكل' || m.mediaType === currentMediaType) && ((m.title || '').toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)));
  if (!renderedMedia.length) { c.innerHTML = '<div class="card-d text-center py-10 text-blue-300 text-sm p-6 col-span-full">...</div>'; return; }
  c.innerHTML = renderedMedia.slice(0, 200).map((m, i) => {
    const ic = m.mediaType === 'قنوات' ? '📡' : (m.mediaType === 'مسلسلات' ? '📺' : '🎬');
    const lbl = m.mediaType === 'قنوات' ? tr('ch') : (m.mediaType === 'مسلسلات' ? tr('ser') : tr('mov'));
    const pic = m.image ? '<img src="' + escapeHtml(m.image) + '" onerror="this.style.display=\'none\'" class="w-full aspect-square object-cover bg-black">' : '<div class="w-full aspect-square bg-[#1a224d] flex items-center justify-center text-4xl">' + ic + '</div>';
    return '<article onclick="openMediaIdx(' + i + ')" class="cursor-pointer card-d overflow-hidden shadow flex flex-col justify-between">' + pic + '<div class="p-2.5 space-y-1"><span class="inline-block bg-purple-900 text-purple-200 text-[10px] font-bold px-2 py-0.5 rounded-full">' + ic + ' ' + lbl + '</span><h3 class="font-bold text-xs text-white truncate">' + escapeHtml(m.title) + '</h3></div></article>';
  }).join('');
}

function renderAffiliates() {
  const c = document.getElementById('affiliateContainer'); if (!c) return;
  if (!affList.length) { c.innerHTML = '<div class="card-d text-center py-10 text-blue-300 text-sm p-6 col-span-full">...</div>'; return; }
  c.innerHTML = affList.map(a => {
    const pic = a.image ? '<img src="' + escapeHtml(a.image) + '" onerror="this.style.display=\'none\'" class="w-full aspect-square object-cover bg-black">' : '';
    const disc = a.discount ? '<span class="bg-red-600 text-white font-bold px-2 py-0.5 rounded-full">' + escapeHtml(a.discount) + '</span>' : '';
    return '<article class="card-d overflow-hidden shadow border-amber-500/40 flex flex-col justify-between">' + pic + '<div class="p-4 space-y-2"><div class="flex justify-between items-center text-[11px]"><span class="bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full">🏷️ ' + escapeHtml(a.store || '') + '</span>' + disc + '</div><h3 class="font-bold text-base text-white">' + escapeHtml(a.title) + '</h3><p class="text-yellow-300 font-extrabold text-sm">' + escapeHtml(a.price) + '</p><a href="' + escapeHtml(safeUrl(a.link)) + '" target="_blank" rel="noopener sponsored" class="block w-full text-center bg-orange-500 text-white text-xs font-bold py-2.5 rounded-xl shadow">🛒 ' + tr('buy') + '</a></div></article>';
  }).join('');
}

// ==================== قسم الراديو ====================
let radioHls = null, isRadioPlaying = false;
function getRadioEl() { return document.getElementById('radioAudioEl'); }

async function loadPublicRadios(force) {
  if (!force && radioPublic.length) { renderRadio(); return; }
  const c = document.getElementById('radioContainer');
  if (c && !radioPublic.length && !radioSaved.length) c.innerHTML = '<div class="text-center py-8 text-blue-300 text-xs col-span-full">⏳ جاري جلب محطات الراديو...</div>';
  const sel = document.getElementById('radioCountryFilter') ? document.getElementById('radioCountryFilter').value : 'arabic';
  let query = '/json/stations/search?limit=80&hidebroken=true&is_https=true&order=clickcount&reverse=true';
  if (sel === 'arabic') query += '&language=arabic';
  else if (sel === 'quran' || sel === 'sports' || sel === 'news') query += '&tag=' + encodeURIComponent(sel);
  else if (sel !== 'world') query += '&country=' + encodeURIComponent(sel);

  const hosts = ['https://de1.api.radio-browser.info', 'https://fi1.api.radio-browser.info', 'https://all.api.radio-browser.info'];
  for (const host of hosts) {
    try {
      const r = await fetch(host + query);
      if (!r.ok) continue;
      const arr = await r.json();
      if (Array.isArray(arr) && arr.length) {
        radioPublic = arr.filter(x => x.url_resolved && /^https:\/\//i.test(x.url_resolved)).map(x => ({
          name: (x.name || 'Radio').trim(),
          group: (x.tags ? x.tags.split(',')[0].trim() : '') || x.country || 'راديو',
          logo: x.favicon || '',
          url: x.url_resolved
        }));
        saveCache('radioP', radioPublic);
        radioGroup = tr('all');
        renderRadio();
        return;
      }
    } catch(e) {}
  }
  renderRadio();
}

function setRadioGroup(idx) { radioGroup = radioGroupsArr[idx] || tr('all'); renderRadio(); }

function renderRadio() {
  const c = document.getElementById('radioContainer'); if (!c) return;
  const all = [...radioSaved, ...radioPublic];
  if (!all.length) {
    document.getElementById('radioGroups').innerHTML = '';
    c.innerHTML = '<div class="card-d text-center py-8 text-blue-300 text-xs col-span-full">اضغط «🌍 تحديث المحطات» أو أضف محطات من لوحة الأدمن.</div>';
    return;
  }
  radioGroupsArr = [tr('all'), ...new Set(all.map(x => x.group || 'راديو'))].slice(0, 25);
  if (!radioGroupsArr.includes(radioGroup)) radioGroup = tr('all');
  document.getElementById('radioGroups').innerHTML = radioGroupsArr.map((g, idx) => {
    const cls = radioGroup === g ? 'bg-yellow-400 text-black' : 'bg-[#121833] text-blue-200 border border-blue-800/60';
    return '<button onclick="setRadioGroup(' + idx + ')" class="' + cls + ' px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap">' + escapeHtml(g) + '</button>';
  }).join('');
  const q = (document.getElementById('radioSearch') ? document.getElementById('radioSearch').value : '').toLowerCase();
  renderedRadio = all.filter(x => (radioGroup === tr('all') || (x.group || 'راديو') === radioGroup) && ((x.name || '').toLowerCase().includes(q) || (x.group || '').toLowerCase().includes(q)));
  c.innerHTML = renderedRadio.slice(0, 120).map((r, i) => {
    const act = i === activeRadioIdx && isRadioPlaying;
    const img = r.logo ? '<img src="' + escapeHtml(r.logo) + '" onerror="this.style.display=\'none\'" class="w-12 h-12 rounded-xl object-cover bg-white shrink-0">' : '<div class="w-12 h-12 rounded-xl bg-purple-900/60 flex items-center justify-center text-2xl shrink-0">📻</div>';
    return '<button onclick="playRadioIdx(' + i + ')" class="card-d p-2.5 flex items-center gap-2.5 text-right ' + (act ? 'border-yellow-400 bg-purple-950/60' : '') + '">' + img + '<div class="min-w-0 flex-1"><p class="text-xs font-bold text-white truncate">' + escapeHtml(r.name) + '</p><p class="text-[10px] text-blue-300 truncate">' + escapeHtml(r.group || 'راديو') + '</p></div><span class="text-sm shrink-0">' + (act ? '🔊' : '▶️') + '</span></button>';
  }).join('');
}

function updateRadioBarUI(title, sub, logo) {
  const bar = document.getElementById('radioBar'), lg = document.getElementById('radioBarLogo'), eq = document.getElementById('radioEq'), btn = document.getElementById('radioPlayPauseBtn');
  if (!bar) return;
  bar.classList.remove('hidden');
  document.getElementById('radioBarTitle').innerText = title || 'Radio';
  document.getElementById('radioBarSub').innerText = sub || 'LIVE';
  if (logo) { lg.src = logo; lg.classList.remove('hidden'); lg.style.display = 'block'; } else lg.classList.add('hidden');
  if (eq) eq.classList.toggle('hidden', !isRadioPlaying);
  if (btn) btn.innerText = isRadioPlaying ? '⏸️' : '▶️';
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: title || 'LIVE TV Radio', artist: sub || 'Radio', album: 'LIVE TV', artwork: logo ? [{ src: logo, sizes: '256x256', type: 'image/png' }] : [] });
      navigator.mediaSession.setActionHandler('play', () => toggleRadioPlay(true));
      navigator.mediaSession.setActionHandler('pause', () => toggleRadioPlay(false));
      navigator.mediaSession.setActionHandler('previoustrack', prevRadio);
      navigator.mediaSession.setActionHandler('nexttrack', nextRadio);
    }
  } catch(e) {}
}

function playDirectRadioUrl(url, title, sub, logo) {
  const a = getRadioEl(); if (!a) return;
  if (radioHls) { radioHls.destroy(); radioHls = null; }
  const clean = safeUrl(url);
  if (/\.m3u8(\?|$)/i.test(clean) && window.Hls && Hls.isSupported()) {
    a.setAttribute('crossorigin', 'anonymous');
    radioHls = new Hls(); radioHls.loadSource(clean); radioHls.attachMedia(a);
    radioHls.on(Hls.Events.MANIFEST_PARSED, () => a.play().catch(() => {}));
  } else {
    a.removeAttribute('crossorigin');
    a.src = clean; a.play().catch(() => {});
  }
  isRadioPlaying = true;
  updateRadioBarUI(title, sub, logo);
  renderRadio();
}

function playRadioIdx(i) {
  const st = renderedRadio[i]; if (!st) return;
  activeRadioIdx = i;
  playDirectRadioUrl(st.url, st.name, st.group || 'راديو', st.logo);
}
function toggleRadioPlay(forceState) {
  const a = getRadioEl(); if (!a) return;
  const playIt = forceState !== undefined ? forceState : a.paused;
  if (playIt) { a.play().catch(() => {}); isRadioPlaying = true; } else { a.pause(); isRadioPlaying = false; }
  const eq = document.getElementById('radioEq'), btn = document.getElementById('radioPlayPauseBtn');
  if (eq) eq.classList.toggle('hidden', !isRadioPlaying);
  if (btn) btn.innerText = isRadioPlaying ? '⏸️' : '▶️';
  renderRadio();
}
function prevRadio() { if (renderedRadio.length) playRadioIdx((activeRadioIdx - 1 + renderedRadio.length) % renderedRadio.length); }
function nextRadio() { if (renderedRadio.length) playRadioIdx((activeRadioIdx + 1) % renderedRadio.length); }
function pauseRadio() { const a = getRadioEl(); if (a && !a.paused) { a.pause(); isRadioPlaying = false; const eq = document.getElementById('radioEq'), btn = document.getElementById('radioPlayPauseBtn'); if (eq) eq.classList.add('hidden'); if (btn) btn.innerText = '▶️'; } }
function stopRadio() {
  const a = getRadioEl(); if (radioHls) { radioHls.destroy(); radioHls = null; }
  if (a) { a.pause(); a.src = ''; }
  isRadioPlaying = false; activeRadioIdx = -1;
  const bar = document.getElementById('radioBar'); if (bar) bar.classList.add('hidden');
  renderRadio();
}
function handleLocalRadioFile(e) {
  const f = e.target.files[0]; if (!f) return;
  playDirectRadioUrl(URL.createObjectURL(f), f.name, 'ملف صوتي أوفلاين');
  e.target.value = '';
}

if (db) {
  db.collection('media').orderBy('createdAt', 'desc').onSnapshot(s => { mediaList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('media', mediaList); renderMedia(); }, () => {});
  db.collection('matches').orderBy('createdAt', 'desc').onSnapshot(s => { matchesList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('matches', matchesList); renderMatches(); }, () => {});
  db.collection('affiliates').orderBy('createdAt', 'desc').onSnapshot(s => { affList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('aff', affList); renderAffiliates(); }, () => {});
  db.collection('iptv').orderBy('createdAt', 'desc').onSnapshot(s => { iptvSaved = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('iptvS', iptvSaved); renderUserIptv(); renderMedia(); }, () => {});
  db.collection('radio').orderBy('createdAt', 'desc').onSnapshot(s => { radioSaved = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('radioS', radioSaved); renderRadio(); }, () => {});
  ['iptv_playlist','iptv_playlist_1','iptv_playlist_2','iptv_playlist_3','iptv_playlist_4'].forEach((docName, idx) => {
    db.collection('settings').doc(docName).onSnapshot(doc => { iptvShards[idx] = (doc.exists && Array.isArray(doc.data().channels)) ? doc.data().channels : []; rebuildImportedIptv(); }, () => {});
  });
  db.collection('settings').doc('app').onSnapshot(doc => { if (doc.exists) { appSettings = doc.data(); saveCache('settings', appSettings); applyAppSettings(); } }, () => {});
}

hydrateOfflineDB();
applyLang();
if (appSettings) applyAppSettings();
