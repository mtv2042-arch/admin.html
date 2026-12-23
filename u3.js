let iptvShards = { 0: loadCache('iptvI', []), 1: [], 2: [], 3: [], 4: [] };
function rebuildImportedIptv() { iptvImported = [].concat(iptvShards[0], iptvShards[1], iptvShards[2], iptvShards[3], iptvShards[4]); saveCache('iptvI', iptvImported.slice(0, 1500)); renderUserIptv(); renderMedia(); }
function setUserIptvGroup(idx) { userIptvGroup = userIptvGroupsArr[idx] || tr('all'); renderUserIptv(); }

function handleLocalM3u(e) {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = ev => {
    const lines = (ev.target.result || '').split(/\r?\n/), list = []; let cur = null;
    for (let l of lines) {
      l = l.trim(); if (!l) continue;
      if (l.startsWith('#EXTINF:')) cur = { kind: 'قنوات', name: l.split(',').slice(1).join(',').trim() || 'CH', group: (l.match(/group-title=["']([^"']*)["']/i) || [])[1] || 'M3U', logo: (l.match(/tvg-logo=["']([^"']*)["']/i) || [])[1] || '' };
      else if (/^(https?|rtmp|rtsp):\/\//i.test(l)) { list.push({ kind: 'قنوات', name: cur ? cur.name : 'CH', group: cur ? cur.group : 'M3U', logo: cur ? cur.logo : '', url: l }); cur = null; }
    }
    if (list.length) { iptvLocal = list; saveCache('iptvL', list.slice(0, 500)); renderUserIptv(); alert("✅ " + list.length); }
  }; r.readAsText(f);
}

function renderUserIptv() {
  const all = [...iptvSaved, ...iptvImported, ...iptvLocal].filter(x => !x.kind || x.kind === 'قنوات'), c = document.getElementById('iptvUserContainer'); if (!c) return;
  if (!all.length) { document.getElementById('userIptvGroups').innerHTML = ''; c.className = 'text-center py-8 text-blue-300 text-xs col-span-full'; c.innerHTML = '...'; return; }
  const cleanGrp = g => (!g || g.toUpperCase() === 'IPTV') ? tr('ch') : g;
  userIptvGroupsArr = [tr('all'), ...new Set(all.map(x => cleanGrp(x.group)))].slice(0, 35);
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
  c.innerHTML = renderedUserIptv.slice(0, 300).map((ch, i) => {
    const img = ch.logo ? '<img src="' + escapeHtml(ch.logo) + '" onerror="this.style.display=\'none\'" class="max-h-14 max-w-full object-contain">' : '<span class="text-2xl">📺</span>';
    return '<button onclick="openIptvUser(' + i + ')" class="bg-white rounded-2xl border-2 border-red-600 p-2 aspect-square flex flex-col items-center justify-between text-center shadow"><div class="w-full flex-1 flex items-center justify-center overflow-hidden">' + img + '</div><p class="text-[10px] font-bold text-gray-900 truncate w-full mt-1">' + escapeHtml(ch.name) + '</p></button>';
  }).join('');
}

function renderMatches() {
  const c = document.getElementById('matchesContainer'); if (!c) return;
  if (!matchesList.length) { c.innerHTML = '<div class="card-d text-center py-6 text-blue-300 text-xs col-span-full">...</div>'; return; }
  c.innerHTML = matchesList.map(m => {
    const b = m.status === 'مباشر الآن' ? 'bg-red-600 text-white animate-pulse' : (m.status === 'انتهى' || m.status === 'انتهت' ? 'bg-gray-700 text-gray-300' : 'bg-amber-500/20 text-amber-300');
    const btns = m.link ? '<div class="grid grid-cols-2 gap-2 pt-1"><button onclick="openMatchPlayer(\'' + m.id + '\')" class="bg-red-600 text-white text-xs font-bold py-2 rounded-xl">▶️ ' + tr('int') + '</button><a href="' + escapeHtml(safeUrl(m.link)) + '" target="_blank" class="text-center bg-white/10 text-white border border-white/20 text-xs font-bold py-2 rounded-xl">🌐 ' + tr('ext') + '</a></div>' : '';
    return '<div class="card-d p-4 shadow space-y-2.5"><div class="flex justify-between items-center text-[11px]"><span class="text-blue-300 font-bold">🏆 ' + escapeHtml(m.league || '') + '</span><span class="px-2.5 py-0.5 rounded-full font-bold ' + b + '">' + escapeHtml(m.status) + '</span></div><div class="flex items-center justify-between text-center gap-2 py-1"><div class="flex-1 font-bold text-sm text-white">' + escapeHtml(m.team1) + '</div><div class="bg-blue-900/80 text-yellow-300 font-extrabold text-xs px-3 py-1 rounded-lg border border-blue-700">🕒 ' + escapeHtml(m.matchTime) + '</div><div class="flex-1 font-bold text-sm text-white">' + escapeHtml(m.team2) + '</div></div>' + btns + '</div>';
  }).join('');
}

function renderMedia() {
  const c = document.getElementById('mediaContainer'); if (!c) return;
  const iptvVod = [...iptvSaved, ...iptvImported].filter(x => x.kind === 'أفلام' || x.kind === 'مسلسلات').map(x => ({ mediaType: x.kind, title: x.name, image: x.logo, link: x.url, description: x.group || '', fromIptv: true }));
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

if (db) {
  db.collection('media').orderBy('createdAt', 'desc').onSnapshot(s => { mediaList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('media', mediaList); renderMedia(); }, () => {});
  db.collection('matches').orderBy('createdAt', 'desc').onSnapshot(s => { matchesList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('matches', matchesList); renderMatches(); }, () => {});
  db.collection('affiliates').orderBy('createdAt', 'desc').onSnapshot(s => { affList = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('aff', affList); renderAffiliates(); }, () => {});
  db.collection('iptv').orderBy('createdAt', 'desc').onSnapshot(s => { iptvSaved = s.docs.map(d => ({ id: d.id, ...d.data() })); saveCache('iptvS', iptvSaved); renderUserIptv(); renderMedia(); }, () => {});
  ['iptv_playlist','iptv_playlist_1','iptv_playlist_2','iptv_playlist_3','iptv_playlist_4'].forEach((docName, idx) => {
    db.collection('settings').doc(docName).onSnapshot(doc => { iptvShards[idx] = (doc.exists && Array.isArray(doc.data().channels)) ? doc.data().channels : []; rebuildImportedIptv(); }, () => {});
  });
  db.collection('settings').doc('app').onSnapshot(doc => { if (doc.exists) { appSettings = doc.data(); saveCache('settings', appSettings); applyAppSettings(); } }, () => {});
}
applyLang(); if (appSettings) applyAppSettings();
