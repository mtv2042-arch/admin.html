const LANGS = {
  ar:{name:'العربية',rtl:1,sub:'مباريات • أفلام • مسلسلات • قنوات',m:'مباريات',v:'أفلام ومسلسلات',c:'قنوات',a:'أفلييت',all:'الكل',mov:'أفلام',ser:'مسلسلات',ch:'قنوات',srch:'بحث...',live:'بث مباشر',int:'مشغل داخلي',ext:'خارجي',buy:'اشتري العرض الآن',exp:'تكبير',off:'وضع عدم الاتصال — بيانات محفوظة'},
  en:{name:'English',rtl:0,sub:'Matches • Movies • Series • Channels',m:'Matches',v:'Movies & Series',c:'Channels',a:'Affiliate',all:'All',mov:'Movies',ser:'Series',ch:'Channels',srch:'Search...',live:'LIVE',int:'Play Inside',ext:'External',buy:'Buy Offer Now',exp:'Expand',off:'Offline Mode — Cached Data'},
  fr:{name:'Français',rtl:0,sub:'Matchs • Films • Séries • Chaînes',m:'Matchs',v:'Films & Séries',c:'Chaînes',a:'Affiliation',all:'Tout',mov:'Films',ser:'Séries',ch:'Chaînes',srch:'Rechercher...',live:'DIRECT',int:'Lecteur Interne',ext:'Externe',buy:'Acheter',exp:'Agrandir',off:'Hors ligne — Données en cache'},
  es:{name:'Español',rtl:0,sub:'Partidos • Películas • Series • Canales',m:'Partidos',v:'Cine y Series',c:'Canales',a:'Afiliados',all:'Todo',mov:'Películas',ser:'Series',ch:'Canales',srch:'Buscar...',live:'EN VIVO',int:'Reproducir',ext:'Externo',buy:'Comprar Ahora',exp:'Ampliar',off:'Sin conexión'},
  de:{name:'Deutsch',rtl:0,sub:'Spiele • Filme • Serien • Kanäle',m:'Spiele',v:'Filme & Serien',c:'Kanäle',a:'Angebote',all:'Alle',mov:'Filme',ser:'Serien',ch:'Kanäle',srch:'Suchen...',live:'LIVE',int:'Abspielen',ext:'Extern',buy:'Jetzt Kaufen',exp:'Vergrößern',off:'Offline-Modus'},
  it:{name:'Italiano',rtl:0,sub:'Partite • Film • Serie • Canali',m:'Partite',v:'Film e Serie',c:'Canali',a:'Offerte',all:'Tutti',mov:'Film',ser:'Serie',ch:'Canali',srch:'Cerca...',live:'DIRETTA',int:'Riproduci',ext:'Esterno',buy:'Acquista Ora',exp:'Espandi',off:'Modalità Offline'},
  pt:{name:'Português',rtl:0,sub:'Jogos • Filmes • Séries • Canais',m:'Jogos',v:'Filmes e Séries',c:'Canais',a:'Ofertas',all:'Todos',mov:'Filmes',ser:'Séries',ch:'Canais',srch:'Buscar...',live:'AO VIVO',int:'Assistir',ext:'Externo',buy:'Comprar Agora',exp:'Ampliar',off:'Modo Offline'},
  tr:{name:'Türkçe',rtl:0,sub:'Maçlar • Filmler • Diziler • Kanallar',m:'Maçlar',v:'Film & Dizi',c:'Kanallar',a:'Fırsatlar',all:'Tümü',mov:'Filmler',ser:'Diziler',ch:'Kanallar',srch:'Ara...',live:'CANLI',int:'İç Oynatıcı',ext:'Harici',buy:'Şimdi Satın Al',exp:'Büyüt',off:'Çevrimdışı Mod'},
  ru:{name:'Русский',rtl:0,sub:'Матчи • Фильмы • Сериалы • Каналы',m:'Матчи',v:'Кино и Сериалы',c:'Каналы',a:'Скидки',all:'Все',mov:'Фильмы',ser:'Сериалы',ch:'Каналы',srch:'Поиск...',live:'ЭФИР',int:'Плеер',ext:'Внешний',buy:'Купить',exp:'Увеличить',off:'Офлайн режим'},
  nl:{name:'Nederlands',rtl:0,sub:'Wedstrijden • Films • Series • Kanalen',m:'Wedstrijden',v:'Films & Series',c:'Kanalen',a:'Deals',all:'Alles',mov:'Films',ser:'Series',ch:'Kanalen',srch:'Zoeken...',live:'LIVE',int:'Afspelen',ext:'Extern',buy:'Nu Kopen',exp:'Vergroot',off:'Offline modus'},
  pl:{name:'Polski',rtl:0,sub:'Mecze • Filmy • Seriale • Kanały',m:'Mecze',v:'Filmy i Seriale',c:'Kanały',a:'Oferty',all:'Wszystko',mov:'Filmy',ser:'Seriale',ch:'Kanały',srch:'Szukaj...',live:'NA ŻYWO',int:'Odtwórz',ext:'Zewnętrzny',buy:'Kup Teraz',exp:'Powiększ',off:'Tryb offline'},
  uk:{name:'Українська',rtl:0,sub:'Матчі • Фільми • Серіали • Канали',m:'Матчі',v:'Фільми',c:'Канали',a:'Знижки',all:'Усі',mov:'Фільми',ser:'Серіали',ch:'Канали',srch:'Пошук...',live:'ЕФІР',int:'Плеєр',ext:'Зовнішній',buy:'Купити',exp:'Збільшити',off:'Офлайн режим'},
  ro:{name:'Română',rtl:0,sub:'Meciuri • Filme • Seriale • Canale',m:'Meciuri',v:'Filme și Seriale',c:'Canale',a:'Oferte',all:'Toate',mov:'Filme',ser:'Seriale',ch:'Canale',srch:'Căutare...',live:'LIVE',int:'Redare',ext:'Extern',buy:'Cumpără',exp:'Mărește',off:'Mod Offline'},
  hi:{name:'हिन्दी',rtl:0,sub:'मैच • फिल्में • सीरीज • चैनल',m:'मैच',v:'फिल्में',c:'चैनल',a:'ऑफ़र',all:'सभी',mov:'फिल्में',ser:'सीरीज',ch:'चैनल',srch:'खोजें...',live:'लाइव',int:'प्लेयर',ext:'बाहरी',buy:'अभी खरीदें',exp:'बड़ा करें',off:'ऑफ़लाइन मोड'},
  ur:{name:'اردو',rtl:1,sub:'میچز • فلمیں • ڈرامے • چینلز',m:'میچز',v:'فلمیں',c:'چینلز',a:'آفرز',all:'سب',mov:'فلمیں',ser:'ڈرامے',ch:'چینلز',srch:'تلاش...',live:'براہ راست',int:'اندرونی پلیئر',ext:'بیرونی',buy:'ابھی خریدیں',exp:'بڑا کریں',off:'آف لائن موڈ'},
  fa:{name:'فارسی',rtl:1,sub:'مسابقات • فیلم‌ها • سریال‌ها • شبکه‌ها',m:'مسابقات',v:'فیلم و سریال',c:'شبکه‌ها',a:'پیشنهادها',all:'همه',mov:'فیلم‌ها',ser:'سریال‌ها',ch:'شبکه‌ها',srch:'جستجو...',live:'پخش زنده',int:'پخش داخلی',ext:'خارجی',buy:'خرید آنلاین',exp:'بزرگنمایی',off:'حالت آفلاین'},
  id:{name:'Indonesia',rtl:0,sub:'Laga • Film • Serial • Saluran',m:'Laga',v:'Film & Serial',c:'Saluran',a:'Promo',all:'Semua',mov:'Film',ser:'Serial',ch:'Saluran',srch:'Cari...',live:'LANGSUNG',int:'Putar',ext:'Eksternal',buy:'Beli Sekarang',exp:'Perbesar',off:'Mode Offline'},
  zh:{name:'中文',rtl:0,sub:'赛事 • 电影 • 剧集 • 频道',m:'赛事',v:'影视',c:'频道',a:'优惠',all:'全部',mov:'电影',ser:'剧集',ch:'频道',srch:'搜索...',live:'直播',int:'内置播放',ext:'外部',buy:'立即购买',exp:'放大',off:'离线模式'},
  ja:{name:'日本語',rtl:0,sub:'試合 • 映画 • ドラマ • チャンネル',m:'試合',v:'映画・ドラマ',c:'チャンネル',a:'お得',all:'すべて',mov:'映画',ser:'ドラマ',ch:'チャンネル',srch:'検索...',live:'ライブ',int:'再生',ext:'外部',buy:'今すぐ購入',exp:'拡大',off:'オフライン'},
  ko:{name:'한국어',rtl:0,sub:'경기 • 영화 • 드라마 • 채널',m:'경기',v:'영화/시리즈',c:'채널',a:'할인',all:'전체',mov:'영화',ser:'시리즈',ch:'채널',srch:'검색...',live:'생방송',int:'재생',ext:'외부',buy:'지금 구매',exp:'확대',off:'오프라인'},
  th:{name:'ไทย',rtl:0,sub:'แมตช์ • หนัง • ซีรีส์ • ช่องทีวี',m:'แมตช์',v:'หนังและซีรีส์',c:'ช่องทีวี',a:'ดีล',all:'ทั้งหมด',mov:'หนัง',ser:'ซีรีส์',ch:'ช่องทีวี',srch:'ค้นหา...',live:'สด',int:'เล่น',ext:'ภายนอก',buy:'ซื้อเลย',exp:'ขยาย',off:'โหมดออฟไลน์'},
  vi:{name:'Tiếng Việt',rtl:0,sub:'Trận đấu • Phim • Kênh TV',m:'Trận đấu',v:'Phim & Bộ',c:'Kênh TV',a:'Ưu đãi',all:'Tất cả',mov:'Phim',ser:'Phim bộ',ch:'Kênh TV',srch:'Tìm kiếm...',live:'TRỰC TIẾP',int:'Phát',ext:'Ngoài',buy:'Mua Ngay',exp:'Phóng to',off:'Ngoại tuyến'},
  sw:{name:'Kiswahili',rtl:0,sub:'Mechi • Filamu • Idhaa',m:'Mechi',v:'Filamu',c:'Idhaa',a:'Ofa',all:'Zote',mov:'Filamu',ser:'Tamthilia',ch:'Idhaa',srch:'Tafuta...',live:'MUBASHARA',int:'Cheza',ext:'Nje',buy:'Nunua Sasa',exp:'Kuza',off:'Nje ya mtandao'},
  ber:{name:'ⵜⴰⵎⴰⵣⵉⵖⵜ',rtl:0,sub:'ⵜⵉⵎⵢⵓⵔⵉⵏ • ⵉⴼⵉⵍⵎⵏ • ⵜⵉⴱⴰⴷⵓⵜⵉⵏ',m:'ⵜⵉⵎⵢⵓⵔⵉⵏ',v:'ⵉⴼⵉⵍⵎⵏ',c:'ⵜⵉⴱⴰⴷⵓⵜⵉⵏ',a:'ⵜⵉⵎⵙⵖⵉⵡⵉⵏ',all:'ⴰⴽⴽⵯ',mov:'ⵉⴼⵉⵍⵎⵏ',ser:'ⵉⵙⵓⵔⴰ',ch:'ⵜⵉⴱⴰⴷⵓⵜⵉⵏ',srch:'ⵔⵣⵓ...',live:'ⵙ ⵓⵙⵔⵉⴷ',int:'ⴰⵙⵏⵓⴱⴳ',ext:'ⴱⵕⵕⴰ',buy:'ⵙⵖ ⴷⵖⵉ',exp:'ⵙⵉⵎⵖⵓⵔ',off:'ⴱⵍⴰ ⴰⵏⵜⵉⵔⵏⵉⵜ'}
};
let curLang = 'ar';
try { curLang = localStorage.getItem('livetv_lang') || 'ar'; } catch(e) {}
if (!LANGS[curLang]) curLang = 'ar';
function tr(k) { return (LANGS[curLang] && LANGS[curLang][k]) || LANGS.ar[k] || k; }
function openLangModal() {
  const g = document.getElementById('langGrid');
  if (g) g.innerHTML = Object.keys(LANGS).map(k => '<button onclick="setLang(\'' + k + '\')" class="' + (curLang === k ? 'bg-yellow-400 text-black' : 'bg-[#090d1a] text-white border border-blue-800') + ' px-2.5 py-2 rounded-xl text-xs font-bold truncate">' + LANGS[k].name + '</button>').join('');
  document.getElementById('langModal').classList.remove('hidden');
}
function setLang(k) {
  if (!LANGS[k]) return;
  curLang = k; try { localStorage.setItem('livetv_lang', k); } catch(e) {}
  applyLang(); document.getElementById('langModal').classList.add('hidden');
}
function applyLang() {
  const L = LANGS[curLang] || LANGS.ar;
  document.documentElement.dir = L.rtl ? 'rtl' : 'ltr'; document.documentElement.lang = curLang;
  document.querySelectorAll('[data-t]').forEach(el => {
    const k = el.getAttribute('data-t'); if (!L[k]) return;
    if (el.tagName === 'INPUT') el.placeholder = L[k]; else el.innerText = L[k];
  });
  if (window.renderMatches) renderMatches();
  if (window.renderMedia) renderMedia();
  if (window.renderUserIptv) renderUserIptv();
  if (window.renderAffiliates) renderAffiliates();
}
function loadGoogleTranslate() {
  if (window.google && window.google.translate) return;
  window.googleTranslateElementInit = function() { new google.translate.TranslateElement({ pageLanguage: 'ar' }, 'google_translate_element'); };
  const s = document.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  document.body.appendChild(s);
}
