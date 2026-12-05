const firebaseConfig = { apiKey: "AIzaSyBja0Ng4hAkEn6h1vOkmaeLFccxLZ8BciI", authDomain: "ourika-shopping.firebaseapp.com", projectId: "ourika-shopping", storageBucket: "ourika-shopping.firebasestorage.app", messagingSenderId: "97880001234", appId: "1:97880001234:android:2076d4d4a6f49a9bb03b0b" };
let auth = null, db = null;
function showEnvWarning(m) { const b = document.getElementById('envWarning'); if (b) { b.innerText = m; b.classList.remove('hidden'); } }
try {
  if (typeof firebase === 'undefined') showEnvWarning("⚠️ تعذر تحميل Firebase.");
  else {
    firebase.initializeApp(firebaseConfig); auth = firebase.auth(); db = firebase.firestore();
    auth.onAuthStateChanged(u => {
      document.getElementById('authSection').classList.toggle('hidden', !!u);
      document.getElementById('adminSection').classList.toggle('hidden', !u);
      if (u) startAdminListeners();
    });
  }
} catch (e) { showEnvWarning("⚠️ خطأ: " + e.message); }
function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

function handleImageFile(e, inputId, prevId, statId) {
  const file = e.target.files[0]; if (!file) return;
  document.getElementById(statId).innerText = "⏳ جاري تجهيز الصورة HD 9:16...";
  const r = new FileReader();
  r.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'), sc = Math.min(720 / img.width, 1280 / img.height, 1);
      cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      let comp = cv.toDataURL('image/jpeg', 0.82); if (comp.length > 750000) comp = cv.toDataURL('image/jpeg', 0.65);
      document.getElementById(inputId).value = comp;
      const prev = document.getElementById(prevId); prev.src = comp; prev.classList.remove('hidden');
      document.getElementById(statId).innerText = "✅ الصورة جاهزة!";
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(file);
}

async function loginAdmin(e) {
  e.preventDefault(); const errBox = document.getElementById('authError'), btn = document.getElementById('loginBtn'); errBox.classList.add('hidden');
  if (!auth) { errBox.innerText = "⚠️ تعذر الاتصال بـ Firebase."; errBox.classList.remove('hidden'); return; }
  btn.disabled = true; btn.innerText = "⏳ جاري التحقق...";
  try { await auth.signInWithEmailAndPassword(document.getElementById('loginEmail').value.trim(), document.getElementById('loginPass').value); }
  catch (err) { errBox.innerText = "الإيميل أو كلمة المرور غير صحيحة."; errBox.classList.remove('hidden'); }
  btn.disabled = false; btn.innerText = "دخول للوحة التحكم";
}
function logoutAdmin() { if (auth) auth.signOut(); }
function switchAdminTab(t) { ['publish', 'media', 'manage', 'orders', 'settings'].forEach(x => { document.getElementById('asec-' + x).classList.add('hidden'); document.getElementById('atab-' + x).className = "py-2.5 border-b-2 border-transparent text-gray-300"; }); document.getElementById('asec-' + t).classList.remove('hidden'); document.getElementById('atab-' + t).className = "py-2.5 border-b-2 border-emerald-400 text-emerald-400"; }
function parseWhatsAppPost() {
  const t = document.getElementById('quickPaste').value.trim(); if (!t) return;
  const lines = t.split('\n').filter(l => l.trim() !== ''), pm = t.match(/(\d+\s*(درهم|dh|mad))/i);
  document.getElementById('pTitle').value = lines[0] || ''; if (pm) document.getElementById('pPrice').value = pm[0];
  document.getElementById('pDesc').value = lines.slice(1).join('\n') || t;
}

async function publishPost(e) {
  e.preventDefault(); const b = document.getElementById('publishBtn'); b.disabled = true; b.innerText = "⏳ جاري النشر...";
  try {
    await db.collection('posts').add({ title: document.getElementById('pTitle').value.trim(), category: document.getElementById('pCat').value, price: document.getElementById('pPrice').value.trim(), location: document.getElementById('pLocation').value.trim() || "أوريكا", image: document.getElementById('pImage').value.trim(), description: document.getElementById('pDesc').value.trim(), createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    e.target.reset(); document.getElementById('quickPaste').value = ''; document.getElementById('imgStatus').innerText = ''; document.getElementById('imgPreview').classList.add('hidden'); alert("✅ تم نشر المنتج!");
  } catch (err) { alert("❌ خطأ: " + err.message); }
  b.disabled = false; b.innerText = "🚀 نشر في السوق";
}

async function publishMedia(e) {
  e.preventDefault(); const b = document.getElementById('mPublishBtn'); b.disabled = true; b.innerText = "⏳ جاري النشر...";
  try {
    await db.collection('media').add({ mediaType: document.getElementById('mType').value, title: document.getElementById('mTitle').value.trim(), link: document.getElementById('mLink').value.trim(), image: document.getElementById('mImage').value.trim(), description: document.getElementById('mDesc').value.trim(), createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    e.target.reset(); document.getElementById('mImgStatus').innerText = ''; document.getElementById('mImgPreview').classList.add('hidden'); alert("✅ تم النشر في قسم البث والمشاهدة!");
  } catch (err) { alert("❌ تأكد من إضافة media في Firestore Rules: " + err.message); }
  b.disabled = false; b.innerText = "🚀 نشر في قسم البث والمشاهدة";
}

async function saveAppSettings(e) {
  e.preventDefault(); const b = document.getElementById('saveSetBtn'); b.disabled = true; b.innerText = "⏳ جاري الحفظ...";
  try {
    await db.collection('settings').doc('app').set({
      liveEnabled: document.getElementById('setLiveEnabled').checked, liveTitle: document.getElementById('setLiveTitle').value.trim(), liveUrl: document.getElementById('setLiveUrl').value.trim(), liveImage: document.getElementById('setLiveImg').value.trim(),
      downloadEnabled: document.getElementById('setDownloadEnabled').checked, downloadAppUrl: document.getElementById('setDownloadUrl').value.trim(), downloadAppText: document.getElementById('setDownloadText').value.trim(),
      updateEnabled: document.getElementById('setUpdateEnabled').checked, forceUpdate: document.getElementById('setForceUpdate').checked, latestVersion: document.getElementById('setLatestVer').value.trim(), updateUrl: document.getElementById('setUpdateUrl').value.trim(), updateMessage: document.getElementById('setUpdateMsg').value.trim(),
      adsEnabled: document.getElementById('setAdsEnabled').checked, admobAppId: document.getElementById('setAdmobAppId').value.trim(), admobBannerId: document.getElementById('setAdmobBannerId').value.trim(), admobInterstitialId: document.getElementById('setAdmobInterId').value.trim(), adBannerText: document.getElementById('setAdBannerText').value.trim(), adBannerImg: document.getElementById('setAdBannerImg').value.trim(), adBannerLink: document.getElementById('setAdBannerLink').value.trim()
    }, { merge: true });
    alert("✅ تم حفظ جميع الإعدادات!");
  } catch (err) { alert("❌ تأكد من Rules: " + err.message); }
  b.disabled = false; b.innerText = "💾 حفظ جميع الإعدادات";
}

function startAdminListeners() {
  db.collection('settings').doc('app').get().then(doc => {
    if (!doc.exists) return; const s = doc.data();
    document.getElementById('setLiveEnabled').checked = !!s.liveEnabled; document.getElementById('setLiveTitle').value = s.liveTitle || ''; document.getElementById('setLiveUrl').value = s.liveUrl || ''; document.getElementById('setLiveImg').value = s.liveImage || '';
    document.getElementById('setDownloadEnabled').checked = !!s.downloadEnabled; document.getElementById('setDownloadUrl').value = s.downloadAppUrl || ''; document.getElementById('setDownloadText').value = s.downloadAppText || '';
    document.getElementById('setUpdateEnabled').checked = !!s.updateEnabled; document.getElementById('setForceUpdate').checked = !!s.forceUpdate; document.getElementById('setLatestVer').value = s.latestVersion || ''; document.getElementById('setUpdateUrl').value = s.updateUrl || ''; document.getElementById('setUpdateMsg').value = s.updateMessage || '';
    document.getElementById('setAdsEnabled').checked = !!s.adsEnabled; document.getElementById('setAdmobAppId').value = s.admobAppId || ''; document.getElementById('setAdmobBannerId').value = s.admobBannerId || ''; document.getElementById('setAdmobInterId').value = s.admobInterstitialId || ''; document.getElementById('setAdBannerText').value = s.adBannerText || ''; document.getElementById('setAdBannerImg').value = s.adBannerImg || ''; document.getElementById('setAdBannerLink').value = s.adBannerLink || '';
  }).catch(() => {});
  db.collection('posts').orderBy('createdAt', 'desc').onSnapshot(snap => {
    document.getElementById('postsCount').innerText = snap.size; const c = document.getElementById('asec-manage');
    c.innerHTML = snap.empty ? '<div class="text-center py-8 text-gray-400 text-sm">لا توجد منشورات.</div>' : snap.docs.map(d => { const p = d.data(); return `<div class="bg-white p-4 rounded-2xl shadow-sm border flex items-center justify-between gap-3"><div class="flex items-center gap-3">${p.image ? `<img src="${escapeHtml(p.image)}" class="w-10 aspect-9-16 rounded-lg object-cover">` : ''}<div><span class="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">${escapeHtml(p.category)}</span><h3 class="font-bold text-sm mt-1">${escapeHtml(p.title)}</h3><p class="text-xs text-emerald-600 font-bold">${escapeHtml(p.price)}</p></div></div><button onclick="deletePost('${d.id}')" class="bg-red-50 text-red-600 border px-3 py-1.5 rounded-xl text-xs font-bold">🗑️</button></div>`; }).join('');
  });
  db.collection('media').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const c = document.getElementById('mediaManageList');
    c.innerHTML = snap.docs.map(d => { const m = d.data(); return `<div class="bg-white p-3 rounded-xl border flex items-center justify-between gap-2"><div><span class="text-[10px] bg-gray-100 px-2 py-0.5 rounded font-bold">${escapeHtml(m.mediaType)}</span><p class="font-bold text-xs mt-1">${escapeHtml(m.title)}</p></div><button onclick="deleteMedia('${d.id}')" class="bg-red-50 text-red-600 px-2.5 py-1 rounded-lg text-xs font-bold">🗑️ حذف</button></div>`; }).join('');
  }, () => {});
  db.collection('orders').orderBy('createdAt', 'desc').onSnapshot(snap => {
    document.getElementById('ordersCount').innerText = snap.size; const c = document.getElementById('asec-orders');
    c.innerHTML = snap.empty ? '<div class="text-center py-8 text-gray-400 text-sm">لا توجد طلبات.</div>' : snap.docs.map(d => { const o = d.data(), wp = (o.customerPhone || '').replace(/\s+/g, '').replace(/^0/, '212'); return `<div class="bg-white p-4 rounded-2xl shadow-sm border space-y-2"><div class="flex justify-between items-center text-xs"><span class="font-bold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">${escapeHtml(o.orderKind)}</span><select onchange="updateOrderStatus('${d.id}', this.value)" class="border rounded-lg px-2 py-1 text-xs font-bold bg-gray-50"><option value="قيد الانتظار" ${o.status === 'قيد الانتظار' ? 'selected' : ''}>⏳ قيد الانتظار</option><option value="جاري التوصيل" ${o.status === 'جاري التوصيل' ? 'selected' : ''}>🚚 جاري التوصيل</option><option value="تم التسليم" ${o.status === 'تم التسليم' ? 'selected' : ''}>✅ تم التسليم</option></select></div><h3 class="font-bold text-sm">${escapeHtml(o.productTitle)}</h3><p class="text-xs text-gray-600">👤 <b>${escapeHtml(o.customerName)}</b> | 📞 ${escapeHtml(o.customerPhone)}</p><p class="text-xs text-gray-500">${escapeHtml(o.details)}</p><div class="flex gap-2 pt-2 border-t"><a href="tel:${escapeHtml(o.customerPhone)}" class="flex-1 text-center bg-gray-100 py-1.5 rounded-lg text-xs font-bold border">📞 اتصال</a><a href="https://wa.me/${wp}" target="_blank" class="flex-1 text-center bg-green-600 text-white py-1.5 rounded-lg text-xs font-bold">💬 واتساب</a><button onclick="deleteOrder('${d.id}')" class="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold border">🗑️</button></div></div>`; }).join('');
  });
}
async function deletePost(id) { if (confirm("حذف العرض؟")) await db.collection('posts').doc(id).delete(); }
async function deleteMedia(id) { if (confirm("حذف هذا المحتوى؟")) await db.collection('media').doc(id).delete(); }
async function updateOrderStatus(id, status) { await db.collection('orders').doc(id).update({ status }); }
async function deleteOrder(id) { if (confirm("حذف الطلب؟")) await db.collection('orders').doc(id).delete(); }
