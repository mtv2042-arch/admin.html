
function stopStream() { if (hlsInst) { hlsInst.destroy(); hlsInst = null; } if (mtsInst) { mtsInst.destroy(); mtsInst = null; } }
function attachVideo(box, rawUrl, isStream) {
  let url = safeUrl(rawUrl); stopStream();
  if (/dropbox\.com/i.test(url)) url = url.replace(/([?&])dl=0/i, '$1raw=1');
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  const dm = url.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)/);
  const tt = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  const gd = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (yt) box.innerHTML = '<iframe class="w-full h-full" src="https://www.youtube.com/embed/' + yt[1] + '?autoplay=1&rel=0" frameborder="0" allowfullscreen allow="autoplay; encrypted-media; fullscreen"></iframe>';
  else if (vm) box.innerHTML = '<iframe class="w-full h-full" src="https://player.vimeo.com/video/' + vm[1] + '?autoplay=1" frameborder="0" allowfullscreen allow="autoplay; fullscreen"></iframe>';
  else if (dm) box.innerHTML = '<iframe class="w-full h-full" src="https://www.dailymotion.com/embed/video/' + dm[1] + '?autoplay=1" frameborder="0" allowfullscreen allow="autoplay"></iframe>';
  else if (tt) box.innerHTML = '<iframe class="w-full h-full" src="https://www.tiktok.com/embed/v2/' + tt[1] + '" frameborder="0" allowfullscreen></iframe>';
  else if (/facebook\.com|fb\.watch/i.test(url)) box.innerHTML = '<iframe class="w-full h-full" src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(url) + '&show_text=false&autoplay=1" frameborder="0" allowfullscreen allow="autoplay; encrypted-media"></iframe>';
  else if (gd) box.innerHTML = '<iframe class="w-full h-full" src="https://drive.google.com/file/d/' + gd[1] + '/preview" frameborder="0" allowfullscreen></iframe>';
  else if (/\.ts(\?|$)/i.test(url) && window.mpegts && mpegts.isSupported()) {
    box.innerHTML = '<video id="vMd" class="w-full h-full bg-black" controls autoplay playsinline></video>';
    mtsInst = mpegts.createPlayer({ type: 'mpegts', isLive: true, url: url }); mtsInst.attachMediaElement(box.firstChild); mtsInst.load(); mtsInst.play();
  } else if ((/\.m3u8(\?|$)/i.test(url) || isStream) && window.Hls && Hls.isSupported() && !/\.(mp4|webm|mov|mkv)(\?|$)/i.test(url)) {
    box.innerHTML = '<video class="w-full h-full bg-black" controls autoplay playsinline></video>';
    const v = box.firstChild; hlsInst = new Hls(); hlsInst.loadSource(url); hlsInst.attachMedia(v);
    hlsInst.on(Hls.Events.ERROR, (ev, data) => { if (data.fatal) v.src = url; });
  } else if (/\.(mp4|webm|ogg|mov|m4v|mkv|3gp)(\?|$)/i.test(url) || /dropbox\.com.*raw=1/i.test(url) || isStream) {
    box.innerHTML = '<video class="w-full h-full bg-black" src="' + escapeHtml(url) + '" controls autoplay playsinline></video>';
  } else box.innerHTML = '<iframe class="w-full h-full bg-white" src="' + escapeHtml(url) + '" frameborder="0" allowfullscreen></iframe>';
}

function triggerPlayerAd() {
  if (appSettings && appSettings.adsEnabled && window.AndroidAds && window.LIVETV_ADMOB) {
    try { if (window.AndroidAds.showInterstitial && window.LIVETV_ADMOB.interstitialId) window.AndroidAds.showInterstitial(window.LIVETV_ADMOB.interstitialId); } catch(e) {}
  }
}
function openLivePlayer() { if (appSettings && appSettings.liveUrl) openPlayer(appSettings.liveUrl, appSettings.liveTitle || 'البث المباشر', false, -1); }
function openMediaIdx(idx) { const m = renderedMedia[idx]; if (m) openPlayer(m.link, m.title, !!m.fromIptv, -1); }
function openMatchPlayer(id) { const m = matchesList.find(x => x.id === id); if (m && m.link) openPlayer(m.link, m.team1 + ' - ' + m.team2, false, -1); }
function openIptvUser(idx) { const ch = renderedUserIptv[idx]; if (ch) openPlayer(ch.url, ch.name, true, idx); }

function openPlayer(rawUrl, title, isStream, iptvIdx) {
  triggerPlayerAd();
  const isCh = (iptvIdx !== undefined && iptvIdx >= 0);
  document.getElementById('prevChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('nextChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('playerChStrip').classList.toggle('hidden', !isCh);
  if (isCh) { activeIptvIdx = iptvIdx; document.getElementById('playerChName').innerText = 'CH ' + String(iptvIdx + 1).padStart(3, '0') + ' • ' + title; renderPlayerStrip(); }
  else document.getElementById('playerChName').innerText = title || 'المشغل الداخلي';
  attachVideo(document.getElementById('playerContainer'), rawUrl, isStream);
  document.getElementById('playerModal').classList.remove('hidden');
}
function renderPlayerStrip() {
  document.getElementById('playerChStrip').innerHTML = renderedUserIptv.slice(0, 60).map((ch, i) => {
    const cls = i === activeIptvIdx ? 'bg-yellow-400 text-black' : 'bg-[#1a224d] text-white border border-blue-800';
    const img = ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'" class="w-4 h-4 rounded object-contain bg-white">' : '';
    return '<button onclick="switchPlayerCh(' + i + ')" class="' + cls + ' px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0">' + img + '<span>' + escapeHtml(ch.name) + '</span></button>';
  }).join('');
}
function switchPlayerCh(idx) {
  const ch = renderedUserIptv[idx]; if (!ch) return;
  activeIptvIdx = idx; chSwitchAdCount++; if (chSwitchAdCount % 5 === 0) triggerPlayerAd();
  document.getElementById('playerChName').innerText = 'CH ' + String(idx + 1).padStart(3, '0') + ' • ' + ch.name;
  renderPlayerStrip(); attachVideo(document.getElementById('playerContainer'), ch.url, true);
}
function prevPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx - 1 + renderedUserIptv.length) % renderedUserIptv.length); }
function nextPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx + 1) % renderedUserIptv.length); }
function toggleExpandPlayer() { const b = document.getElementById('playerModalBox'), btn = document.getElementById('expandBtn'), exp = b.classList.toggle('player-expanded'); btn.innerText = exp ? '⤡ تصغير' : '⤢ تكبير'; }
function togglePlayerFull() { const box = document.getElementById('playerModalBox'); if (!document.fullscreenElement) { if (box.requestFullscreen) box.requestFullscreen(); else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen(); if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } else document.exitFullscreen().catch(() => {}); }
function closePlayer() { stopStream(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.getElementById('playerModalBox').classList.remove('player-expanded'); document.getElementById('expandBtn').innerText = '⤢ تكبير'; document.getElementById('playerContainer').innerHTML = ''; document.getElementById('playerModal').classList.add('hidden'); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePlayer(); document.getElementById('updateModal').classList.add('hidden'); } });
