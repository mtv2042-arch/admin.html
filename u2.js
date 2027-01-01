let rxOpen = false, extAudio = null, curMainTime = 0, curRawUrl = '', curIsStream = false, curSubUrl = '', subOn = true, videoFillCover = false, playerBarsHidden = false, curServerList = [], curServerIdx = 0, autoSkipStreak = 0, deadHandledForCur = false;

function stopStream() {
  if (hlsInst) { hlsInst.destroy(); hlsInst = null; }
  if (mtsInst) { mtsInst.destroy(); mtsInst = null; }
  if (dashInst) { try { dashInst.reset(); } catch(e) {} dashInst = null; }
  if (extAudio) { extAudio.pause(); extAudio.src = ''; extAudio = null; }
}

function parseServerUrls(raw) {
  if (!raw) return [];
  return String(raw).split('||').map(s => s.trim()).filter(Boolean).map((item, i) => {
    const eq = item.indexOf('=');
    if (eq > 0 && !/^https?:/i.test(item.slice(0, eq))) return { label: item.slice(0, eq).trim(), url: item.slice(eq + 1).trim() };
    return { label: 'سيرفر ' + (i + 1), url: item };
  });
}

function handleDeadStream(failedUrl) {
  if (deadHandledForCur || !navigator.onLine || !curIsStream || /^(blob:|data:)/i.test(failedUrl || '')) return;
  if (curServerList.length > 1 && curServerIdx + 1 < curServerList.length) {
    changePlayerServer(curServerIdx + 1);
    return;
  }
  deadHandledForCur = true;
  const ch = (activeIptvIdx >= 0 && renderedUserIptv[activeIptvIdx]) ? renderedUserIptv[activeIptvIdx] : null;
  if (!ch) return;
  if (typeof window.markUserChannelDead === 'function') {
    window.markUserChannelDead(ch.url);
  } else {
    try {
      const key = 'livetv_dead_urls', arr = JSON.parse(localStorage.getItem(key) || '[]');
      if (!arr.includes(ch.url)) { arr.push(ch.url); localStorage.setItem(key, JSON.stringify(arr.slice(-2000))); }
      const rb = document.getElementById('restoreDeadBtn');
      if (rb) rb.classList.remove('hidden');
    } catch(e) {}
  }
  const nameEl = document.getElementById('playerChName');
  if (nameEl) nameEl.innerText = '❌ معطلة: ' + (ch.name || '') + ' (تمت إزالتها)';
  if (autoSkipStreak < 4 && renderedUserIptv.length > 0) {
    autoSkipStreak++;
    setTimeout(() => {
      const modal = document.getElementById('playerModal');
      if (modal && !modal.classList.contains('hidden') && renderedUserIptv.length > 0) {
        const nextIdx = activeIptvIdx < renderedUserIptv.length ? activeIptvIdx : 0;
        switchPlayerCh(nextIdx, true);
      }
    }, 900);
  }
}

function ensureExtraBtns() {
  const bar = document.getElementById('expandBtn'); if (!bar) return;
  const wrap = bar.parentElement;
  if (!document.getElementById('audioSelect')) {
    const sel = document.createElement('select'); sel.id = 'audioSelect';
    sel.className = 'hidden bg-neutral-900 text-yellow-300 border border-neutral-700 text-[10px] font-bold px-1.5 py-1 rounded-lg max-w-[95px]';
    sel.onchange = function() { changeAudioTrack(this.value); };
    wrap.insertBefore(sel, bar);
  }
  if (!document.getElementById('subBtn')) {
    const sb = document.createElement('button'); sb.id = 'subBtn'; sb.innerText = '💬';
    sb.className = 'hidden bg-neutral-900 border border-neutral-700 text-amber-400 text-[11px] font-bold px-2 py-1 rounded-lg';
    sb.onclick = toggleSubtitles;
    wrap.insertBefore(sb, bar);
  }
}

function attachSubtitles(v, subUrl) {
  const sb = document.getElementById('subBtn'); if (!v || !subUrl) { if (sb) sb.classList.add('hidden'); return; }
  if (sb) { sb.classList.remove('hidden'); sb.style.opacity = '1'; }
  subOn = true; const u = safeUrl(subUrl);
  const addTrack = src => {
    const trk = document.createElement('track'); trk.kind = 'subtitles'; trk.label = 'الترجمة'; trk.srclang = 'ar'; trk.src = src; trk.default = true;
    v.appendChild(trk); if (v.textTracks && v.textTracks[0]) v.textTracks[0].mode = 'showing';
  };
  if (/\.srt(\?|$)/i.test(u)) {
    fetch(u).then(r => r.text()).then(txt => {
      const vtt = 'WEBVTT\n\n' + txt.replace(/\r+/g, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
      addTrack(URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' })));
    }).catch(() => addTrack(u));
  } else addTrack(u);
}

function toggleSubtitles() {
  const v = document.querySelector('#playerContainer video'), sb = document.getElementById('subBtn');
  if (!v || !v.textTracks || !v.textTracks.length) return;
  subOn = !subOn; v.textTracks[0].mode = subOn ? 'showing' : 'hidden';
  if (sb) sb.style.opacity = subOn ? '1' : '0.45';
}

function applyVideoFitClass() {
  const v = document.querySelector('#playerContainer video');
  if (v) {
    v.classList.toggle('video-cover', videoFillCover);
    v.classList.toggle('video-contain', !videoFillCover);
  }
  const fb = document.getElementById('fitBtn');
  if (fb) fb.innerText = videoFillCover ? '⤡' : '⤢';
}

function toggleVideoFit() { videoFillCover = !videoFillCover; applyVideoFitClass(); }

function togglePlayerBars() {
  playerBarsHidden = !playerBarsHidden;
  const btm = document.getElementById('playerBottomBar');
  const showBtn = document.getElementById('showBarsBtn');
  if (btm) btm.classList.toggle('hidden', playerBarsHidden);
  if (showBtn) showBtn.classList.toggle('hidden', !playerBarsHidden);
}

function attachVideo(box, rawUrl, isStream, subUrl, seekSec) {
  let url = safeUrl(rawUrl); curRawUrl = url; curIsStream = !!isStream; curSubUrl = subUrl || ''; deadHandledForCur = false; stopStream();
  if (/dropbox\.com/i.test(url)) url = url.replace(/([?&])dl=0/i, '$1raw=1');
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/), dm = url.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)/);
  const tt = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/), gd = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  const fitCls = videoFillCover ? 'video-cover' : 'video-contain';

  if (yt) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://www.youtube.com/embed/' + yt[1] + '?autoplay=1&rel=0" frameborder="0" allowfullscreen allow="autoplay; encrypted-media; fullscreen"></iframe>';
  else if (vm) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://player.vimeo.com/video/' + vm[1] + '?autoplay=1" frameborder="0" allowfullscreen allow="autoplay; fullscreen"></iframe>';
  else if (dm) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://www.dailymotion.com/embed/video/' + dm[1] + '?autoplay=1" frameborder="0" allowfullscreen allow="autoplay"></iframe>';
  else if (tt) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://www.tiktok.com/embed/v2/' + tt[1] + '" frameborder="0" allowfullscreen></iframe>';
  else if (/facebook\.com|fb\.watch|fb\.com/i.test(url)) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(url) + '&show_text=false&autoplay=1" frameborder="0" allowfullscreen allow="autoplay; encrypted-media"></iframe>';
  else if (gd) box.innerHTML = '<iframe class="w-full h-full bg-black" src="https://drive.google.com/file/d/' + gd[1] + '/preview" frameborder="0" allowfullscreen></iframe>';
  else if (/\.mpd(\?|$)/i.test(url) && window.dashjs) {
    box.innerHTML = '<video id="vDash" class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild;
    v.onplaying = () => { autoSkipStreak = 0; };
    v.onerror = () => handleDeadStream(url);
    dashInst = dashjs.MediaPlayer().create();
    dashInst.initialize(v, url, true);
    if (dashjs.MediaPlayer.events && dashjs.MediaPlayer.events.ERROR) {
      dashInst.on(dashjs.MediaPlayer.events.ERROR, () => handleDeadStream(url));
    }
    attachSubtitles(v, curSubUrl);
  } else if ((/\.(ts|flv)(\?|$)/i.test(url) || /output=(ts|mpegts)/i.test(url)) && window.mpegts && mpegts.isSupported()) {
    box.innerHTML = '<video id="vMd" class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild;
    v.onplaying = () => { autoSkipStreak = 0; };
    v.onerror = () => handleDeadStream(url);
    mtsInst = mpegts.createPlayer({ type: /\.flv(\?|$)/i.test(url) ? 'flv' : 'mpegts', isLive: true, url: url });
    if (mpegts.Events && mpegts.Events.ERROR) mtsInst.on(mpegts.Events.ERROR, () => handleDeadStream(url));
    mtsInst.attachMediaElement(v); mtsInst.load(); mtsInst.play();
    attachSubtitles(v, curSubUrl);
  } else if ((/\.m3u8(\?|$)/i.test(url) || (isStream && !/^(blob:|data:)/i.test(url) && !/\.(mp4|webm|ogg|mov|m4v|mkv|3gp|mp3|wav)(\?|$)/i.test(url))) && window.Hls && Hls.isSupported()) {
    box.innerHTML = '<video class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild;
    let hlsRecovered = false;
    v.onplaying = () => { autoSkipStreak = 0; };
    hlsInst = new Hls({ enableWorker: true });
    hlsInst.loadSource(url); hlsInst.attachMedia(v);
    hlsInst.on(Hls.Events.MANIFEST_PARSED, () => {
      v.play().catch(() => {});
      if (hlsInst.audioTracks && hlsInst.audioTracks.length > 1) {
        const aSel = document.getElementById('audioSelect');
        if (aSel && aSel.options.length <= 1) { aSel.innerHTML = hlsInst.audioTracks.map((t, i) => '<option value="hls:' + i + '">🔊 ' + escapeHtml(t.name || t.lang || ('صوت ' + (i + 1))) + '</option>').join(''); aSel.classList.remove('hidden'); }
      }
    });
    hlsInst.on(Hls.Events.ERROR, (ev, data) => {
      if (!data || !data.fatal) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !hlsRecovered) {
        hlsRecovered = true;
        try { hlsInst.recoverMediaError(); return; } catch(e) {}
      }
      if (curServerList.length > 1 && curServerIdx + 1 < curServerList.length) {
        changePlayerServer(curServerIdx + 1);
        return;
      }
      if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
        v.onerror = () => handleDeadStream(url);
        v.src = url; v.play().catch(() => {});
      } else {
        handleDeadStream(url);
      }
    });
    attachSubtitles(v, curSubUrl);
  } else if (/\.(mp4|webm|ogg|mov|m4v|mkv|3gp)(\?|$)/i.test(url) || /^(blob:|data:)/i.test(url) || /dropbox\.com.*raw=1/i.test(url) || isStream) {
    box.innerHTML = '<video class="w-full h-full bg-black ' + fitCls + '" src="' + escapeHtml(url) + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild;
    v.onplaying = () => { autoSkipStreak = 0; };
    v.onerror = () => handleDeadStream(url);
    if (seekSec > 0) v.onloadedmetadata = () => { v.currentTime = seekSec; };
    attachSubtitles(v, curSubUrl);
  } else box.innerHTML = '<iframe class="w-full h-full bg-black" src="' + escapeHtml(url) + '" frameborder="0" allowfullscreen></iframe>';
}

function parseAudioList(raw) {
  if (!raw) return [];
  return raw.split(/[,\n]/).map(s => s.trim()).filter(Boolean).map((item, i) => {
    const eq = item.indexOf('=');
    return eq > 0 ? { label: item.slice(0, eq).trim(), url: item.slice(eq + 1).trim() } : { label: 'لغة ' + (i + 2), url: item };
  });
}

function changeAudioTrack(val) {
  const v = document.querySelector('#playerContainer video');
  if (val.startsWith('hls:') && hlsInst) { hlsInst.audioTrack = parseInt(val.slice(4), 10); return; }
  if (extAudio) { extAudio.pause(); extAudio = null; }
  if (val === '__main__') { if (v) v.muted = false; attachVideo(document.getElementById('playerContainer'), curRawUrl, curIsStream, curSubUrl, v ? v.currentTime : 0); return; }
  if (/\.(mp3|m4a|aac|ogg|wav)(\?|$)/i.test(val) && v) {
    v.muted = true; extAudio = new Audio(safeUrl(val)); extAudio.currentTime = v.currentTime || 0; extAudio.play().catch(() => {});
    v.onpause = () => extAudio && extAudio.pause(); v.onplay = () => extAudio && extAudio.play(); v.onseeked = () => { if (extAudio) extAudio.currentTime = v.currentTime; };
  } else { attachVideo(document.getElementById('playerContainer'), val, curIsStream, curSubUrl, v ? v.currentTime : 0); }
}

function changePlayerServer(idx) {
  idx = parseInt(idx, 10);
  if (!curServerList[idx]) return;
  curServerIdx = idx;
  const sSel = document.getElementById('serverSelect');
  if (sSel) sSel.value = String(idx);
  attachVideo(document.getElementById('playerContainer'), curServerList[idx].url, curIsStream, curSubUrl, 0);
}

function triggerPlayerAd() { if (appSettings && appSettings.adsEnabled && window.AndroidAds && window.LIVETV_ADMOB) { try { if (window.AndroidAds.showInterstitial && window.LIVETV_ADMOB.interstitialId) window.AndroidAds.showInterstitial(window.LIVETV_ADMOB.interstitialId); } catch(e) {} } }
function openLivePlayer() { if (appSettings && appSettings.liveUrl) openPlayer(appSettings.liveUrl, appSettings.liveTitle || 'البث المباشر', false, -1); }
function openMediaIdx(idx) { const m = renderedMedia[idx]; if (m) openPlayer(m.link, m.title, !!m.fromIptv, -1, m.audioTracks, m.subUrl); }
function openMatchPlayer(id) { const m = matchesList.find(x => x.id === id); if (m && m.link) openPlayer(m.link, m.team1 + ' - ' + m.team2, false, -1, m.audio2 ? ('صوت 2=' + m.audio2) : '', m.subUrl); }
function openIptvUser(idx) { const ch = renderedUserIptv[idx]; if (ch) openPlayer(ch.url, ch.name, true, idx); }

function playLocalOfflineFile(e) {
  const f = e.target.files[0]; if (!f) return;
  const blobUrl = URL.createObjectURL(f);
  if (/\.(mp3|aac|ogg|m4a|wav|flac)(\?|$)/i.test(f.name) || /^audio\//i.test(f.type)) {
    if (window.playDirectRadioUrl) playDirectRadioUrl(blobUrl, f.name, 'ملف محلي أوفلاين');
  } else {
    openPlayer(blobUrl, f.name, false, -1);
  }
  e.target.value = '';
}

function syncRxLayout(show) {
  document.getElementById('playerRxPanel').classList.toggle('hidden', !show);
}
function togglePlayerRx() { rxOpen = !rxOpen; syncRxLayout(rxOpen); }

function openPlayer(rawUrl, title, isStream, iptvIdx, audioRaw, subUrl) {
  if (window.pauseRadio) pauseRadio();
  autoSkipStreak = 0;
  ensureExtraBtns(); triggerPlayerAd();
  const isCh = (iptvIdx !== undefined && iptvIdx >= 0);
  document.getElementById('prevChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('nextChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('toggleRxBtn').classList.toggle('hidden', !isCh);
  rxOpen = false; syncRxLayout(false);
  playerBarsHidden = false;
  document.getElementById('playerBottomBar').classList.remove('hidden');
  document.getElementById('showBarsBtn').classList.add('hidden');

  if (isCh) { activeIptvIdx = iptvIdx; document.getElementById('playerChName').innerText = 'CH ' + String(iptvIdx + 1).padStart(3, '0') + ' • ' + title; renderPlayerStrip(); }
  else document.getElementById('playerChName').innerText = title || 'LIVE TV';

  curServerList = parseServerUrls(rawUrl);
  curServerIdx = 0;
  const sSel = document.getElementById('serverSelect');
  if (sSel) {
    if (curServerList.length > 1) {
      sSel.innerHTML = curServerList.map((s, i) => '<option value="' + i + '">📡 ' + escapeHtml(s.label) + '</option>').join('');
      sSel.classList.remove('hidden');
    } else { sSel.innerHTML = ''; sSel.classList.add('hidden'); }
  }

  const aSel = document.getElementById('audioSelect'), audios = parseAudioList(audioRaw);
  if (aSel) {
    if (audios.length) {
      aSel.innerHTML = '<option value="__main__">🔊 الرئيسي</option>' + audios.map(a => '<option value="' + escapeHtml(a.url) + '">🔊 ' + escapeHtml(a.label) + '</option>').join('');
      aSel.classList.remove('hidden');
    } else { aSel.innerHTML = ''; aSel.classList.add('hidden'); }
  }

  const firstPlayUrl = curServerList.length ? curServerList[0].url : rawUrl;
  attachVideo(document.getElementById('playerContainer'), firstPlayUrl, isStream, subUrl, 0);
  document.getElementById('playerModal').classList.remove('hidden');
}

function renderPlayerStrip() {
  const q = (document.getElementById('pChSearch').value || '').toLowerCase();
  const list = renderedUserIptv.slice(0, 400);
  document.getElementById('playerChStrip').innerHTML = list.map((ch, i) => {
    const num = String(i + 1).padStart(3, '0'); if (q && !(ch.name || '').toLowerCase().includes(q) && !num.includes(q)) return '';
    const act = i === activeIptvIdx, rowCls = act ? 'bg-neutral-800 border-r-4 border-yellow-400 text-yellow-300' : 'bg-neutral-950 text-white border-r-4 border-transparent';
    const img = ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'" class="max-h-5 max-w-full object-contain">' : '<span class="text-[10px]">📺</span>';
    return '<div onclick="switchPlayerCh(' + i + ')" class="cursor-pointer ' + rowCls + ' rounded-lg px-2 py-1.5 flex items-center gap-2"><span class="text-[10px] font-mono text-gray-400">' + num + '</span><div class="w-7 h-5 bg-white rounded flex items-center justify-center shrink-0 p-0.5 overflow-hidden">' + img + '</div><span class="text-xs font-bold truncate flex-1">' + escapeHtml(ch.name) + '</span><span class="text-[9px] bg-black text-gray-400 px-1 rounded">HD</span></div>';
  }).join('');
}

function switchPlayerCh(idx, isAutoSkip) {
  if (!isAutoSkip) autoSkipStreak = 0;
  const ch = renderedUserIptv[idx]; if (!ch) return; activeIptvIdx = idx; chSwitchAdCount++; if (chSwitchAdCount % 5 === 0) triggerPlayerAd();
  document.getElementById('playerChName').innerText = 'CH ' + String(idx + 1).padStart(3, '0') + ' • ' + ch.name;
  curServerList = parseServerUrls(ch.url); curServerIdx = 0;
  const sSel = document.getElementById('serverSelect');
  if (sSel) {
    if (curServerList.length > 1) { sSel.innerHTML = curServerList.map((s, i) => '<option value="' + i + '">📡 ' + escapeHtml(s.label) + '</option>').join(''); sSel.classList.remove('hidden'); }
    else { sSel.innerHTML = ''; sSel.classList.add('hidden'); }
  }
  renderPlayerStrip();
  attachVideo(document.getElementById('playerContainer'), curServerList.length ? curServerList[0].url : ch.url, true, '', 0);
}
function prevPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx - 1 + renderedUserIptv.length) % renderedUserIptv.length); }
function nextPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx + 1) % renderedUserIptv.length); }
function toggleExpandPlayer() { togglePlayerBars(); }
function togglePlayerFull() {
  const box = document.getElementById('playerModalBox');
  if (!document.fullscreenElement) {
    if (box.requestFullscreen) box.requestFullscreen(); else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen();
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  } else document.exitFullscreen().catch(() => {});
}
function closePlayer() {
  stopStream();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.getElementById('playerContainer').innerHTML = '';
  document.getElementById('playerModal').classList.add('hidden');
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closePlayer(); document.getElementById('updateModal').classList.add('hidden'); document.getElementById('langModal').classList.add('hidden'); }
});
