let rxOpen = false, extAudio = null, extAudioHls = null, curMainTime = 0, curRawUrl = '', curIsStream = false, curSubUrl = '', subOn = true, videoFillCover = false, playerBarsHidden = false, curServerList = [], curServerIdx = 0, autoSkipStreak = 0, deadHandledForCur = false, curMediaTitle = 'LIVE TV', curMatchId = '', curAudiosList = [], _curTvPageUrl = '', _curTvStreamUrl = '';

function stopStream() {
  if (hlsInst) { hlsInst.destroy(); hlsInst = null; }
  if (mtsInst) { mtsInst.destroy(); mtsInst = null; }
  if (dashInst) { try { dashInst.reset(); } catch(e) {} dashInst = null; }
  if (extAudioHls) { extAudioHls.destroy(); extAudioHls = null; }
  if (extAudio) { extAudio.pause(); extAudio.src = ''; extAudio = null; }
  const mb = document.getElementById('muteBtn'); if (mb) mb.innerText = '🔊';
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
  if (curServerList.length > 1 && curServerIdx + 1 < curServerList.length) { changePlayerServer(curServerIdx + 1); return; }
  deadHandledForCur = true;
  const ch = (activeIptvIdx >= 0 && renderedUserIptv[activeIptvIdx]) ? renderedUserIptv[activeIptvIdx] : null;
  if (!ch) return;
  if (typeof window.markUserChannelDead === 'function') window.markUserChannelDead(ch.url);
  const nameEl = document.getElementById('playerChName');
  if (nameEl) nameEl.innerText = '❌ معطلة: ' + (ch.name || '');
  if (autoSkipStreak < 4 && renderedUserIptv.length > 0) {
    autoSkipStreak++;
    setTimeout(() => {
      const modal = document.getElementById('playerModal');
      if (modal && !modal.classList.contains('hidden') && renderedUserIptv.length > 0) {
        switchPlayerCh(activeIptvIdx < renderedUserIptv.length ? activeIptvIdx : 0, true);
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

function togglePlayerMute() {
  const v = document.querySelector('#playerContainer video, #playerContainer audio'), btn = document.getElementById('muteBtn');
  if (extAudio) { extAudio.muted = !extAudio.muted; if (btn) btn.innerText = extAudio.muted ? '🔇' : '🔊'; return; }
  if (v) { v.muted = !v.muted; if (btn) btn.innerText = v.muted ? '🔇' : '🔊'; }
}

function setPlayerVolume(val) {
  const vol = Math.max(0, Math.min(1, parseFloat(val))), v = document.querySelector('#playerContainer video, #playerContainer audio'), txt = document.getElementById('playerVolTxt'), btn = document.getElementById('muteBtn');
  if (txt) txt.innerText = Math.round(vol * 100) + '%';
  if (extAudio) { extAudio.volume = vol; extAudio.muted = vol === 0; } else if (v) { v.volume = vol; v.muted = vol === 0; }
  if (btn) btn.innerText = vol === 0 ? '🔇' : '🔊';
}

function applyVideoFitClass() {
  const v = document.querySelector('#playerContainer video');
  if (v) { v.classList.toggle('video-cover', videoFillCover); v.classList.toggle('video-contain', !videoFillCover); }
  const fb = document.getElementById('fitBtn'); if (fb) fb.innerText = videoFillCover ? '⤡' : '⤢';
}
function toggleVideoFit() { videoFillCover = !videoFillCover; applyVideoFitClass(); }
function togglePlayerBars() {
  playerBarsHidden = !playerBarsHidden;
  const btm = document.getElementById('playerBottomBar'), showBtn = document.getElementById('showBarsBtn');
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
  else if (/\.(mp3|aac|m4a|wav|ogg|flac|opus)(\?|$)/i.test(url)) {
    box.innerHTML = '<div class="w-full h-full bg-black flex flex-col items-center justify-center p-6 space-y-5 text-center"><div class="w-24 h-24 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-5xl">🎵</div><p class="text-sm font-bold text-yellow-300 max-w-sm truncate">' + escapeHtml(curMediaTitle) + '</p><audio class="w-full max-w-md" src="' + escapeHtml(url) + '" controls autoplay playsinline></audio></div>';
    const a = box.querySelector('audio'); if (a) { a.onplaying = () => { autoSkipStreak = 0; }; a.onerror = () => handleDeadStream(url); }
  } else if (/\.mpd(\?|$)/i.test(url) && window.dashjs) {
    box.innerHTML = '<video id="vDash" class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild; v.onplaying = () => { autoSkipStreak = 0; }; v.onerror = () => handleDeadStream(url);
    dashInst = dashjs.MediaPlayer().create(); dashInst.initialize(v, url, true);
    if (dashjs.MediaPlayer.events && dashjs.MediaPlayer.events.ERROR) dashInst.on(dashjs.MediaPlayer.events.ERROR, () => handleDeadStream(url));
    if (dashjs.MediaPlayer.events && dashjs.MediaPlayer.events.STREAM_INITIALIZED) {
      dashInst.on(dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => {
        try { const tracks = dashInst.getTracksFor('audio') || [], aSel = document.getElementById('audioSelect'); if (aSel && tracks.length > 1) { aSel.innerHTML = tracks.map((t, i) => '<option value="dash:' + i + '">🔊 ' + escapeHtml(t.lang || ('صوت ' + (i + 1))) + '</option>').join(''); aSel.classList.remove('hidden'); } } catch(e) {}
      });
    }
    attachSubtitles(v, curSubUrl);
  } else if ((/\.(ts|flv)(\?|$)/i.test(url) || /output=(ts|mpegts)/i.test(url)) && window.mpegts && mpegts.isSupported()) {
    box.innerHTML = '<video id="vMd" class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild; v.onplaying = () => { autoSkipStreak = 0; }; v.onerror = () => handleDeadStream(url);
    mtsInst = mpegts.createPlayer({ type: /\.flv(\?|$)/i.test(url) ? 'flv' : 'mpegts', isLive: true, url: url });
    if (mpegts.Events && mpegts.Events.ERROR) mtsInst.on(mpegts.Events.ERROR, () => handleDeadStream(url));
    mtsInst.attachMediaElement(v); mtsInst.load(); mtsInst.play(); attachSubtitles(v, curSubUrl);
  } else if ((/\.m3u8(\?|$)/i.test(url) || (isStream && !/^(blob:|data:)/i.test(url) && !/\.(mp4|webm|ogg|mov|m4v|mkv|3gp)(\?|$)/i.test(url))) && window.Hls && Hls.isSupported()) {
    box.innerHTML = '<video class="w-full h-full bg-black ' + fitCls + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild; let hlsRecovered = false; v.onplaying = () => { autoSkipStreak = 0; };
    hlsInst = new Hls({ enableWorker: true }); hlsInst.loadSource(url); hlsInst.attachMedia(v);
    hlsInst.on(Hls.Events.MANIFEST_PARSED, () => {
      v.play().catch(() => {});
      if (hlsInst.audioTracks && hlsInst.audioTracks.length > 1) {
        const aSel = document.getElementById('audioSelect');
        if (aSel && aSel.options.length <= 1) { aSel.innerHTML = hlsInst.audioTracks.map((t, i) => '<option value="hls:' + i + '">🔊 ' + escapeHtml(t.name || t.lang || ('صوت ' + (i + 1))) + '</option>').join(''); aSel.classList.remove('hidden'); }
      }
    });
    hlsInst.on(Hls.Events.ERROR, (ev, data) => {
      if (!data || !data.fatal) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !hlsRecovered) { hlsRecovered = true; try { hlsInst.recoverMediaError(); return; } catch(e) {} }
      if (curServerList.length > 1 && curServerIdx + 1 < curServerList.length) { changePlayerServer(curServerIdx + 1); return; }
      if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) { v.onerror = () => handleDeadStream(url); v.src = url; v.play().catch(() => {}); }
      else handleDeadStream(url);
    });
    attachSubtitles(v, curSubUrl);
  } else if (/\.(mp4|webm|mov|m4v|mkv|3gp)(\?|$)/i.test(url) || /^(blob:|data:)/i.test(url) || /dropbox\.com.*raw=1/i.test(url) || isStream) {
    box.innerHTML = '<video class="w-full h-full bg-black ' + fitCls + '" src="' + escapeHtml(url) + '" controls autoplay playsinline crossorigin="anonymous"></video>';
    const v = box.firstChild; v.onplaying = () => { autoSkipStreak = 0; }; v.onerror = () => handleDeadStream(url);
    if (seekSec > 0) v.onloadedmetadata = () => { v.currentTime = seekSec; };
    attachSubtitles(v, curSubUrl);
  } else box.innerHTML = '<iframe class="w-full h-full bg-black" src="' + escapeHtml(url) + '" frameborder="0" allowfullscreen></iframe>';
}

function parseAudioList(raw) {
  if (!raw) return [];
  return raw.split(/[,\n]/).map(s => s.trim()).filter(Boolean).map((item, i) => {
    const eq = item.indexOf('=');
    return eq > 0 ? { label: item.slice(0, eq).trim(), url: item.slice(eq + 1).trim() } : { label: 'تعليق ' + (i + 2), url: item };
  });
}

function changeAudioTrack(val) {
  const v = document.querySelector('#playerContainer video');
  if (val.startsWith('hls:') && hlsInst) { hlsInst.audioTrack = parseInt(val.slice(4), 10); return; }
  if (val.startsWith('dash:') && dashInst) { try { const tracks = dashInst.getTracksFor('audio') || [], tk = tracks[parseInt(val.slice(5), 10)]; if (tk) dashInst.setCurrentTrack(tk); } catch(e) {} return; }
  if (extAudioHls) { extAudioHls.destroy(); extAudioHls = null; }
  if (extAudio) { extAudio.pause(); extAudio.src = ''; extAudio = null; }
  if (val === '__main__') { if (v) v.muted = false; attachVideo(document.getElementById('playerContainer'), curRawUrl, curIsStream, curSubUrl, v ? v.currentTime : 0); return; }
  const cleanA = safeUrl(val);
  if (v && (/\.(mp3|m4a|aac|ogg|wav|flac|opus)(\?|$)/i.test(cleanA) || /^(blob:|data:)/i.test(cleanA) || /\.m3u8(\?|$)/i.test(cleanA))) {
    v.muted = true; extAudio = new Audio();
    if (/\.m3u8(\?|$)/i.test(cleanA) && window.Hls && Hls.isSupported()) { extAudioHls = new Hls(); extAudioHls.loadSource(cleanA); extAudioHls.attachMedia(extAudio); extAudioHls.on(Hls.Events.MANIFEST_PARSED, () => extAudio.play().catch(() => {})); }
    else { extAudio.src = cleanA; try { if (!curIsStream && v.currentTime) extAudio.currentTime = v.currentTime; } catch(e) {} extAudio.play().catch(() => {}); }
    v.onpause = () => extAudio && extAudio.pause(); v.onplay = () => extAudio && extAudio.play().catch(() => {});
    v.onseeked = () => { try { if (extAudio && !curIsStream) extAudio.currentTime = v.currentTime; } catch(e) {} };
    const mb = document.getElementById('muteBtn'); if (mb) mb.innerText = '🔊';
  } else { attachVideo(document.getElementById('playerContainer'), val, curIsStream, curSubUrl, v ? v.currentTime : 0); }
}

function restoreMainAudio() {
  if (extAudioHls) { extAudioHls.destroy(); extAudioHls = null; }
  if (extAudio) { extAudio.pause(); extAudio.src = ''; extAudio = null; }
  const v = document.querySelector('#playerContainer video'); if (v) v.muted = false;
  const mb = document.getElementById('muteBtn'); if (mb) mb.innerText = '🔊';
}

function openPlayerAudioModal() {
  const box = document.getElementById('audioModalTracks'), sl = document.getElementById('playerVolSlider'), vt = document.getElementById('playerVolTxt');
  const activeMedia = extAudio || document.querySelector('#playerContainer video, #playerContainer audio');
  if (activeMedia && sl && vt) { const curV = activeMedia.muted ? 0 : activeMedia.volume; sl.value = String(curV); vt.innerText = Math.round(curV * 100) + '%'; }
  if (box) {
    let html = '<button onclick="restoreMainAudio();document.getElementById(\'audioModal\').classList.add(\'hidden\')" class="w-full text-right bg-[#090d1a] border border-emerald-700 px-3 py-2.5 rounded-xl text-xs font-bold text-emerald-300">🔊 الصوت الرئيسي</button>';
    if (hlsInst && hlsInst.audioTracks && hlsInst.audioTracks.length) html += hlsInst.audioTracks.map((t, i) => '<button onclick="changeAudioTrack(\'hls:' + i + '\');document.getElementById(\'audioModal\').classList.add(\'hidden\')" class="w-full text-right bg-[#090d1a] border border-blue-800 px-3 py-2.5 rounded-xl text-xs font-bold">🔊 ' + escapeHtml(t.name || t.lang || ('صوت ' + (i + 1))) + '</button>').join('');
    if (dashInst && dashInst.getTracksFor) { try { const dTracks = dashInst.getTracksFor('audio') || []; if (dTracks.length > 1) html += dTracks.map((t, i) => '<button onclick="changeAudioTrack(\'dash:' + i + '\');document.getElementById(\'audioModal\').classList.add(\'hidden\')" class="w-full text-right bg-[#090d1a] border border-blue-800 px-3 py-2.5 rounded-xl text-xs font-bold">🔊 ' + escapeHtml(t.lang || ('صوت ' + (i + 1))) + '</button>').join(''); } catch(e) {} }
    if (curAudiosList.length) html += curAudiosList.map(a => '<button onclick="changeAudioTrack(\'' + escapeHtml(a.url) + '\');document.getElementById(\'audioModal\').classList.add(\'hidden\')" class="w-full text-right bg-[#090d1a] border border-purple-700 px-3 py-2.5 rounded-xl text-xs font-bold">🎵 ' + escapeHtml(a.label) + '</button>').join('');
    box.innerHTML = html;
  }
  document.getElementById('audioModal').classList.remove('hidden');
}

function openTvShareModal(rawUrl, title, matchId) {
  _curTvStreamUrl = safeUrl(parseServerUrls(rawUrl)[0] ? parseServerUrls(rawUrl)[0].url : rawUrl);
  const base = location.origin + location.pathname;
  _curTvPageUrl = matchId ? (base + '?match=' + encodeURIComponent(matchId)) : ((appSettings && rawUrl === appSettings.liveUrl) ? (base + '?live=1') : base);
  document.getElementById('tvShareTitle').innerText = title || 'LIVE TV';
  const st = document.getElementById('tvShareStat'); if (st) st.classList.add('hidden');
  document.getElementById('tvShareModal').classList.remove('hidden');
}

async function triggerBrowserCast() {
  const st = document.getElementById('tvShareStat'), v = document.querySelector('#playerContainer video');
  if (v && v.remote && typeof v.remote.prompt === 'function') { try { await v.remote.prompt(); return; } catch(e) {} }
  if (window.PresentationRequest && _curTvPageUrl) { try { const req = new PresentationRequest([_curTvPageUrl]); await req.start(); return; } catch(e) {} }
  if (st) { st.classList.remove('hidden'); st.innerText = '💡 تأكد أن الهاتف والتلفاز على نفس شبكة Wi-Fi، أو فعّل «بث الشاشة / Smart View» من شريط الهاتف.'; }
}

async function shareTvNative() {
  const title = document.getElementById('tvShareTitle').innerText || 'LIVE TV', st = document.getElementById('tvShareStat');
  if (navigator.share) { try { await navigator.share({ title: title, text: '📺 ' + title + ' — LIVE TV', url: _curTvPageUrl }); return; } catch(e) {} }
  if (st) { st.classList.remove('hidden'); st.innerText = '💡 استخدم ميزة «بث الشاشة / Cast» من إعدادات هاتفك لمشاركة الشاشة مع التلفاز.'; }
}

function castCurrentToTv() { openTvShareModal(curRawUrl, curMediaTitle, curMatchId); }
function castLiveToTv() { if (!appSettings || !appSettings.liveUrl) return; if (document.getElementById('playerModal').classList.contains('hidden')) openLivePlayer(); openTvShareModal(appSettings.liveUrl, appSettings.liveTitle || 'البث المباشر', ''); }
function castMatchToTv(id) { const m = matchesList.find(x => x.id === id); if (!m) return; if (m.link && document.getElementById('playerModal').classList.contains('hidden')) openMatchPlayer(id); openTvShareModal(m.link || '', m.team1 + ' - ' + m.team2, m.id); }

function changePlayerServer(idx) { idx = parseInt(idx, 10); if (!curServerList[idx]) return; curServerIdx = idx; const sSel = document.getElementById('serverSelect'); if (sSel) sSel.value = String(idx); attachVideo(document.getElementById('playerContainer'), curServerList[idx].url, curIsStream, curSubUrl, 0); }
function triggerPlayerAd() { if (appSettings && appSettings.adsEnabled && window.AndroidAds && window.LIVETV_ADMOB) { try { if (window.AndroidAds.showInterstitial && window.LIVETV_ADMOB.interstitialId) window.AndroidAds.showInterstitial(window.LIVETV_ADMOB.interstitialId); } catch(e) {} } }
function openLivePlayer() { if (appSettings && appSettings.liveUrl) { curMatchId = ''; openPlayer(appSettings.liveUrl, appSettings.liveTitle || 'البث المباشر', false, -1); } }
function openMediaIdx(idx) { const m = renderedMedia[idx]; if (m) { curMatchId = ''; openPlayer(m.link, m.title, !!m.fromIptv, -1, m.audioTracks, m.subUrl); } }
function openMatchPlayer(id) { const m = matchesList.find(x => x.id === id); if (m && m.link) { curMatchId = m.id; openPlayer(m.link, m.team1 + ' - ' + m.team2, false, -1, m.audio2 ? ('تعليق 2=' + m.audio2) : '', m.subUrl); } }
function openIptvUser(idx) { const ch = renderedUserIptv[idx]; if (ch) { curMatchId = ''; openPlayer(ch.url, ch.name, true, idx, ch.audioTracks || ''); } }

function syncRxLayout(show) { document.getElementById('playerRxPanel').classList.toggle('hidden', !show); }
function togglePlayerRx() { rxOpen = !rxOpen; syncRxLayout(rxOpen); }

function openPlayer(rawUrl, title, isStream, iptvIdx, audioRaw, subUrl) {
  if (window.pauseRadio) pauseRadio();
  autoSkipStreak = 0; curMediaTitle = title || 'LIVE TV';
  ensureExtraBtns(); triggerPlayerAd();
  const isCh = (iptvIdx !== undefined && iptvIdx >= 0);
  document.getElementById('prevChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('nextChBtn').classList.toggle('hidden', !isCh);
  document.getElementById('toggleRxBtn').classList.toggle('hidden', !isCh);
  /* إظهار قائمة القنوات مباشرة عند دخول مشغل القنوات */
  rxOpen = isCh; syncRxLayout(isCh);
  playerBarsHidden = false;
  document.getElementById('playerBottomBar').classList.remove('hidden');
  document.getElementById('showBarsBtn').classList.add('hidden');

  if (isCh) { activeIptvIdx = iptvIdx; document.getElementById('playerChName').innerText = 'CH ' + String(iptvIdx + 1).padStart(3, '0') + ' • ' + title; renderPlayerStrip(); }
  else document.getElementById('playerChName').innerText = title || 'LIVE TV';

  curServerList = parseServerUrls(rawUrl); curServerIdx = 0;
  const sSel = document.getElementById('serverSelect');
  if (sSel) {
    if (curServerList.length > 1) { sSel.innerHTML = curServerList.map((s, i) => '<option value="' + i + '">📡 ' + escapeHtml(s.label) + '</option>').join(''); sSel.classList.remove('hidden'); }
    else { sSel.innerHTML = ''; sSel.classList.add('hidden'); }
  }

  curAudiosList = parseAudioList(audioRaw);
  const aSel = document.getElementById('audioSelect');
  if (aSel) {
    if (curAudiosList.length) { aSel.innerHTML = '<option value="__main__">🔊 الرئيسي</option>' + curAudiosList.map(a => '<option value="' + escapeHtml(a.url) + '">🔊 ' + escapeHtml(a.label) + '</option>').join(''); aSel.classList.remove('hidden'); }
    else { aSel.innerHTML = ''; aSel.classList.add('hidden'); }
  }

  attachVideo(document.getElementById('playerContainer'), curServerList.length ? curServerList[0].url : rawUrl, isStream, subUrl, 0);
  document.getElementById('playerModal').classList.remove('hidden');
  if (isCh) { const actRow = document.querySelector('#playerChStrip [data-act="1"]'); if (actRow) setTimeout(() => actRow.scrollIntoView({ block: 'nearest' }), 120); }
}

function renderPlayerStrip() {
  const q = (document.getElementById('pChSearch').value || '').toLowerCase();
  document.getElementById('playerChStrip').innerHTML = renderedUserIptv.slice(0, 400).map((ch, i) => {
    const num = String(i + 1).padStart(3, '0'); if (q && !(ch.name || '').toLowerCase().includes(q) && !num.includes(q)) return '';
    const act = i === activeIptvIdx, rowCls = act ? 'bg-neutral-800 border-r-4 border-yellow-400 text-yellow-300' : 'bg-neutral-950 text-white border-r-4 border-transparent';
    const img = ch.logo
      ? '<img loading="lazy" referrerpolicy="no-referrer" src="' + escapeHtml(safeUrl(ch.logo)) + '" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'inline\';" class="max-h-5 max-w-full object-contain"><span style="display:none" class="text-[10px]">📺</span>'
      : '<span class="text-[10px]">📺</span>';
    return '<div data-act="' + (act ? '1' : '0') + '" onclick="switchPlayerCh(' + i + ')" class="cursor-pointer ' + rowCls + ' rounded-lg px-2 py-1.5 flex items-center gap-2"><span class="text-[10px] font-mono text-gray-400">' + num + '</span><div class="w-7 h-5 bg-neutral-900 border border-neutral-700 rounded flex items-center justify-center shrink-0 p-0.5 overflow-hidden">' + img + '</div><span class="text-xs font-bold truncate flex-1">' + escapeHtml(ch.name) + '</span><span class="text-[9px] bg-black text-gray-400 px-1 rounded">HD</span></div>';
  }).join('');
}

function switchPlayerCh(idx, isAutoSkip) {
  if (!isAutoSkip) autoSkipStreak = 0;
  const ch = renderedUserIptv[idx]; if (!ch) return; activeIptvIdx = idx; curMediaTitle = ch.name || 'LIVE TV'; curMatchId = ''; chSwitchAdCount++; if (chSwitchAdCount % 5 === 0) triggerPlayerAd();
  document.getElementById('playerChName').innerText = 'CH ' + String(idx + 1).padStart(3, '0') + ' • ' + ch.name;
  curServerList = parseServerUrls(ch.url); curServerIdx = 0;
  const sSel = document.getElementById('serverSelect');
  if (sSel) { if (curServerList.length > 1) { sSel.innerHTML = curServerList.map((s, i) => '<option value="' + i + '">📡 ' + escapeHtml(s.label) + '</option>').join(''); sSel.classList.remove('hidden'); } else { sSel.innerHTML = ''; sSel.classList.add('hidden'); } }
  renderPlayerStrip();
  const actRow = document.querySelector('#playerChStrip [data-act="1"]'); if (actRow) actRow.scrollIntoView({ block: 'nearest' });
  attachVideo(document.getElementById('playerContainer'), curServerList.length ? curServerList[0].url : ch.url, true, '', 0);
}
function prevPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx - 1 + renderedUserIptv.length) % renderedUserIptv.length); }
function nextPlayerCh() { if (renderedUserIptv.length) switchPlayerCh((activeIptvIdx + 1) % renderedUserIptv.length); }
function toggleExpandPlayer() { togglePlayerBars(); }
function togglePlayerFull() { const box = document.getElementById('playerModalBox'); if (!document.fullscreenElement) { if (box.requestFullscreen) box.requestFullscreen(); else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen(); if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } else document.exitFullscreen().catch(() => {}); }
function closePlayer() { stopStream(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.getElementById('playerContainer').innerHTML = ''; document.getElementById('playerModal').classList.add('hidden'); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePlayer(); document.getElementById('audioModal').classList.add('hidden'); document.getElementById('tvShareModal').classList.add('hidden'); document.getElementById('updateModal').classList.add('hidden'); document.getElementById('langModal').classList.add('hidden'); } });
