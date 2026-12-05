const firebaseConfig = { apiKey: "AIzaSyBja0Ng4hAkEn6h1vOkmaeLFccxLZ8BciI", authDomain: "ourika-shopping.firebaseapp.com", projectId: "ourika-shopping", storageBucket: "ourika-shopping.firebasestorage.app", messagingSenderId: "97880001234", appId: "1:97880001234:android:2076d4d4a6f49a9bb03b0b" };
const APP_VERSION = "1.0", ADMIN_WHATSAPP = "212715911036", ADMIN_PHONE = "0715911036";
let db = null, posts = [], mediaList = [], appSettings = null, currentCategory = 'الكل', currentMediaType = 'الكل', selectedProductForOrder = null;
document.getElementById('currentVerLabel').innerText = APP_VERSION;
function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function safeUrl(u) { u = (u || '').trim(); if (!u || /^javascript:/i.test(u)) return '#'; return /^https?:\/\//i.test(u) ? u : 'https://' + u; }

try {
  if (typeof firebase === 'undefined') { document.getElementById('postsContainer').innerHTML = '<div class="text-center py-8 bg-amber-50 text-amber-800 rounded-xl p-4 text-xs">⚠️ تعذر الاتصال بالإنترنت.</div>'; }
  else {
    firebase.initializeApp(firebaseConfig); db = firebase.firestore();
    db.collection('posts').orderBy('createdAt', 'desc').onSnapshot(s => { posts = s.docs.map(d => ({ id: d.id, ...d.data() })); renderPosts(); },
      () => { document.getElementById('postsContainer').innerHTML = '<div class="text-center py-8 bg-red-50 text-red-600 rounded-xl p-4 text-xs">⚠️ تأكد من قواعد Firestore Rules.</div>'; });
    db.collection('media').orderBy('createdAt', 'desc').onSnapshot(s => { mediaList = s.docs.map(d => ({ id: d.id, ...d.data() })); renderMedia(); },
      () => { document.getElementById('mediaContainer').innerHTML = '<div class="text-center py-6 text-gray-400 text-xs">أضف قسم media في Firestore Rules.</div>'; });
    db.collection('settings').doc('app').onSnapshot(doc => { if (doc.exists) { appSettings = doc.data(); applyAppSettings(); } }, () => {});
  }
} catch (e) {}

function applyAppSettings() {
  if (!appSettings) return;
  const liveOk = !!(appSettings.liveEnabled && appSettings.liveUrl);
  document.getElementById('liveNoticeBtn').classList.toggle('hidden', !liveOk);
  document.getElementById('liveBox').classList.toggle('hidden', !liveOk);
  if (liveOk) {
    document.getElementById('liveTitle').innerText = appSettings.liveTitle || "البث المباشر";
    document.getElementById('liveWatchBtn').href = safeUrl(appSettings.liveUrl);
    const lImg = document.getElementById('liveImg');
    if (appSettings.liveImage) { lImg.src = appSettings.liveImage; lImg.classList.remove('hidden'); lImg.style.display = 'block'; } else lImg.classList.add('hidden');
  }
  const dlOk = !!(appSettings.downloadEnabled && appSettings.downloadAppUrl);
  document.getElementById('downloadAppCard').classList.toggle('hidden', !dlOk);
  if (dlOk) {
    document.getElementById('downloadAppText').innerText = appSettings.downloadAppText || "نسخة الأندرويد الرسمية جاهزة للتحميل.";
    document.getElementById('downloadAppBtn').href = safeUrl(appSettings.downloadAppUrl);
  }
  window.OURIKA_ADMOB = { appId: appSettings.admobAppId || "", bannerId: appSettings.admobBannerId || "", interstitialId: appSettings.admobInterstitialId || "" };
  if (window.AndroidAds && appSettings.adsEnabled && appSettings.admobBannerId) { try { window.AndroidAds.loadBanner(appSettings.admobBannerId); } catch(e) {} }
  const slot = document.getElementById('adBannerSlot');
  if (appSettings.adsEnabled && (appSettings.adBannerImg || appSettings.adBannerText)) {
    slot.classList.remove('hidden');
    document.getElementById('adBannerLink').href = safeUrl(appSettings.adBannerLink);
    const img = document.getElementById('adBannerImg'), txt = document.getElementById('adBannerText');
    if (appSettings.adBannerImg) { img.src = appSettings.adBannerImg; img.classList.remove('hidden'); img.style.display = 'block'; } else img.classList.add('hidden');
    if (appSettings.adBannerText) { txt.innerText = appSettings.adBannerText; txt.classList.remove('hidden'); } else txt.classList.add('hidden');
    document.getElementById('admobTag').innerText = appSettings.admobBannerId ? "AdMob Ready" : "";
  } else slot.classList.add('hidden');
  checkAppUpdate(false);
}

function checkAppUpdate(manual) {
  if (!appSettings || !appSettings.updateEnabled) { if (manual) alert("✅ تطبيقك محدث (" + APP_VERSION + ")"); return; }
  if (appSettings.latestVersion && appSettings.latestVersion !== APP_VERSION) {
    document.getElementById('updateVerText').innerText = "الإصدار الجديد: " + appSettings.latestVersion;
    document.getElementById('updateMsgText').innerText = appSettings.updateMessage || "يتوفر تحديث جديد للتطبيق.";
    document.getElementById('updateDownloadBtn').href = safeUrl(appSettings.updateUrl);
    document.getElementById('updateLaterBtn').classList.toggle('hidden', !!appSettings.forceUpdate);
    document.getElementById('updateModal').classList.remove('hidden');
  } else if (manual) alert("✅ أنت تستخدم أحدث إصدار (" + APP_VERSION + ")");
}

function switchTab(tab) { ['home', 'media', 'delivery', 'channel'].forEach(t => { document.getElementById('tab-' + t).classList.add('hidden'); document.getElementById('nav-' + t).className = "text-gray-400 flex flex-col items-center"; }); document.getElementById('tab-' + tab).classList.remove('hidden'); document.getElementById('nav-' + tab).className = "text-emerald-600 flex flex-col items-center"; }
function setCategory(cat) { currentCategory = cat; document.querySelectorAll('.cat-btn').forEach(b => { b.className = b.getAttribute('data-cat') === cat ? "cat-btn bg-emerald-600 text-white px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap" : "cat-btn bg-white text-gray-600 border px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap"; }); renderPosts(); }
function setMediaType(tp) { currentMediaType = tp; document.querySelectorAll('.mtype-btn').forEach(b => { b.className = b.getAttribute('data-mtype') === tp ? "mtype-btn bg-emerald-600 text-white px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap" : "mtype-btn bg-white text-gray-600 border px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap"; }); renderMedia(); }

function renderPosts() {
  const c = document.getElementById('postsContainer'), q = (document.getElementById('searchInput').value || '').toLowerCase();
  const filtered = posts.filter(p => (currentCategory === 'الكل' || p.category === currentCategory) && ((p.title || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q) || (p.location || '').toLowerCase().includes(q)));
  if (!filtered.length) { c.innerHTML = '<div class="text-center py-10 text-gray-400 text-sm bg-white rounded-2xl border p-6">لا توجد عروض منشورة حالياً.</div>'; return; }
  c.innerHTML = filtered.map(p => {
    const tm = p.createdAt && p.createdAt.toDate ? p.createdAt.toDate().toLocaleDateString('ar-MA') : 'الآن';
    return `<article class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">${p.image ? `<img src="${escapeHtml(p.image)}" onerror="this.style.display='none'" class="w-full aspect-9-16 object-cover bg-gray-100">` : ''}<div class="p-4 space-y-2"><div class="flex items-center justify-between text-[11px]"><span class="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-0.5 rounded-full">${escapeHtml(p.category)}</span><span class="text-gray-400">📅 ${tm}</span></div><h3 class="font-bold text-base text-gray-900">${escapeHtml(p.title)}</h3><p class="text-xs text-gray-600 leading-relaxed whitespace-pre-line">${escapeHtml(p.description)}</p><div class="pt-2 border-t border-gray-100 space-y-2"><div class="flex items-center justify-between"><p class="text-emerald-600 font-extrabold text-sm">${escapeHtml(p.price)}</p><p class="text-[11px] text-gray-400">📍 ${escapeHtml(p.location || 'أوريكا')}</p></div><div class="grid grid-cols-3 gap-1.5"><button onclick="openOrderModal('${p.id}')" class="bg-emerald-600 text-white text-xs font-bold py-2 rounded-xl">🛒 اطلب</button><a href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('السلام عليكم، أود الاستفسار عن: ' + p.title)}" target="_blank" class="bg-green-50 text-green-700 border border-green-200 text-center text-xs font-bold py-2 rounded-xl">💬 واتساب</a><a href="tel:${ADMIN_PHONE}" class="bg-gray-100 text-gray-800 text-center text-xs font-bold py-2 rounded-xl border">📞 اتصال</a></div></div></div></article>`;
  }).join('');
}

function renderMedia() {
  const c = document.getElementById('mediaContainer');
  const filtered = mediaList.filter(m => currentMediaType === 'الكل' || m.mediaType === currentMediaType);
  if (!filtered.length) { c.innerHTML = '<div class="text-center py-10 text-gray-400 text-sm bg-white rounded-2xl border p-6">لا توجد فيديوهات أو أخبار أو أفلام حالياً.</div>'; return; }
  c.innerHTML = filtered.map(m => {
    const icon = m.mediaType === 'أفلام' ? '🎬' : m.mediaType === 'أخبار' ? '📰' : '📹';
    return `<article class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">${m.image ? `<img src="${escapeHtml(m.image)}" onerror="this.style.display='none'" class="w-full aspect-9-16 object-cover bg-gray-100">` : ''}<div class="p-4 space-y-2"><span class="inline-block bg-gray-100 text-gray-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">${icon} ${escapeHtml(m.mediaType)}</span><h3 class="font-bold text-base text-gray-900">${escapeHtml(m.title)}</h3>${m.description ? `<p class="text-xs text-gray-600">${escapeHtml(m.description)}</p>` : ''}<a href="${escapeHtml(safeUrl(m.link))}" target="_blank" class="block w-full text-center bg-emerald-600 text-white text-xs font-bold py-2.5 rounded-xl shadow">▶️ فتح / مشاهدة الآن</a></div></article>`;
  }).join('');
}

function openOrderModal(id) { selectedProductForOrder = posts.find(p => p.id === id); if (!selectedProductForOrder) return; document.getElementById('modalProductTitle').innerText = selectedProductForOrder.title + " — " + selectedProductForOrder.price; document.getElementById('orderModal').classList.remove('hidden'); }
function closeOrderModal() { document.getElementById('orderModal').classList.add('hidden'); }
async function submitProductOrder(e) {
  e.preventDefault(); if (!db || !selectedProductForOrder) return;
  const b = document.getElementById('ordSubmitBtn'); b.disabled = true; b.innerText = "⏳ جاري الإرسال...";
  try {
    await db.collection('orders').add({ orderKind: "شراء منتج", productTitle: selectedProductForOrder.title, price: selectedProductForOrder.price, customerName: document.getElementById('ordName').value.trim(), customerPhone: document.getElementById('ordPhone').value.trim(), details: "العنوان: " + document.getElementById('ordAddress').value.trim(), status: "قيد الانتظار", createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    closeOrderModal(); e.target.reset(); alert("✅ تم إرسال طلبك بنجاح!");
  } catch (err) { alert("تعذر إرسال الطلب، يمكنك الطلب عبر واتساب."); }
  b.disabled = false; b.innerText = "إرسال الطلب";
}
async function submitDelivery(e) {
  e.preventDefault(); const b = document.getElementById('delSubmitBtn'); b.disabled = true; b.innerText = "⏳ جاري الإرسال...";
  const type = document.getElementById('delType').value, from = document.getElementById('delFrom').value.trim(), to = document.getElementById('delTo').value.trim(), name = document.getElementById('delName').value.trim(), phone = document.getElementById('delPhone').value.trim(), notes = document.getElementById('delNotes').value.trim();
  if (db) { try { await db.collection('orders').add({ orderKind: "نقل وتوصيل", productTitle: type, customerName: name, customerPhone: phone, details: `من: ${from} | إلى: ${to} | ملاحظات: ${notes}`, status: "قيد الانتظار", createdAt: firebase.firestore.FieldValue.serverTimestamp() }); } catch (err) {} }
  const msg = `*طلب توصيل جديد - Ourika Shopping*%0A• الاسم: ${name}%0A• الخدمة: ${type}%0A• من: ${from}%0A• إلى: ${to}%0A• الهاتف: ${phone}%0A• التفاصيل: ${notes}`;
  e.target.reset(); b.disabled = false; b.innerText = "إرسال طلب التوصيل الآن"; alert("✅ تم تسجيل طلب التوصيل!");
  window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${msg}`, '_blank');
                    }
