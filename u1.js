window.onerror = function() {
  var b = document.getElementById('offlineBanner');
  if (b && !navigator.onLine) b.classList.remove('hidden');
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
const firebaseConfig = { apiKey: "AIzaSyBja0Ng4hAkEn6h1vOkmaeLFccxLZ8BciI", authDomain: "ourika-shopping.firebaseapp.com", projectId: "ourika-shopping", storageBucket: "ourika-shopping.firebasestorage.app", messagingSenderId: "97880001234", appId: "1:97880001234:android:2076d4d4a6f49a9bb03b0b" };
const APP_VERSION = "2.3";

const IDB_NAME = 'livetv_offline_db', IDB_STORE = 'kv';
function openIDB() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej();
    let done = false;
    const tm = setTimeout(() => { if (!done) { done = true; rej(); } }, 2500);
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = e => { if (!e.target.result.objectStoreNames.contains(IDB_STORE)) e.target.result.createObjectStore(IDB_STORE); };
    req.onsuccess = e => { if (!done) { done = true; clearTimeout(tm); res(e.target.result); } };
    req.onerror = () => { if (!done) { done = true; clearTimeout(tm); rej(); } };
    req.onblocked = () => { if (!done) { done = true; clearTimeout(tm); rej(); } };
  });
}
function idbPut(k, v) { openIDB().then(d => { const tx = d.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).put(v, k); }).catch(() => {}); }
function idbGet(k) { return openIDB().then(d => new Promise(res => { const req = d.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(k); req.onsuccess = () => res(req.result); req.onerror = () => res(null); })).catch(() => null); }

function saveCache(k, v) {
  idbPut(k, v);
  try { localStorage.setItem('livetv_' + k, JSON.stringify(Array.isArray(v) ? v.slice(0, 600) : v)); } catch(e) {}
}
function loadCache(k, def) { try { const v = localStorage.getItem('livetv_' + k); return v ? JSON.parse(v) : def; } catch(e) { return def; } }

const urlParams = new URLSearchParams(window.location.search);
let pendingMatchId = urlParams.get('match') || '',
    pendingLiveAuto = urlParams.get('live') === '1';

let db = null,
    mediaList = loadCache('media', []),
    matchesList = loadCache('matches', []),
    affList = loadCache('aff', []),
    iptvSaved = loadCache('iptvS', []),
    iptvImported = loadCache('iptvI', []),
    iptvLocal = loadCache('iptvL', []),
    iptvPresetList = loadCache('iptvP', []),
    radioSaved = loadCache('radioS', []),
    radioPublic = loadCache('radioP', []),
    renderedMedia = [],
    renderedUserIptv = [],
    renderedRadio = [],
    userIptvGroupsArr = ['الكل'],
    userIptvGroup = 'الكل',
    radioGroupsArr = ['الكل'],
    radioGroup = 'الكل',
    activeIptvIdx = -1,
    activeRadioIdx = -1,
    appSettings = loadCache('settings', null),
    hlsInst = null,
    mtsInst = null,
    dashInst = null,
    currentMediaType = 'الكل',
    chSwitchAdCount = 0;

try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    try { db.settings({ experimentalAutoDetectLongPolling: true }); } catch(se) {}
  }
} catch(e) {}

async function hydrateOfflineDB() {
  const keys = ['media', 'matches', 'aff', 'iptvS', 'iptvI', 'iptvL', 'iptvP', 'radioS', 'radioP', 'settings'];
  const vals = await Promise.all(keys.map(k => idbGet(k)));
  if (Array.isArray(vals[0]) && vals[0].length && !mediaList.length) mediaList = vals[0];
  if (Array.isArray(vals[1]) && vals[1].length && !matchesList.length) matchesList = vals[1];
  if (Array.isArray(vals[2]) && vals[2].length && !affList.length) affList = vals[2];
  if (Array.isArray(vals[3]) && vals[3].length && !iptvSaved.length) iptvSaved = vals[3];
  if (Array.isArray(vals[4]) && vals[4].length > iptvImported.length) iptvImported = vals[4];
  if (Array.isArray(vals[5]) && vals[5].length > iptvLocal.length) iptvLocal = vals[5];
  if (Array.isArray(vals[6]) && vals[6].length > iptvPresetList.length) iptvPresetList = vals[6];
  if (Array.isArray(vals[7]) && vals[7].length && !radioSaved.length) radioSaved = vals[7];
  if (Array.isArray(vals[8]) && vals[8].length > radioPublic.length) radioPublic = vals[8];
  if (vals[9] && !appSettings) appSettings = vals[9];
  if (window.renderMatches) renderMatches();
  if (window.renderMedia) renderMedia();
  if (window.renderUserIptv) renderUserIptv();
  if (window.renderRadio) renderRadio();
  if (window.renderAffiliates) renderAffiliates();
  if (appSettings) applyAppSettings();
}

function updateOnlineUI() { const el = document.getElementById('offlineBanner'); if (el) el.classList.toggle('hidden', navigator.onLine); }
window.addEventListener('online', updateOnlineUI); window.addEventListener('offline', updateOnlineUI); updateOnlineUI();

function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function safeUrl(u) {
  u = (u || '').trim();
  if (!u || /^javascript:/i.test(u)) return '#';
  if (/^(blob:|data:)/i.test(u)) return u;
  return /^(https?|rtmp|rtsp|mms):\/\//i.test(u) ? u : 'https://' + u;
}

function switchTab(tab) {
  ['matches', 'media', 'iptv', 'radio', 'affiliate'].forEach(t => {
    const s = document.getElementById('tab-' + t), n = document.getElementById('nav-' + t);
    if (s) s.classList.add('hidden');
    if (n) n.className = "text-gray-400 flex flex-col items-center";
  });
  const st = document.getElementById('tab-' + tab), nt = document.getElementById('nav-' + tab);
  if (st) st.classList.remove('hidden');
  if (nt) nt.className = "text-yellow-300 flex flex-col items-center";
  if (tab === 'radio' && !radioPublic.length && navigator.onLine && window.loadPublicRadios) loadPublicRadios(false);
  if (tab === 'iptv' && navigator.onLine && window.scheduleAutoCheck) scheduleAutoCheck();
}

function setMediaType(tp) {
  currentMediaType = tp;
  document.querySelectorAll('.mtype-btn').forEach(b => {
    b.className = b.getAttribute('data-mtype') === tp
      ? "mtype-btn bg-purple-600 text-white px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
      : "mtype-btn bg-[#121833] text-gray-300 border border-blue-800/50 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap";
  });
  if (window.renderMedia) renderMedia();
}
function toggleTvFull() { const el = document.documentElement; if (!document.fullscreenElement) { if (el.requestFullscreen) el.requestFullscreen(); else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen(); } else document.exitFullscreen().catch(() => {}); }

function applyAppSettings() {
  if (!appSettings) return;
  const waOk = !!(appSettings.waEnabled && appSettings.waUrl);
  document.getElementById('waChannelSlot').classList.toggle('hidden', !waOk);
  if (waOk) { document.getElementById('waChannelBtn').href = safeUrl(appSettings.waUrl); document.getElementById('waChannelText').innerText = appSettings.waText || "📢 انضم لقناتنا على واتساب"; }
  const liveOk = !!(appSettings.liveEnabled && appSettings.liveUrl);
  document.getElementById('liveNoticeBtn').classList.toggle('hidden', !liveOk); document.getElementById('liveBox').classList.toggle('hidden', !liveOk);
  if (liveOk) {
    document.getElementById('liveTitle').innerText = appSettings.liveTitle || "البث المباشر";
    const lImg = document.getElementById('liveImg');
    if (appSettings.liveImage) { lImg.src = safeUrl(appSettings.liveImage); lImg.classList.remove('hidden'); lImg.style.display = 'block'; } else lImg.classList.add('hidden');
    if (pendingLiveAuto && window.openLivePlayer) { pendingLiveAuto = false; setTimeout(() => openLivePlayer(), 300); }
  }
  window.LIVETV_ADMOB = { appId: appSettings.admobAppId || "", appOpenId: appSettings.admobAppOpenId || "", bannerId: appSettings.admobBannerId || "", interstitialId: appSettings.admobInterstitialId || "", rewardedId: appSettings.admobRewardedId || "", rewardedInterstitialId: appSettings.admobRewardedInterstitialId || "", nativeId: appSettings.admobNativeId || "" };
  if (window.AndroidAds && appSettings.adsEnabled) { try { if (window.AndroidAds.initAll) window.AndroidAds.initAll(JSON.stringify(window.LIVETV_ADMOB)); else if (appSettings.admobBannerId && window.AndroidAds.loadBanner) window.AndroidAds.loadBanner(appSettings.admobBannerId); } catch(e) {} }
  const hasAd = !!(appSettings.adsEnabled && (appSettings.adBannerImg || appSettings.adBannerText));
  document.getElementById('adBannerSlot').classList.toggle('hidden', !hasAd); document.getElementById('playerAdSlot').classList.toggle('hidden', !hasAd);
  if (hasAd) {
    const lnk = safeUrl(appSettings.adBannerLink); document.getElementById('adBannerLink').href = lnk; document.getElementById('playerAdLink').href = lnk;
    const img = document.getElementById('adBannerImg'), txt = document.getElementById('adBannerText'), pImg = document.getElementById('playerAdImg'), pTxt = document.getElementById('playerAdText');
    if (appSettings.adBannerImg) { img.src = appSettings.adBannerImg; img.classList.remove('hidden'); pImg.src = appSettings.adBannerImg; pImg.classList.remove('hidden'); } else { img.classList.add('hidden'); pImg.classList.add('hidden'); }
    if (appSettings.adBannerText) { txt.innerText = appSettings.adBannerText; txt.classList.remove('hidden'); pTxt.innerText = appSettings.adBannerText; } else { txt.classList.add('hidden'); pTxt.innerText = ''; }
    document.getElementById('admobTag').innerText = (appSettings.admobBannerId || appSettings.admobAppId) ? "AdMob Ready" : "";
  }
  checkAppUpdate(false);
}

function checkAppUpdate(manual) {
  if (!appSettings || !appSettings.updateEnabled) { if (manual) alert("✅ تطبيق LIVE TV محدث (" + APP_VERSION + ")"); return; }
  if (appSettings.latestVersion && appSettings.latestVersion !== APP_VERSION) {
    document.getElementById('updateVerText').innerText = "الإصدار الجديد: " + appSettings.latestVersion;
    document.getElementById('updateMsgText').innerText = appSettings.updateMessage || "يتوفر ملف تحديث جديد للتطبيق.";
    document.getElementById('updateLaterBtn').classList.toggle('hidden', !!appSettings.forceUpdate);
    document.getElementById('updateModal').classList.remove('hidden');
  } else if (manual) alert("✅ أنت تستخدم أحدث إصدار (" + APP_VERSION + ")");
}
function applyFileUpdate() {
  const fData = appSettings && (appSettings.updateFileData || appSettings.updateUrl);
  if (fData && fData.startsWith('data:')) { const a = document.createElement('a'); a.href = fData; a.download = appSettings.updateFileName || 'LIVE_TV_Update'; document.body.appendChild(a); a.click(); a.remove(); }
  else if (fData) window.open(safeUrl(fData), '_blank');
  if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k)));
  setTimeout(() => location.reload(), 800);
}
