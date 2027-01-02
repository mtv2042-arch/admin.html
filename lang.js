const LANGS = {
  ar:{name:'العربية',rtl:1,sub:'مباريات • أفلام • مسلسلات • قنوات • راديو',m:'مباريات',v:'أفلام ومسلسلات',c:'قنوات',rad:'راديو',a:'أفلييت',all:'الكل',mov:'أفلام',ser:'مسلسلات',ani:'رسوم متحركة',ch:'قنوات',srch:'بحث...',live:'بث مباشر',int:'مشغل داخلي',buy:'اشتري العرض الآن',exp:'تكبير',off:'وضع عدم الاتصال — بيانات محفوظة'},
  en:{name:'English',rtl:0,sub:'Matches • Movies • Series • Channels • Radio',m:'Matches',v:'Movies & Series',c:'Channels',rad:'Radio',a:'Affiliate',all:'All',mov:'Movies',ser:'Series',ani:'Cartoons',ch:'Channels',srch:'Search...',live:'LIVE',int:'Play Inside',buy:'Buy Offer Now',exp:'Expand',off:'Offline Mode — Cached Data'},
  fr:{name:'Français',rtl:0,sub:'Matchs • Films • Séries • Chaînes • Radio',m:'Matchs',v:'Films & Séries',c:'Chaînes',rad:'Radio',a:'Affiliation',all:'Tout',mov:'Films',ser:'Séries',ani:'Dessins animés',ch:'Chaînes',srch:'Rechercher...',live:'DIRECT',int:'Lecteur Interne',buy:'Acheter',exp:'Agrandir',off:'Hors ligne — Données en cache'},
  es:{name:'Español',rtl:0,sub:'Partidos • Películas • Series • Canales • Radio',m:'Partidos',v:'Cine y Series',c:'Canales',rad:'Radio',a:'Afiliados',all:'Todo',mov:'Películas',ser:'Series',ani:'Dibujos',ch:'Canales',srch:'Buscar...',live:'EN VIVO',int:'Reproducir',buy:'Comprar Ahora',exp:'Ampliar',off:'Sin conexión'},
  de:{name:'Deutsch',rtl:0,sub:'Spiele • Filme • Serien • Kanäle • Radio',m:'Spiele',v:'Filme & Serien',c:'Kanäle',rad:'Radio',a:'Angebote',all:'Alle',mov:'Filme',ser:'Serien',ani:'Zeichentrick',ch:'Kanäle',srch:'Suchen...',live:'LIVE',int:'Abspielen',buy:'Jetzt Kaufen',exp:'Vergrößern',off:'Offline-Modus'},
  it:{name:'Italiano',rtl:0,sub:'Partite • Film • Serie • Canali • Radio',m:'Partite',v:'Film e Serie',c:'Canali',rad:'Radio',a:'Offerte',all:'Tutti',mov:'Film',ser:'Serie',ani:'Cartoni',ch:'Canali',srch:'Cerca...',live:'DIRETTA',int:'Riproduci',buy:'Acquista Ora',exp:'Espandi',off:'Modalità Offline'},
  pt:{name:'Português',rtl:0,sub:'Jogos • Filmes • Séries • Canais • Rádio',m:'Jogos',v:'Filmes e Séries',c:'Canais',rad:'Rádio',a:'Ofertas',all:'Todos',mov:'Filmes',ser:'Séries',ani:'Desenhos',ch:'Canais',srch:'Buscar...',live:'AO VIVO',int:'Assistir',buy:'Comprar Agora',exp:'Ampliar',off:'Modo Offline'},
  tr:{name:'Türkçe',rtl:0,sub:'Maçlar • Filmler • Diziler • Kanallar • Radyo',m:'Maçlar',v:'Film & Dizi',c:'Kanallar',rad:'Radyo',a:'Fırsatlar',all:'Tümü',mov:'Filmler',ser:'Diziler',ani:'Çizgi Film',ch:'Kanallar',srch:'Ara...',live:'CANLI',int:'İç Oynatıcı',buy:'Şimdi Satın Al',exp:'Büyüt',off:'Çevrimdışı Mod'},
  ru:{name:'Русский',rtl:0,sub:'Матчи • Фильмы • Сериалы • Каналы • Радио',m:'Матчи',v:'Кино и Сериалы',c:'Каналы',rad:'Радио',a:'Скидки',all:'Все',mov:'Фильмы',ser:'Сериалы',ani:'Мультфильмы',ch:'Каналы',srch:'Поиск...',live:'ЭФИР',int:'Плеер',buy:'Купить',exp:'Увеличить',off:'Офлайн режим'},
  nl:{name:'Nederlands',rtl:0,sub:'Wedstrijden • Films • Series • Kanalen • Radio',m:'Wedstrijden',v:'Films & Series',c:'Kanalen',rad:'Radio',a:'Deals',all:'Alles',mov:'Films',ser:'Series',ani:'Tekenfilms',ch:'Kanalen',srch:'Zoeken...',live:'LIVE',int:'Afspelen',buy:'Nu Kopen',exp:'Vergroot',off:'Offline modus'},
  pl:{name:'Polski',rtl:0,sub:'Mecze • Filmy • Seriale • Kanały • Radio',m:'Mecze',v:'Filmy i Seriale',c:'Kanały',rad:'Radio',a:'Oferty',all:'Wszystko',mov:'Filmy',ser:'Seriale',ani:'Kreskówki',ch:'Kanały',srch:'Szukaj...',live:'NA ŻYWO',int:'Odtwórz',buy:'Kup Teraz',exp:'Powiększ',off:'Tryb offline'},
  uk:{name:'Українська',rtl:0,sub:'Матчі • Фільми • Серіали • Канали • Радіо',m:'Матчі',v:'Фільми',c:'Канали',rad:'Радіо',a:'Знижки',all:'Усі',mov:'Фільми',ser:'Серіали',ani:'Мультфільми',ch:'Канали',srch:'Пошук...',live:'ЕФІР',int:'Плеєр',buy:'Купити',exp:'Збільшити',off:'Офлайн режим'},
  ro:{name:'Română',rtl:0,sub:'Meciuri • Filme • Seriale • Canale • Radio',m:'Meciuri',v:'Filme și Seriale',c:'Canale',rad:'Radio',a:'Oferte',all:'Toate',mov:'Filme',ser:'Seriale',ani:'Desene',ch:'Canale',srch:'Căutare...',live:'LIVE',int:'Redare',buy:'Cumpără',exp:'Mărește',off:'Mod Offline'},
  hi:{name:'हिन्दी',rtl:0,sub:'मैच • फिल्में • सीरीज • चैनल • रेडियो',m:'मैच',v:'फिल्में',c:'चैनल',rad:'रेडियो',a:'ऑफ़र',all:'सभी',mov:'फिल्में',ser:'सीरीज',ani:'कार्टून',ch:'चैनल',srch:'खोजें...',live:'लाइव',int:'प्लेयर',buy:'अभी खरीदें',exp:'बड़ा करें',off:'ऑफ़लाइन मोड'},
  ur:{name:'اردو',rtl:1,sub:'میچز • فلمیں • ڈرامے • چینلز • ریڈیو',m:'میچز',v:'فلمیں',c:'چینلز',rad:'ریڈیو',a:'آفرز',all:'سب',mov:'فلمیں',ser:'ڈرامے',ani:'کارٹون',ch:'چینلز',srch:'تلاش...',live:'براہ راست',int:'اندرونی پلیئر',buy:'ابھی خریدیں',exp:'بڑا کریں',off:'آف لائن موڈ'},
  fa:{name:'فارسی',rtl:1,sub:'مسابقات • فیلم‌ها • سریال‌ها • شبکه‌ها • رادیو',m:'مسابقات',v:'فیلم و سریال',c:'شبکه‌ها',rad:'رادیو',a:'پیشنهادها',all:'همه',mov:'فیلم‌ها',ser:'سریال‌ها',ani:'کارتون',ch:'شبکه‌ها',srch:'جستجو...',live:'پخش زنده',int:'پخش داخلی',buy:'خرید آنلاین',exp:'بزرگنمایی',off:'حالت آفلاین'},
  id:{name:'Indonesia',rtl:0,sub:'Laga • Film • Serial • Saluran • Radio',m:'Laga',v:'Film & Serial',c:'Saluran',rad:'Radio',a:'Promo',all:'Semua',mov:'Film',ser:'Serial',ani:'Kartun',ch:'Saluran',srch:'Cari...',live:'LANGSUNG',int:'Putar',buy:'Beli Sekarang',exp:'Perbesar',off:'Mode Offline'},
  zh:{name:'中文',rtl:0,sub:'赛事 • 电影 • 剧集 • 频道 • 广播',m:'赛事',v:'影视',c:'频道',rad:'广播',a:'优惠',all:'全部',mov:'电影',ser:'剧集',ani:'动漫',ch:'频道',srch:'搜索...',live:'直播',int:'内置播放',buy:'立即购买',exp:'放大',off:'离线模式'},
  ja:{name:'日本語',rtl:0,sub:'試合 • 映画 • ドラマ • チャンネル • ラジオ',m:'試合',v:'映画・ドラマ',c:'チャンネル',rad:'ラジオ',a:'お得',all:'すべて',mov:'映画',ser:'ドラマ',ani:'アニメ',ch:'チャンネル',srch:'検索...',live:'ライブ',int:'再生',buy:'今すぐ購入',exp:'拡大',off:'オフライン'},
  ko:{name:'한국어',rtl:0,sub:'경기 • 영화 • 드라마 • 채널 • 라디오',m:'경기',v:'영화/시리즈',c:'채널',rad:'라디오',a:'할인',all:'전체',mov:'영화',ser:'시리즈',ani:'만화',ch:'채널',srch:'검색...',live:'생방송',int:'재생',buy:'지금 구매',exp:'확대',off:'오프라인'},
  th:{name:'ไทย',rtl:0,sub:'แมตช์ • หนัง • ซีรีส์ • ช่องทีวี • วิทยุ',m:'แมตช์',v:'หนังและซีรีส์',c:'ช่องทีวี',rad:'วิทยุ',a:'ดีล',all:'ทั้งหมด',mov:'หนัง',ser:'ซีรีส์',ani:'การ์ตูน',ch:'ช่องทีวี',srch:'ค้นหา...',live:'สด',int:'เล่น',buy:'ซื้อเลย',exp:'ขยาย',off:'โหมดออฟไลน์'},
  vi:{name:'Tiếng Việt',rtl:0,sub:'Trận đấu • Phim • Kênh TV • Radio',m:'Trận đấu',v:'Phim & Bộ',c:'Kênh TV',rad:'Radio',a:'Ưu đãi',all:'Tất cả',mov:'Phim',ser:'Phim bộ',ani:'Hoạt hình',ch:'Kênh TV',srch:'Tìm kiếm...',live:'TRỰC TIẾP',int:'Phát',buy:'Mua Ngay',exp:'Phóng to',off:'Ngoại tuyến'},
  sw:{name:'Kiswahili',rtl:0,sub:'Mechi • Filamu • Idhaa • Redio',m:'Mechi',v:'Filamu',c:'Idhaa',rad:'Redio',a:'Ofa',all:'Zote',mov:'Filamu',ser:'Tamthilia',ani:'Katuni',ch:'Idhaa',srch:'Tafuta...',live:'MUBASHARA',int:'Cheza',buy:'Nunua Sasa',exp:'Kuza',off:'Nje ya mtandao'},
  ber:{name:'ⵜⴰⵎⴰⵣⵉⵖⵜ',rtl:0,sub:'ⵜⵉⵎⵢⵓⵔⵉⵏ • ⵉⴼⵉⵍⵎⵏ • ⵜⵉⴱⴰⴷⵓⵜⵉⵏ • ⴰⵕⴰⴷⵢⵓ',m:'ⵜⵉⵎⵢⵓⵔⵉⵏ',v:'ⵉⴼⵉⵍⵎⵏ',c:'ⵜⵉⴱⴰⴷⵓⵜⵉⵏ',rad:'ⴰⵕⴰⴷⵢⵓ',a:'ⵜⵉⵎⵙⵖⵉⵡⵉⵏ',all:'ⴰⴽⴽⵯ',mov:'ⵉⴼⵉⵍⵎⵏ',ser:'ⵉⵙⵓⵔⴰ',ani:'ⵓⵏⵓⵖⵏ',ch:'ⵜⵉⴱⴰⴷⵓⵜⵉⵏ',srch:'ⵔⵣⵓ...',live:'ⵙ ⵓⵙⵔⵉⴷ',int:'ⴰⵙⵏⵓⴱⴳ',buy:'ⵙⵖ ⴷⵖⵉ',exp:'ⵙⵉⵎⵖⵓⵔ',off:'ⴱⵍⴰ ⴰⵏⵜⵉⵔⵏⵉⵜ'}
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
  if (window.renderRadio) renderRadio();
  if (window.renderAffiliates) renderAffiliates();
}
function loadGoogleTranslate() {
  if (window.google && window.google.translate) return;
  window.googleTranslateElementInit = function() { new google.translate.TranslateElement({ pageLanguage: 'ar' }, 'google_translate_element'); };
  const s = document.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  document.body.appendChild(s);
}
