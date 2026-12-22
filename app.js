// إلا بغيتي زر فيسبوك يبان ديما حتى قبل ما توصل إعدادات Firebase، حط رابط صفحتك ولا اللايف هنا
const DEFAULT_FACEBOOK_URL = "";
const firebaseConfig = { apiKey: "AIzaSyBja0Ng4hAkEn6h1vOkmaeLFccxLZ8BciI", authDomain: "ourika-shopping.firebaseapp.com", projectId: "ourika-shopping", storageBucket: "ourika-shopping.firebasestorage.app", messagingSenderId: "97880001234", appId: "1:97880001234:android:2076d4d4a6f49a9bb03b0b" };
const APP_VERSION = "2.0";

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(function(){});
}

function saveCache(k, v) {
  try { localStorage.setItem('livetv_' + k, JSON.stringify(v)); }
  catch(e) {
    try { if (Array.isArray(v)) localStorage.setItem('livetv_' + k, JSON.stringify(v.slice(0, 500))); } catch(e2) {}
  }
}
function loadCache(k, def) { try { const v = localStorage.getItem('livetv_' + k); return v ? JSON.parse(v) : def; } catch(e) { return def; } }

let db = null;
let mediaList = loadCache('media', []);
let matchesList = loadCache('matches', []);
let affList = loadCache('aff', []);
let iptvSaved = loadCache('iptvS', []);
let iptvImported = loadCache('iptvI', []);
let iptvLocal = loadCache('iptvL', []);
let renderedMedia = [], renderedUserIptv = [];
let userIptvGroupsArr = ['الكل'], userIptvGroup = 'الكل', iptvViewMode = 'list';
let activeIptvUrl = '', activeIptvIdx = -1;
let favUrls = loadCache('favs', []);
let appSettings = loadCache('settings', null);
let hlsInst = null, mtsInst = null, inlineHls = null, inlineMts = null;
let currentMediaType = 'الكل';
let star6Mode = loadCache('star6', false);
let firebaseStarted = false, firebaseReady = false;

function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, function(m) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }
function safeUrl(u) { u = String(u || '').trim(); if (!u || /^javascript:/i.test(u)) return '#'; return /^https?:\/\//i.test(u) ? u : 'https://' + u; }
function isFbUrl(u) { return /(^|\.)【entity-facebook¦canonical_name=Facebook】\.com/i.test(String(u || '')) || /fb\.watch/i.test(String(u || '')); }
function fbLinkOf(item) {
  if (!item) return '';
  const direct = item.facebookLink || item.fbLink || item.facebookUrl || item.liveFacebookUrl || '';
  if (direct) return safeUrl(direct);
  if (isFbUrl(item.link)) return safeUrl(item.link);
  if (isFbUrl(item.liveUrl)) return safeUrl(item.liveUrl);
  if (isFbUrl(item.url)) return safeUrl(item.url);
  return '';
}
function liveFbUrl() {
  const fromSettings = appSettings ? fbLinkOf(appSettings) : '';
  return fromSettings || (DEFAULT_FACEBOOK_URL ? safeUrl(DEFAULT_FACEBOOK_URL) : '');
}
function openFacebook(url) {
  if (!url || url === '#') { alert('ما كاينش رابط فيسبوك لهاد البث. زيد facebookLink فالإعدادات.'); return; }
  location.href = safeUrl(url);
}
function openLiveFacebook() { openFacebook(liveFbUrl()); }
function openMatchFacebook(id) { const m = matchesList.find(function(x){ return x.id === id; }); openFacebook(fbLinkOf(m)); }
function openMediaFacebook(idx) { openFacebook(fbLinkOf(renderedMedia[idx])); }

function updateOnlineUI() {
  document.getElementById('offlineBanner').classList.toggle('hidden', navigator.onLine);
}
function renderStar6UI(hint) {
  const btn = document.getElementById('star6Btn');
  const banner = document.getElementById('star6Banner');
  btn.classList.toggle('active', !!star6Mode);
  btn.innerText = star6Mode ? '*6 خدام' : '*6 فيسبوك';
  if (star6Mode) {
    banner.innerHTML = '📘 وضع *6 فيسبوك خدام: المشاهدة غادي تفتح ففيسبوك، والقنوات m3u8 خاصها إنترنت عام.';
    banner.classList.remove('hidden');
  } else if (hint) {
    banner.innerHTML = 'يبدو أن الإنترنت العام ما خدامش، يمكن راك بعرض *6. <button onclick="setStar6(true)">فعل وضع *6</button>';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}
function setStar6(on) {
  star6Mode = !!on;
  saveCache('star6', star6Mode);
  renderStar6UI(false);
  applyAppSettings();
  renderMatches();
  renderMedia();
}
function toggleStar6() { setStar6(!star6Mode); }
window.addEventListener('online', function() { updateOnlineUI(); initFirebase(); });
window.addEventListener('offline', updateOnlineUI);

function loadScript(src) {
  return new Promise(function(resolve, reject) {
    const s = document.createElement('script');
    const timer = setTimeout(function(){ reject(new Error('timeout')); }, 8000);
    s.src = src;
    s.onload = function(){ clearTimeout(timer); resolve(); };
    s.onerror = function(){ clearTimeout(timer); reject(new Error('load')); };
    document.head.appendChild(s);
  });
}

async function initFirebase() {
  if (firebaseStarted || !navigator.onLine) return;
  firebaseStarted = true;
  try {
    if (typeof firebase === 'undefined') {
      await loadScript('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js');
    }
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    firebaseReady = true;
    const onErr = function(){ if (!star6Mode) renderStar6UI(true); };
    db.collection('media').orderBy('createdAt', 'desc').onSnapshot(function(s){ mediaList = s.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); }); saveCache('media', mediaList); renderMedia(); }, onErr);
    db.collection('matches').orderBy('createdAt', 'desc').onSnapshot(function(s){ matchesList = s.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); }); saveCache('matches', matchesList); renderMatches(); }, onErr);
    db.collection('affiliates').orderBy('createdAt', 'desc').onSnapshot(function(s){ affList = s.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); }); saveCache('aff', affList); renderAffiliates(); }, onErr);
    db.collection('iptv').orderBy('createdAt', 'desc').onSnapshot(function(s){ iptvSaved = s.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); }); saveCache('iptvS', iptvSaved); renderUserIptv(); renderMedia(); }, onErr);
    db.collection('settings').doc('iptv_playlist').onSnapshot(function(doc){ if (doc.exists && Array.isArray(doc.data().channels)) { iptvImported = doc.data().channels; saveCache('iptvI', iptvImported); renderUserIptv(); renderMedia(); } }, onErr);
    db.collection('settings').doc('app').onSnapshot(function(doc){ if (doc.exists) { appSettings = doc.data(); saveCache('settings', appSettings); applyAppSettings(); } }, onErr);
  } catch(e) {
    firebaseStarted = false;
    if (!star6Mode) renderStar6UI(true);
  }
}

function switchTab(tab) {
  ['matches','media','iptv','affiliate'].forEach(function(t){
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
    document.getElementById('nav-' + t).classList.toggle('active', t === tab);
  });
}
function setMediaType(tp) {
  currentMediaType = tp;
  document.querySelectorAll('.mtype-btn').forEach(function(b){
    b.classList.toggle('active', b.getAttribute('data-mtype') === tp);
  });
  renderMedia();
}function toggleTvFull() {
  const el = document.documentElement;
  if (!document.fullscreenElement) {
    if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } else document.exitFullscreen().catch(function(){});
}

function watchButtonsHtml(fbOnclick, internalOnclick, externalUrl, hasInternal) {
  const parts = [];
  if (fbOnclick) parts.push('<button onclick="' + fbOnclick + '" class="btn btn-fb">📘 مشاهدة في فيسبوك *6</button>');
  if (!star6Mode && hasInternal) parts.push('<button onclick="' + internalOnclick + '" class="btn btn-red">▶️ مشغل داخلي</button>');
  if (!star6Mode && externalUrl && !isFbUrl(externalUrl)) parts.push('<a href="' + escapeHtml(safeUrl(externalUrl)) + '" target="_blank" class="btn btn-ghost">🌐 مشغل خارجي</a>');
  if (!parts.length) parts.push('<div class="btn btn-note">خاص إنترنت عام، ولا زيد رابط فيسبوك لهاد البث</div>');
  return '<div class="btn-row' + (parts.length === 1 ? ' one' : '') + '">' + parts.join('') + '</div>';
}

function applyAppSettings() {
  const fb = liveFbUrl();
  const liveOk = !!fb || !!(appSettings && appSettings.liveEnabled && appSettings.liveUrl);
  document.getElementById('liveNoticeBtn').classList.toggle('hidden', !liveOk);
  document.getElementById('liveBox').classList.toggle('hidden', !liveOk);
  if (liveOk) {
    document.getElementById('liveTitle').innerText = (appSettings && appSettings.liveTitle) || 'البث المباشر في فيسبوك';
    const lImg = document.getElementById('liveImg');
    if (appSettings && appSettings.liveImage) { lImg.src = appSettings.liveImage; lImg.classList.remove('hidden'); }
    else lImg.classList.add('hidden');
    document.getElementById('liveButtons').innerHTML = watchButtonsHtml(
      fb ? 'openLiveFacebook()' : '',
      'openLivePlayer()',
      appSettings ? appSettings.liveUrl : '',
      !!(appSettings && appSettings.liveUrl)
    );
  }
  if (!appSettings) return;
  window.LIVETV_ADMOB = { appId: appSettings.admobAppId || '', appOpenId: appSettings.admobAppOpenId || '', bannerId: appSettings.admobBannerId || '', interstitialId: appSettings.admobInterstitialId || '', rewardedId: appSettings.admobRewardedId || '', rewardedInterstitialId: appSettings.admobRewardedInterstitialId || '', nativeId: appSettings.admobNativeId || '' };
  if (window.AndroidAds && appSettings.adsEnabled) {
    try {
      if (window.AndroidAds.initAll) window.AndroidAds.initAll(JSON.stringify(window.LIVETV_ADMOB));
      else if (appSettings.admobBannerId && window.AndroidAds.loadBanner) window.AndroidAds.loadBanner(appSettings.admobBannerId);
    } catch(e) {}
  }
  const slot = document.getElementById('adBannerSlot');
  if (!star6Mode && appSettings.adsEnabled && (appSettings.adBannerImg || appSettings.adBannerText)) {
    slot.classList.remove('hidden');
    document.getElementById('adBannerLink').href = safeUrl(appSettings.adBannerLink);
    const img = document.getElementById('adBannerImg'), txt = document.getElementById('adBannerText');
    if (appSettings.adBannerImg) { img.src = appSettings.adBannerImg; img.classList.remove('hidden'); } else img.classList.add('hidden');
    if (appSettings.adBannerText) { txt.innerText = appSettings.adBannerText; txt.classList.remove('hidden'); } else txt.classList.add('hidden');
    document.getElementById('admobTag').innerText = (appSettings.admobBannerId || appSettings.admobAppId) ? 'AdMob Ready' : '';
  } else slot.classList.add('hidden');
  checkAppUpdate(false);
}

function checkAppUpdate(manual) {
  if (!appSettings || !appSettings.updateEnabled) { if (manual) alert('✅ تطبيق LIVE TV محدث (' + APP_VERSION + ')'); return; }
  if (appSettings.latestVersion && appSettings.latestVersion !== APP_VERSION) {
    document.getElementById('updateVerText').innerText = 'الإصدار الجديد: ' + appSettings.latestVersion;
    document.getElementById('updateMsgText').innerText = appSettings.updateMessage || 'يتوفر تحديث جديد.';
    document.getElementById('updateLinkBtn').href = safeUrl(appSettings.updateUrl);
    document.getElementById('updateLaterBtn').classList.toggle('hidden', !!appSettings.forceUpdate);
    document.getElementById('updateModal').classList.remove('hidden');
  } else if (manual) alert('✅ أنت تستخدم أحدث إصدار (' + APP_VERSION + ')');
}function stopStream(isIn) {
  if (isIn) {
    if (inlineHls) { inlineHls.destroy(); inlineHls = null; }
    if (inlineMts) { inlineMts.destroy(); inlineMts = null; }
  } else {
    if (hlsInst) { hlsInst.destroy(); hlsInst = null; }
    if (mtsInst) { mtsInst.destroy(); mtsInst = null; }
  }
}

async function attachVideo(box, rawUrl, qSel, isStream, isIn) {
  let url = safeUrl(rawUrl);
  stopStream(isIn);
  if (isFbUrl(url)) { openFacebook(url); return; }
  if (/dropbox\.com/i.test(url)) url = url.replace(/([?&])dl=0/i, '$1raw=1');
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  const dm = url.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)/);
  const tt = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  const gd = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (yt) box.innerHTML = '<iframe src="https://www.youtube.com/embed/' + yt[1] + '?autoplay=1&rel=0" allowfullscreen allow="autoplay; encrypted-media; fullscreen"></iframe>';
  else if (vm) box.innerHTML = '<iframe src="https://player.vimeo.com/video/' + vm[1] + '?autoplay=1" allowfullscreen allow="autoplay; fullscreen"></iframe>';
  else if (dm) box.innerHTML = '<iframe src="https://www.dailymotion.com/embed/video/' + dm[1] + '?autoplay=1" allowfullscreen allow="autoplay"></iframe>';
  else if (tt) box.innerHTML = '<iframe src="https://www.tiktok.com/embed/v2/' + tt[1] + '" allowfullscreen></iframe>';
  else if (gd) box.innerHTML = '<iframe src="https://drive.google.com/file/d/' + gd[1] + '/preview" allowfullscreen></iframe>';
  else if (/\.ts(\?|$)/i.test(url)) {
    try { if (!window.mpegts) await loadScript('https://cdn.jsdelivr.net/npm/mpegts.js@1/dist/mpegts.min.js'); } catch(e) {}
    if (window.mpegts && mpegts.isSupported()) {
      box.innerHTML = '<video controls autoplay playsinline></video>';
      const m = mpegts.createPlayer({ type: 'mpegts', isLive: true, url: url });
      m.attachMediaElement(box.firstChild); m.load(); m.play();
      if (isIn) inlineMts = m; else mtsInst = m;
    } else box.innerHTML = '<video src="' + escapeHtml(url) + '" controls autoplay playsinline></video>';
  } else if ((/\.m3u8(\?|$)/i.test(url) || isStream) && !/\.(mp4|webm|mov|mkv)(\?|$)/i.test(url)) {
    try { if (!window.Hls) await loadScript('https://cdn.jsdelivr.net/npm/hls.js@1'); } catch(e) {}
    box.innerHTML = '<video controls autoplay playsinline></video>';
    const v = box.firstChild;
    if (window.Hls && Hls.isSupported()) {
      const h = new Hls(); h.loadSource(url); h.attachMedia(v);
      if (isIn) inlineHls = h; else hlsInst = h;
      h.on(Hls.Events.MANIFEST_PARSED, function(){
        if (h.levels && h.levels.length > 1) {
          qSel.innerHTML = '<option value="-1">⚙️ تلقائي</option>' + h.levels.map(function(l,i){ return '<option value="' + i + '">' + (l.height ? l.height + 'p' : 'جودة ' + (i+1)) + '</option>'; }).join('');
          qSel.classList.remove('hidden');
        }
      });
      h.on(Hls.Events.ERROR, function(ev, data){ if (data.fatal) v.src = url; });
    } else v.src = url;
  } else if (/\.(mp4|webm|ogg|mov|m4v|mkv|3gp)(\?|$)/i.test(url) || isStream) {
    box.innerHTML = '<video src="' + escapeHtml(url) + '" controls autoplay playsinline></video>';
  } else {
    box.innerHTML = '<iframe src="' + escapeHtml(url) + '" allowfullscreen style="background:#fff"></iframe>';
  }
}

function openLivePlayer() {
  if (!appSettings || !appSettings.liveUrl) return;
  if (isFbUrl(appSettings.liveUrl)) { openFacebook(appSettings.liveUrl); return; }
  openPlayer(appSettings.liveUrl, appSettings.liveTitle || 'البث المباشر', { hd: appSettings.liveUrl, sd: appSettings.liveUrl480, low: appSettings.liveUrl360 });
}
function openMediaIdx(idx) { const m = renderedMedia[idx]; if (m) openPlayer(m.link, m.title, { hd: m.link, sd: m.link480, low: m.link360 }, !!m.fromIptv); }
function openMatchPlayer(id) { const m = matchesList.find(function(x){ return x.id === id; }); if (m && m.link) openPlayer(m.link, m.team1 + ' 🆚 ' + m.team2, { hd: m.link, sd: m.link480, low: m.link360 }); }
function openPlayer(rawUrl, title, quals, isStream) {
  if (isFbUrl(rawUrl)) { openFacebook(rawUrl); return; }
  stopStream(true);
  document.getElementById('iptvInlineBox').innerHTML = '📺 الريسفر، اختر قناة من القائمة';
  const qSel = document.getElementById('qualitySelect');
  qSel.classList.add('hidden'); qSel.innerHTML = '';
  document.getElementById('playerTitle').innerText = title || 'المشغل الداخلي';
  if (quals && (quals.sd || quals.low) && !/\.m3u8(\?|$)/i.test(rawUrl)) {
    let o = '<option value="' + escapeHtml(safeUrl(quals.hd)) + '">HD رئيسية</option>';
    if (quals.sd) o += '<option value="' + escapeHtml(safeUrl(quals.sd)) + '">480p</option>';
    if (quals.low) o += '<option value="' + escapeHtml(safeUrl(quals.low)) + '">360p</option>';
    qSel.innerHTML = o; qSel.classList.remove('hidden');
  }
  document.getElementById('playerExtLink').href = safeUrl(rawUrl);
  document.getElementById('playerModal').classList.remove('hidden');
  attachVideo(document.getElementById('playerContainer'), rawUrl, qSel, isStream, false);
}
function changeQuality(val) {
  if (hlsInst && !isNaN(val) && val.indexOf('http') !== 0) hlsInst.currentLevel = parseInt(val, 10);
  else if (val && val.indexOf('http') === 0) attachVideo(document.getElementById('playerContainer'), val, document.getElementById('qualitySelect'), false, false);
}
function toggleExpandPlayer() {
  const b = document.getElementById('playerModalBox'), btn = document.getElementById('expandBtn');
  const exp = b.classList.toggle('player-expanded');
  btn.innerText = exp ? '⤡ تصغير' : '⤢ تكبير';
}
function togglePlayerFull() {
  const box = document.getElementById('playerModalBox');
  if (!document.fullscreenElement) {
    if (box.requestFullscreen) box.requestFullscreen();
    else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen();
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function(){});
  } else document.exitFullscreen().catch(function(){});
}
function closePlayer() {
  stopStream(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(function(){});
  document.getElementById('playerModalBox').classList.remove('player-expanded');
  document.getElementById('expandBtn').innerText = '⤢ تكبير';
  document.getElementById('playerContainer').innerHTML = '';
  document.getElementById('playerModal').classList.add('hidden');
}
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape') { closePlayer(); document.getElementById('updateModal').classList.add('hidden'); }
});

function toggleIptvView() {
  iptvViewMode = iptvViewMode === 'list' ? 'grid' : 'list';
  document.getElementById('iptvViewBtn').innerText = iptvViewMode === 'list' ? '⊞ شبكة' : '☰ ريسفر';
  renderUserIptv();
}
function setUserIptvGroup(idx) { userIptvGroup = userIptvGroupsArr[idx] || 'الكل'; renderUserIptv(); }
function toggleFavIptv(ev, idx) {
  ev.stopPropagation();
  const ch = renderedUserIptv[idx]; if (!ch) return;
  const i = favUrls.indexOf(ch.url);
  if (i >= 0) favUrls.splice(i, 1); else favUrls.push(ch.url);
  saveCache('favs', favUrls); renderUserIptv();
}
function handleLocalM3u(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = function(ev){
    const lines = String(ev.target.result || '').split(/\r?\n/), list = [];
    let cur = null;
    lines.forEach(function(raw){
      const l = raw.trim(); if (!l) return;
      if (l.indexOf('#EXTINF:') === 0) {
        cur = { kind: 'قنوات', name: l.split(',').slice(1).join(',').trim() || 'قناة',
          group: (l.match(/group-title="([^"]*)"/i) || [])[1] || 'ملفي',
          logo: (l.match(/tvg-logo="([^"]*)"/i) || [])[1] || '' };
      } else if (l[0] !== '#' && /^https?:\/\//i.test(l)) {
        list.push({ kind: 'قنوات', name: cur ? cur.name : 'قناة', group: cur ? cur.group : 'ملفي', logo: cur ? cur.logo : '', url: l });
        cur = null;
      }
    });
    if (list.length) { iptvLocal = list; saveCache('iptvL', list.slice(0, 500)); renderUserIptv(); alert('✅ تم تشغيل ' + list.length + ' قناة!'); }
    else alert('❌ الملف غير صالح.');
  };
  r.readAsText(f);
}function renderUserIptv() {
  const all = iptvSaved.concat(iptvImported, iptvLocal).filter(function(x){ return !x.kind || x.kind === 'قنوات'; });
  const c = document.getElementById('iptvUserContainer'); if (!c) return;
  if (!all.length) {
    document.getElementById('userIptvGroups').innerHTML = '';
    c.className = 'channels';
    c.innerHTML = '<div class="empty">لا توجد قنوات مضافة حالياً.</div>';
    return;
  }
  const cleanGrp = function(g){ return (!g || String(g).toUpperCase() === 'IPTV') ? 'عامة' : g; };
  const groups = [];
  all.forEach(function(x){ const g = cleanGrp(x.group); if (groups.indexOf(g) === -1) groups.push(g); });
  userIptvGroupsArr = ['الكل', '⭐ المفضلة'].concat(groups).slice(0, 30);
  document.getElementById('userIptvGroups').innerHTML = userIptvGroupsArr.map(function(g, idx){
    return '<button onclick="setUserIptvGroup(' + idx + ')" class="chip' + (userIptvGroup === g ? ' active-yellow' : '') + '">' + escapeHtml(g) + '</button>';
  }).join('');
  const q = (document.getElementById('iptvUserSearch').value || '').toLowerCase();
  renderedUserIptv = all.filter(function(x, idx){
    const g = cleanGrp(x.group), num = String(idx + 1).padStart(3, '0');
    const mg = userIptvGroup === 'الكل' ? true : (userIptvGroup === '⭐ المفضلة' ? favUrls.indexOf(x.url) !== -1 : g === userIptvGroup);
    return mg && ((x.name || '').toLowerCase().indexOf(q) !== -1 || g.toLowerCase().indexOf(q) !== -1 || num.indexOf(q) !== -1);
  });
  if (iptvViewMode === 'grid') {
    c.className = 'channels grid';
    c.innerHTML = renderedUserIptv.slice(0, 300).map(function(ch, i){
      return '<div onclick="playInlineIptv(' + i + ')" class="channel-card' + (activeIptvUrl === ch.url ? ' active' : '') + '"><div class="box">' +
        (ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'">' : '<span style="font-size:20px">📺</span>') +
        '</div><p>' + escapeHtml(ch.name) + '</p></div>';
    }).join('');
  } else {
    c.className = 'channels';
    c.innerHTML = renderedUserIptv.slice(0, 300).map(function(ch, i){
      const act = activeIptvUrl === ch.url, fav = favUrls.indexOf(ch.url) !== -1, num = String(i + 1).padStart(3, '0');
      return '<div onclick="playInlineIptv(' + i + ')" class="channel' + (act ? ' active' : '') + '">' +
        '<span class="ch-num">' + num + '</span>' +
        '<span class="ch-logo">' + (ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'">' : '📺') + '</span>' +
        '<span class="ch-name">' + escapeHtml(ch.name) + '</span>' +
        '<button onclick="toggleFavIptv(event,' + i + ')" class="fav">' + (fav ? '⭐' : '☆') + '</button></div>';
    }).join('');
  }
}

function playInlineIptv(idx) {
  const ch = renderedUserIptv[idx]; if (!ch) return;
  activeIptvIdx = idx; activeIptvUrl = ch.url; renderUserIptv();
  document.getElementById('osdNum').innerText = 'CH ' + String(idx + 1).padStart(3, '0');
  document.getElementById('osdGroup').innerText = (!ch.group || String(ch.group).toUpperCase() === 'IPTV') ? 'عامة' : ch.group;
  document.getElementById('iptvNowTitle').innerText = ch.name;
  const fb = fbLinkOf(ch);
  if (fb) { openFacebook(fb); return; }
  if (star6Mode) {
    stopStream(true);
    document.getElementById('iptvInlineBox').innerHTML = '📘 راك بوضع *6 فيسبوك. هاد القناة m3u8 خاصها إنترنت عام، شوف اللايف من زر فيسبوك فالمباريات.';
    return;
  }
  const qSel = document.getElementById('iptvInlineQuality'), ext = document.getElementById('iptvInlineExt');
  ext.href = safeUrl(ch.url); ext.classList.remove('hidden');
  qSel.classList.add('hidden'); qSel.innerHTML = '';
  attachVideo(document.getElementById('iptvInlineBox'), ch.url, qSel, true, true);
}
function prevChannel() { if (renderedUserIptv.length) playInlineIptv((activeIptvIdx - 1 + renderedUserIptv.length) % renderedUserIptv.length); }
function nextChannel() { if (renderedUserIptv.length) playInlineIptv((activeIptvIdx + 1) % renderedUserIptv.length); }
function changeInlineQuality(v) { if (inlineHls) inlineHls.currentLevel = parseInt(v, 10); }
function openInlineFullscreen() {
  const w = document.getElementById('iptvInlineBox');
  if (!document.fullscreenElement) {
    if (w.requestFullscreen) w.requestFullscreen();
    else if (w.webkitRequestFullscreen) w.webkitRequestFullscreen();
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function(){});
  } else document.exitFullscreen().catch(function(){});
}

function renderMatches() {
  const c = document.getElementById('matchesContainer'); if (!c) return;
  if (!matchesList.length) { c.innerHTML = '<div class="card empty">لا توجد مباريات محفوظة حالياً. افتح التطبيق مرة بالإنترنت العام باش يتحفظو.</div>'; return; }
  c.innerHTML = matchesList.map(function(m){
    const st = m.status === 'مباشر الآن' ? 'status live' : ((m.status === 'انتهى' || m.status === 'انتهت') ? 'status done' : 'status');
    const fb = fbLinkOf(m);
    return '<div class="card match">' +
      '<div class="match-top"><span class="league">🏆 ' + escapeHtml(m.league || 'مباراة') + '</span><span class="' + st + '">' + escapeHtml(m.status || '') + '</span></div>' +
      '<div class="teams"><div class="team">' + escapeHtml(m.team1) + '</div><div class="match-time">🕒 ' + escapeHtml(m.matchTime || '') + '</div><div class="team">' + escapeHtml(m.team2) + '</div></div>' +
      watchButtonsHtml(fb ? "openMatchFacebook('" + m.id + "')" : '', "openMatchPlayer('" + m.id + "')", m.link || '', !!m.link) +
      '</div>';
  }).join('');
}

function renderMedia() {
  const c = document.getElementById('mediaContainer'); if (!c) return;
  const iptvVod = iptvSaved.concat(iptvImported)
    .filter(function(x){ return x.kind === 'أفلام' || x.kind === 'مسلسلات'; })
    .map(function(x){ return { mediaType: x.kind, title: x.name, image: x.logo, link: x.url, description: x.group || '', facebookLink: x.facebookLink || '', fromIptv: true }; });
  const allMedia = mediaList.concat(iptvVod);
  const q = (document.getElementById('mediaSearch').value || '').toLowerCase();
  renderedMedia = allMedia.filter(function(m){
    return (currentMediaType === 'الكل' || m.mediaType === currentMediaType) &&
      ((m.title || '').toLowerCase().indexOf(q) !== -1 || (m.description || '').toLowerCase().indexOf(q) !== -1);
  });
  if (!renderedMedia.length) { c.innerHTML = '<div class="card empty">لا توجد أفلام أو مسلسلات محفوظة حالياً.</div>'; return; }
  c.innerHTML = renderedMedia.slice(0, 200).map(function(m, i){
    const ic = m.mediaType === 'قنوات' ? '📡' : (m.mediaType === 'مسلسلات' ? '📺' : '🎬');
    const fb = fbLinkOf(m);
    return '<article class="card media-card">' +
      (m.image ? '<img src="' + escapeHtml(m.image) + '" onerror="this.style.display=\'none\'" class="poster">' : '') +
      '<div class="media-body"><span class="tag">' + ic + ' ' + escapeHtml(m.mediaType || '') + '</span>' +
      '<h3 class="media-title">' + escapeHtml(m.title) + '</h3>' +
      (m.description ? '<p class="desc">' + escapeHtml(m.description) + '</p>' : '') +
      '<div class="spacer"></div>' +
      watchButtonsHtml(fb ? 'openMediaFacebook(' + i + ')' : '', 'openMediaIdx(' + i + ')', m.link || '', !!m.link) +
      '</div></article>';
  }).join('');
}

function renderAffiliates() {
  const c = document.getElementById('affiliateContainer'); if (!c) return;
  if (!affList.length) { c.innerHTML = '<div class="card empty">لا توجد عروض أفلييت مضافة حالياً.</div>'; return; }
  c.innerHTML = affList.map(function(a){
    return '<article class="card media-card">' +
      (a.image ? '<img src="' + escapeHtml(a.image) + '" onerror="this.style.display=\'none\'" class="poster">' : '') +
      '<div class="media-body">' +
      '<div style="display:flex;justify-content:space-between;font-size:11px"><span class="tag" style="background:rgba(245,158,11,.2);color:#fcd34d">🏷️ ' + escapeHtml(a.store || 'عرض خاص') + '</span>' +
      (a.discount ? '<span class="tag" style="background:#dc2626;color:#fff">' + escapeHtml(a.discount) + '</span>' : '') + '</div>' +
      '<h3 class="media-title">' + escapeHtml(a.title) + '</h3><p class="price">' + escapeHtml(a.price || '') + '</p>' +
      '<div class="spacer"></div>' +
      '<a href="' + escapeHtml(safeUrl(a.link)) + '" target="_blank" rel="noopener sponsored" class="btn" style="background:#f97316">🛒 اشتري العرض الآن</a>' +
      '</div></article>';
  }).join('');
}

function safeInit(fn) { try { fn(); } catch(e) { console.warn(e); } }
safeInit(updateOnlineUI);
safeInit(function(){ renderStar6UI(false); });
safeInit(renderMatches);
safeInit(renderMedia);
safeInit(renderUserIptv);
safeInit(renderAffiliates);
safeInit(applyAppSettings);
window.__LIVETV_READY = true;
safeInit(initFirebase);
setTimeout(function(){
  if (!matchesList.length && !firebaseReady) {
    var c = document.getElementById('matchesContainer');
    if (c) c.innerHTML = '<div class="card empty">⚠️ المباريات ما وصلاتش من Firebase.<br>إلا راك بـ *6، Firebase ما غاديش يخدم، خاص المباريات تكون محفوظة من قبل ولا رابط فيسبوك.<br><br><button onclick="location.reload()" class="btn btn-red">🔄 عاود المحاولة</button></div>';
    if (!star6Mode) renderStar6UI(true);
  }
}, 9000);
