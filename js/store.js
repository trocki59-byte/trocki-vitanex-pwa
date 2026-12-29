/* ==========================================================================
   TROÇKİ VİTANEX v1.8.0 — Veri Katmanı (localStorage + Hesaplama Motoru)
   Tamamen yerel ve sunucusuz çalışır.
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "trocki_vitanex_v1_7";
  const APP_VERSION = "1.8.1";

  const CURRENCIES = {
    TRY: { code: "TRY", symbol: "₺", label: "Türk Lirası (₺)" },
    USD: { code: "USD", symbol: "$", label: "Amerikan Doları ($)" },
    EUR: { code: "EUR", symbol: "€", label: "Euro (€)" }
  };

  const MONTH_NAMES = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  const MONTH_SHORT = [
    "Oca", "Şub", "Mar", "Nis", "May", "Haz",
    "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"
  ];
  const DAY_NAMES = [
    "Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"
  ];
  const DAY_SHORT = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

  const INCOME_CATEGORIES = [
    { id: "maas", name: "Maaş", color: "#157A58" },
    { id: "ek_gelir", name: "Ek Gelir / Freelance", color: "#1A7A6F" },
    { id: "yatirim", name: "Yatırım / Faiz", color: "#285A8C" },
    { id: "kira_geliri", name: "Kira Geliri", color: "#486E42" },
    { id: "iade", name: "Hediye / İade", color: "#C06B26" },
    { id: "diger_gelir", name: "Diğer Gelir", color: "#6A7A73" }
  ];

  const EXPENSE_CATEGORIES = [
    { id: "kira", name: "Kira", color: "#0E6359" },
    { id: "aidat", name: "Aidat", color: "#1A7A6F" },
    { id: "fatura", name: "Faturalar", color: "#285A8C" },
    { id: "kredi", name: "Kredi Taksiti", color: "#B8424D" },
    { id: "kredi_karti", name: "Kredi Kartı", color: "#A54F5B" },
    { id: "kmh", name: "KMH / Ek Hesap", color: "#8F6426" },
    { id: "market", name: "Market", color: "#486E42" },
    { id: "yeme_icme", name: "Yeme-İçme", color: "#C06B26" },
    { id: "ulasim", name: "Ulaşım", color: "#4B5E6B" },
    { id: "saglik", name: "Sağlık", color: "#0B7A75" },
    { id: "egitim", name: "Eğitim", color: "#3B5B8A" },
    { id: "eglence", name: "Eğlence / Sosyal", color: "#9C6B82" },
    { id: "diger_gider", name: "Diğer Gider", color: "#6A7A73" }
  ];

  const PAYMENT_TYPES = {
    kredi: "Kredi Taksiti",
    kredi_karti: "Kredi Kartı",
    kmh: "KMH",
    kira: "Kira",
    aidat: "Aidat",
    fatura: "Fatura"
  };

  const MEAL_TYPES = {
    breakfast: { label: "Kahvaltı", color: "#C06B26" },
    lunch: { label: "Öğle Yemeği", color: "#0E6359" },
    dinner: { label: "Akşam Yemeği", color: "#285A8C" },
    snack: { label: "Ara Öğün", color: "#8F6426" }
  };

  const PRIORITY_LABELS = {
    low: { label: "Düşük", badge: "badge-info" },
    medium: { label: "Orta", badge: "badge-warning" },
    high: { label: "Yüksek", badge: "badge-danger" }
  };

  const TASK_STATUS_LABELS = {
    pending: { label: "Bekleyen", badge: "badge-warning" },
    in_progress: { label: "Devam Eden", badge: "badge-info" },
    done: { label: "Tamamlanan", badge: "badge-success" }
  };

  const SOCIAL_CATEGORIES = {
    aile: "Aile",
    arkadas: "Arkadaş",
    etkinlik: "Etkinlik",
    ozel_gun: "Özel Gün"
  };

  const DOMAIN_LABELS = {
    genel: "Genel",
    saglik: "Sağlık",
    beslenme: "Beslenme",
    finans: "Finans",
    yuruyus: "Yürüyüş",
    egitim: "Eğitim",
    gelisim: "Kişisel Gelişim",
    sosyal: "Sosyal Yaşam",
    kariyer: "İş ve Kariyer"
  };

  const SAMPLE_MENUS = [
    { breakfast: "Yulaf, muz, ceviz ve haşlanmış yumurta", lunch: "Mercimek çorbası ve ızgara tavuk salata", dinner: "Zeytinyağlı taze fasulye ve yoğurt", snack: "Elma ve 10 adet çiğ badem" },
    { breakfast: "Tam buğday tost, beyaz peynir, domates", lunch: "Bulgur pilavı, nohut yemeği ve cacık", dinner: "Fırında somon ve buharda brokoli", snack: "Kefir ve kuru kayısı" },
    { breakfast: "Menemen, zeytin ve tam tahıllı ekmek", lunch: "Sebze çorbası ve ton balıklı salata", dinner: "Izgara köfte, köz biber ve ayran", snack: "Yaban mersini ve yoğurt" },
    { breakfast: "Lor peyniri, avokado ve yumurta", lunch: "Kıymalı ıspanak yemeği ve yoğurt", dinner: "Fırın sebze ve ızgara hindi göğsü", snack: "Armut ve ceviz" },
    { breakfast: "Peynirli omlet, yeşillik ve ceviz", lunch: "Zeytinyağlı enginar ve tam buğday makarna", dinner: "Tavuk sote ve mevsim salata", snack: "Sade Türk kahvesi ve 2 kare bitter çikolata" },
    { breakfast: "Chia pudingi, çilek ve badem sütü", lunch: "Kuru fasulye, esmer pirinç ve turşu", dinner: "Izgara levrek ve roka salatası", snack: "Muz ve fıstık ezmesi" },
    { breakfast: "Serpme hafif kahvaltı, haşlanmış yumurta", lunch: "Ezogelin çorbası ve zeytinyağlı kabak", dinner: "Fırında tavuk baget ve tatlı patates", snack: "Portakal ve fındık" }
  ];

  // ---------------- Yardımcı Tarih Fonksiyonları ----------------
  function pad(n) { return String(n).padStart(2, "0"); }

  function uid(prefix = "vx") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function toISO(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function todayISO() { return toISO(new Date()); }

  function addDays(iso, days) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d + days);
    return toISO(dt);
  }

  function diffDays(targetISO, fromISO = todayISO()) {
    const [y1, m1, d1] = targetISO.split("-").map(Number);
    const [y2, m2, d2] = fromISO.split("-").map(Number);
    const t1 = new Date(y1, m1 - 1, d1).getTime();
    const t2 = new Date(y2, m2 - 1, d2).getTime();
    return Math.round((t1 - t2) / 86400000);
  }

  function currentMonthKey() {
    const n = new Date();
    return `${n.getFullYear()}-${pad(n.getMonth() + 1)}`;
  }

  function shiftMonth(monthKey, delta) {
    const [y, m] = monthKey.split("-").map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`;
  }

  function formatMonthTR(monthKey, short = false) {
    const [y, m] = monthKey.split("-").map(Number);
    return short ? `${MONTH_SHORT[m - 1]} ${String(y).slice(2)}` : `${MONTH_NAMES[m - 1]} ${y}`;
  }

  function formatDateTR(iso, includeDay = false) {
    if (!iso) return "—";
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3) return iso;
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const base = `${parts[2]} ${MONTH_NAMES[parts[1] - 1]} ${parts[0]}`;
    return includeDay ? `${base}, ${DAY_NAMES[dt.getDay()]}` : base;
  }

  function formatShortDateTR(iso) {
    if (!iso) return "—";
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3) return iso;
    return `${parts[2]} ${MONTH_SHORT[parts[1] - 1]}`;
  }

  function getLastNDates(n, endISO = todayISO()) {
    const arr = [];
    for (let i = n - 1; i >= 0; i--) {
      arr.push(addDays(endISO, -i));
    }
    return arr;
  }

  function getDayShortLabel(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return DAY_SHORT[new Date(y, m - 1, d).getDay()];
  }

  function formatMoney(amount, currencyCode = null, privacy = null) {
    const state = getState();
    const masked = privacy !== null ? privacy : state.profile.privacy;
    if (masked) return "••••••";
    const code = currencyCode || state.profile.currency || "TRY";
    const info = CURRENCIES[code] || CURRENCIES.TRY;
    const num = Number(amount) || 0;
    const formatted = Math.abs(num).toLocaleString("tr-TR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    return `${num < 0 ? "-" : ""}${formatted} ${info.symbol}`;
  }

  function formatCompactMoney(amount, currencyCode = null) {
    const code = currencyCode || getState().profile.currency || "TRY";
    const sym = (CURRENCIES[code] || CURRENCIES.TRY).symbol;
    const v = Number(amount) || 0;
    if (Math.abs(v) >= 1000000) return `${(v / 1000000).toFixed(1)}M ${sym}`;
    if (Math.abs(v) >= 1000) return `${Math.round(v / 1000)}B ${sym}`;
    return `${Math.round(v)} ${sym}`;
  }

  function getCategoryInfo(type, catId) {
    const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return list.find((c) => c.id === catId) || { id: catId, name: "Diğer", color: "#6A7A73" };
  }

  // ---------------- Boş & Örnek Veri Üreticileri ----------------
  function buildEmptyData() {
    return {
      meta: {
        version: APP_VERSION,
        isDemo: false,
        demoBannerDismissed: true,
        lastBackupAt: null,
        updatedAt: new Date().toISOString()
      },
      profile: {
        name: "Kullanıcı",
        currency: "TRY",
        theme: "light",
        privacy: false,
        browserNotifications: false,
        age: "",
        heightCm: ""
      },
      goals: {
        waterMl: 2500,
        sleepHours: 7.5,
        exerciseMin: 40,
        caloriesKcal: 2100,
        steps: 8000,
        monthlyBudget: 35000
      },
      health: {
        vitals: [],
        water: {},
        waterLogs: [],
        medications: [],
        medLogs: {},
        appointments: []
      },
      nutrition: {
        meals: [],
        monthlyMenu: {}
      },
      finance: {
        transactions: [],
        categoryBudgets: {},
        paymentPlans: []
      },
      tasks: [],
      walking: [],
      education: [],
      growth: {
        habits: [],
        books: [],
        journals: []
      },
      social: [],
      career: {
        projects: [],
        logs: []
      },
      notifications: {
        readIds: []
      }
    };
  }

  function generateMonthlyMenuMap(monthKey) {
    const [y, m] = monthKey.split("-").map(Number);
    const days = new Date(y, m, 0).getDate();
    const map = {};
    for (let day = 1; day <= days; day++) {
      const iso = `${y}-${pad(m)}-${pad(day)}`;
      map[iso] = { ...SAMPLE_MENUS[(day - 1) % SAMPLE_MENUS.length] };
    }
    return map;
  }

  function buildDemoData() {
    const today = todayISO();
    const curMonth = currentMonthKey();
    const menuMap = generateMonthlyMenuMap(curMonth);

    const vitals = [
      { id: uid("vt"), date: addDays(today, -12), time: "08:15", weightKg: 76.4, systolic: 124, diastolic: 80, pulse: 72, spo2: 98, sleepHours: 7.0, exerciseMin: 30, note: "Sabah aç karnına" },
      { id: uid("vt"), date: addDays(today, -9), time: "08:20", weightKg: 76.1, systolic: 122, diastolic: 79, pulse: 70, spo2: 98, sleepHours: 7.2, exerciseMin: 35, note: "" },
      { id: uid("vt"), date: addDays(today, -6), time: "08:10", weightKg: 75.8, systolic: 120, diastolic: 78, pulse: 68, spo2: 99, sleepHours: 7.6, exerciseMin: 45, note: "İyi dinlenmiş" },
      { id: uid("vt"), date: addDays(today, -4), time: "08:30", weightKg: 75.6, systolic: 119, diastolic: 77, pulse: 69, spo2: 98, sleepHours: 6.9, exerciseMin: 40, note: "" },
      { id: uid("vt"), date: addDays(today, -2), time: "08:05", weightKg: 75.3, systolic: 118, diastolic: 76, pulse: 67, spo2: 99, sleepHours: 7.8, exerciseMin: 50, note: "Akşam yürüyüşü sonrası" },
      { id: uid("vt"), date: today, time: "08:15", weightKg: 75.1, systolic: 118, diastolic: 76, pulse: 66, spo2: 99, sleepHours: 7.5, exerciseMin: 45, note: "Güne zinde başlandı" }
    ];

    const water = {};
    water[addDays(today, -6)] = 2100;
    water[addDays(today, -5)] = 2400;
    water[addDays(today, -4)] = 1950;
    water[addDays(today, -3)] = 2600;
    water[addDays(today, -2)] = 2500;
    water[addDays(today, -1)] = 2250;
    water[today] = 1750;

    const med1 = uid("md");
    const med2 = uid("md");
    const medications = [
      { id: med1, name: "D3 Vitamini", dose: "1000 IU", frequency: "Günde 1 kez", times: ["09:00"], active: true, note: "Kahvaltı sonrası" },
      { id: med2, name: "Omega-3", dose: "1000 mg", frequency: "Günde 1 kez", times: ["20:30"], active: true, note: "Akşam yemeği ile" }
    ];
    const medLogs = {};
    medLogs[today] = { [med1]: true };
    medLogs[addDays(today, -1)] = { [med1]: true, [med2]: true };

    const transactions = [];
    // Son 6 aylık gerçekçi gelir/gider verisi
    const histSpecs = [
      { delta: -5, salary: 52000, extra: 4500, kira: 16500, market: 7200, fatura: 2400, kredi: 6800, kart: 4100, diger: 3600 },
      { delta: -4, salary: 52000, extra: 6000, kira: 16500, market: 7800, fatura: 2600, kredi: 6800, kart: 5200, diger: 4000 },
      { delta: -3, salary: 54000, extra: 3000, kira: 16500, market: 7500, fatura: 2800, kredi: 6800, kart: 4600, diger: 3200 },
      { delta: -2, salary: 54000, extra: 8500, kira: 16500, market: 8100, fatura: 2950, kredi: 6800, kart: 5800, diger: 4100 },
      { delta: -1, salary: 56000, extra: 5000, kira: 16500, market: 8400, fatura: 3300, kredi: 6800, kart: 4900, diger: 3700 },
      { delta: 0,  salary: 58000, extra: 7500, kira: 16500, market: 6200, fatura: 2900, kredi: 6800, kart: 3400, diger: 2850 }
    ];
    histSpecs.forEach((h) => {
      const mk = shiftMonth(curMonth, h.delta);
      const d = (day) => `${mk}-${pad(day)}`;
      transactions.push(
        { id: uid("tx"), type: "income", category: "maas", amount: h.salary, date: d(1), title: "Aylık Maaş", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "income", category: "ek_gelir", amount: h.extra, date: d(12), title: "Proje / Ek Gelir", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "expense", category: "kira", amount: h.kira, date: d(2), title: "Ev Kirası", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "expense", category: "market", amount: h.market, date: d(6), title: "Aylık Market Alışverişi", account: "Kredi Kartı", note: "" },
        { id: uid("tx"), type: "expense", category: "fatura", amount: h.fatura, date: d(10), title: "Elektrik / Su / İnternet", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "expense", category: "kredi", amount: h.kredi, date: d(15), title: "İhtiyaç Kredisi Taksiti", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "expense", category: "kredi_karti", amount: h.kart, date: d(18), title: "Kredi Kartı Ödemesi", account: "Banka Hesabı", note: "" },
        { id: uid("tx"), type: "expense", category: "yeme_icme", amount: Math.round(h.diger * 0.55), date: d(19), title: "Dışarıda Yeme-İçme", account: "Kredi Kartı", note: "" },
        { id: uid("tx"), type: "expense", category: "ulasim", amount: Math.round(h.diger * 0.45), date: d(21), title: "Yakıt & Ulaşım", account: "Kredi Kartı", note: "" }
      );
    });

    const paymentPlans = [
      { id: uid("pp"), title: "Ev Kirası", planType: "kira", amount: 16500, dueDate: addDays(today, 6), totalInstallments: 0, paidInstallments: 0, paidThisMonth: true, lastPaidMonth: curMonth, account: "Ziraat Bankası", recurring: true, note: "Her ayın 2'si" },
      { id: uid("pp"), title: "Apartman Aidatı", planType: "aidat", amount: 1450, dueDate: addDays(today, 3), totalInstallments: 0, paidInstallments: 0, paidThisMonth: false, lastPaidMonth: "", account: "Banka Hesabı", recurring: true, note: "Isınma dahil" },
      { id: uid("pp"), title: "İhtiyaç Kredisi", planType: "kredi", amount: 6800, dueDate: addDays(today, 5), totalInstallments: 12, paidInstallments: 7, paidThisMonth: false, lastPaidMonth: "", account: "İş Bankası", recurring: true, note: "5 taksit kaldı" },
      { id: uid("pp"), title: "Kredi Kartı Ekstresi", planType: "kredi_karti", amount: 8420, dueDate: addDays(today, -1), totalInstallments: 0, paidInstallments: 0, paidThisMonth: false, lastPaidMonth: "", account: "Garanti Bonus", recurring: true, note: "Son ödeme yaklaştı" },
      { id: uid("pp"), title: "KMH Faiz / Düzenli Kapatma", planType: "kmh", amount: 2500, dueDate: addDays(today, 10), totalInstallments: 0, paidInstallments: 0, paidThisMonth: false, lastPaidMonth: "", account: "Ek Hesap", recurring: true, note: "Limit kullanım takibi" },
      { id: uid("pp"), title: "Doğalgaz & İnternet Faturası", planType: "fatura", amount: 1890, dueDate: addDays(today, 2), totalInstallments: 0, paidInstallments: 0, paidThisMonth: false, lastPaidMonth: "", account: "Otomatik Talimat", recurring: true, note: "Aylık faturalar" }
    ];

    const meals = [
      { id: uid("ml"), date: today, mealType: "breakfast", name: "Yulaf ezmesi, muz, ceviz ve haşlanmış yumurta", calories: 440, portion: "1 kase + 2 yumurta", note: "" },
      { id: uid("ml"), date: today, mealType: "lunch", name: "Mercimek çorbası ve ızgara tavuk salata", calories: 580, portion: "1 porsiyon", note: "" },
      { id: uid("ml"), date: today, mealType: "snack", name: "Yeşil elma ve çiğ badem", calories: 190, portion: "1 orta boy + 10 adet", note: "" },
      { id: uid("ml"), date: addDays(today, -1), mealType: "breakfast", name: "Tam buğday tost ve peynir", calories: 410, portion: "1 adet", note: "" },
      { id: uid("ml"), date: addDays(today, -1), mealType: "lunch", name: "Bulgur pilavı, nohut ve cacık", calories: 640, portion: "1 porsiyon", note: "" },
      { id: uid("ml"), date: addDays(today, -1), mealType: "dinner", name: "Fırında somon ve sebze", calories: 560, portion: "1 porsiyon", note: "" }
    ];

    const walking = [
      { id: uid("wk"), date: addDays(today, -6), steps: 6420, distanceKm: 4.8, durationMin: 52, calories: 255, route: "Mahalle parkı", note: "" },
      { id: uid("wk"), date: addDays(today, -5), steps: 8340, distanceKm: 6.3, durationMin: 68, calories: 330, route: "Sahil yolu", note: "Tempolu" },
      { id: uid("wk"), date: addDays(today, -4), steps: 5180, distanceKm: 3.9, durationMin: 41, calories: 205, route: "Günlük rota", note: "" },
      { id: uid("wk"), date: addDays(today, -3), steps: 9650, distanceKm: 7.4, durationMin: 76, calories: 390, route: "Koru parkuru", note: "" },
      { id: uid("wk"), date: addDays(today, -2), steps: 8120, distanceKm: 6.1, durationMin: 63, calories: 320, route: "Sahil yürüyüşü", note: "" },
      { id: uid("wk"), date: addDays(today, -1), steps: 7450, distanceKm: 5.6, durationMin: 58, calories: 295, route: "Akşam turu", note: "" },
      { id: uid("wk"), date: today, steps: 6150, distanceKm: 4.6, durationMin: 49, calories: 245, route: "Sabah yürüyüşü", note: "Hedefe 1.850 adım kaldı" }
    ];

    const tasks = [
      { id: uid("tk"), title: "Apartman aidat ödemesini kontrol et", desc: "Yönetici hesabına EFT yap", date: today, time: "14:00", priority: "high", status: "pending", domain: "finans", completedAt: null },
      { id: uid("tk"), title: "Akşam 30 dakika yürüyüşe çık", desc: "8.000 adım hedefini tamamla", date: today, time: "19:00", priority: "medium", status: "pending", domain: "yuruyus", completedAt: null },
      { id: uid("tk"), title: "VİTANEX aylık bütçe hedeflerini güncelle", desc: "Market ve fatura limitlerini gözden geçir", date: today, time: "16:30", priority: "medium", status: "in_progress", domain: "finans", completedAt: null },
      { id: uid("tk"), title: "İngilizce kelime tekrarı (25 dk)", desc: "Günlük okuma modülü", date: today, time: "21:00", priority: "low", status: "pending", domain: "egitim", completedAt: null },
      { id: uid("tk"), title: "Sabah tansiyon & kilo ölçümü", desc: "Sağlık modülüne işlendi", date: today, time: "08:15", priority: "high", status: "done", domain: "saglik", completedAt: today },
      { id: uid("tk"), title: "Haftalık market listesi hazırla", desc: "Menü planına göre alışveriş", date: addDays(today, -1), time: "18:00", priority: "low", status: "done", domain: "beslenme", completedAt: addDays(today, -1) }
    ];

    const habits = [
      { id: uid("hb"), name: "2.5 L su iç", targetNote: "Günlük", checks: { [addDays(today, -5)]: true, [addDays(today, -4)]: true, [addDays(today, -3)]: true, [addDays(today, -2)]: true, [addDays(today, -1)]: true } },
      { id: uid("hb"), name: "20 sayfa kitap oku", targetNote: "Uyumadan önce", checks: { [addDays(today, -6)]: true, [addDays(today, -4)]: true, [addDays(today, -3)]: true, [addDays(today, -1)]: true, [today]: true } },
      { id: uid("hb"), name: "Şekersiz çay / kahve", targetNote: "Gün boyu", checks: { [addDays(today, -6)]: true, [addDays(today, -5)]: true, [addDays(today, -3)]: true, [addDays(today, -2)]: true, [addDays(today, -1)]: true, [today]: true } },
      { id: uid("hb"), name: "10 dk esneme & nefes", targetNote: "Sabah", checks: { [addDays(today, -5)]: true, [addDays(today, -2)]: true, [today]: true } }
    ];

    return {
      meta: {
        version: APP_VERSION,
        isDemo: true,
        demoBannerDismissed: false,
        lastBackupAt: null,
        updatedAt: new Date().toISOString()
      },
      profile: {
        name: "Sabahattin",
        currency: "TRY",
        theme: "light",
        privacy: false,
        browserNotifications: false,
        age: "38",
        heightCm: "178"
      },
      goals: {
        waterMl: 2500,
        sleepHours: 7.5,
        exerciseMin: 40,
        caloriesKcal: 2100,
        steps: 8000,
        monthlyBudget: 42000
      },
      health: {
        vitals,
        water,
        waterLogs: [
          { id: uid("wl"), date: today, time: "08:30", amountMl: 500 },
          { id: uid("wl"), date: today, time: "11:00", amountMl: 500 },
          { id: uid("wl"), date: today, time: "13:30", amountMl: 500 },
          { id: uid("wl"), date: today, time: "16:00", amountMl: 250 }
        ],
        medications,
        medLogs,
        appointments: [
          { id: uid("ap"), doctor: "Uzm. Dr. Deniz Aydın", specialty: "Dahiliye", hospital: "Devlet Hastanesi", date: addDays(today, 4), time: "10:30", status: "planned", note: "6 aylık rutin kan tahlili" },
          { id: uid("ap"), doctor: "Dt. Kerem Yalçın", specialty: "Diş Hekimliği", hospital: "Ağız ve Diş Sağlığı Merkezi", date: addDays(today, 14), time: "15:00", status: "planned", note: "Yıllık kontrol" }
        ]
      },
      nutrition: {
        meals,
        monthlyMenu: menuMap
      },
      finance: {
        transactions,
        categoryBudgets: {
          kira: 17000,
          market: 9500,
          fatura: 4000,
          yeme_icme: 3500,
          ulasim: 3000,
          kredi_karti: 8500
        },
        paymentPlans
      },
      tasks,
      walking,
      education: [
        { id: uid("ed"), title: "İleri Seviye İngilizce (B2)", type: "course", status: "active", targetHours: 60, completedHours: 34, deadline: addDays(today, 45), note: "Haftada 4 gün pratik" },
        { id: uid("ed"), title: "Kişisel Finans ve Yatırım Temelleri", type: "course", status: "active", targetHours: 24, completedHours: 18, deadline: addDays(today, 20), note: "Bütçe ve portföy yönetimi" },
        { id: uid("ed"), title: "HTML5 & PWA Modern Geliştirme", type: "skill", status: "completed", targetHours: 30, completedHours: 30, deadline: addDays(today, -5), note: "Tamamlandı" }
      ],
      growth: {
        habits,
        books: [
          { id: uid("bk"), title: "Atomik Alışkanlıklar", author: "James Clear", totalPages: 352, currentPage: 214, status: "reading" },
          { id: uid("bk"), title: "İnsanın Anlam Arayışı", author: "Viktor E. Frankl", totalPages: 168, currentPage: 168, status: "done" },
          { id: uid("bk"), title: "Derin Çalışma", author: "Cal Newport", totalPages: 280, currentPage: 0, status: "planned" }
        ],
        journals: [
          { id: uid("jr"), date: today, mood: "İyi", note: "Sabah yürüyüşü ve su takibi enerjimi yüksek tuttu. Akşam planına sadık kalacağım." },
          { id: uid("jr"), date: addDays(today, -1), mood: "Dengeli", note: "İş toplantıları yoğundu ama kitap okuma zincirini kırmadım." }
        ]
      },
      social: [
        { id: uid("sc"), title: "Aile Akşam Yemeği", person: "Aile", category: "aile", date: addDays(today, 2), time: "19:30", location: "Ev", note: "Hep birlikte yemek" },
        { id: uid("sc"), title: "Murat'ın Doğum Günü", person: "Murat K.", category: "ozel_gun", date: addDays(today, 5), time: "20:00", location: "Kadıköy", note: "Küçük hediye al" },
        { id: uid("sc"), title: "Hafta Sonu Kahve Buluşması", person: "Eski iş arkadaşları", category: "arkadas", date: addDays(today, 8), time: "11:00", location: "Moda Sahil", note: "" }
      ],
      career: {
        projects: [
          { id: uid("pr"), title: "TROÇKİ VİTANEX v1.7 Yayın Planı", status: "active", progress: 82, priority: "high", deadline: addDays(today, 7), note: "PWA ve raporlama modülleri" },
          { id: uid("pr"), title: "2027 Yıllık Kariyer & Yetkinlik Planı", status: "active", progress: 45, priority: "medium", deadline: addDays(today, 30), note: "Hedefler netleştirilecek" },
          { id: uid("pr"), title: "Portföy ve Proje Arşivi Düzenleme", status: "done", progress: 100, priority: "low", deadline: addDays(today, -3), note: "GitHub Pages üzerinde yayında" }
        ],
        logs: [
          { id: uid("cl"), date: today, title: "Derin odak çalışma bloğu", minutes: 120, kind: "calisma", note: "Modül mimarisi tamamlandı" },
          { id: uid("cl"), date: addDays(today, -1), title: "Haftalık planlama toplantısı", minutes: 45, kind: "toplanti", note: "Öncelikler sıralandı" },
          { id: uid("cl"), date: addDays(today, -2), title: "Yeni sürüm arayüz tasarımı onaylandı", minutes: 60, kind: "basari", note: "Büyük kilometre taşı" }
        ]
      },
      notifications: {
        readIds: []
      }
    };
  }

  // ---------------- Yükleme / Kaydetme / Birleştirme ----------------
  let state = null;
  const listeners = new Set();
  const localChangeListeners = new Set();

  function deepMerge(target, source) {
    if (!source || typeof source !== "object") return target;
    const out = Array.isArray(target) ? [...target] : { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === "object" &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === "object" &&
        !Array.isArray(target[key])
      ) {
        out[key] = deepMerge(target[key], source[key]);
      } else {
        out[key] = source[key];
      }
    }
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = deepMerge(buildEmptyData(), parsed);
        state.meta.version = APP_VERSION;
        return state;
      }
    } catch (e) {
      console.warn("Veri okunamadı, örnek veriyle başlatılıyor:", e);
    }
    state = buildDemoData();
    save(false);
    return state;
  }

  function save(notify = true, { fromRemote = false } = {}) {
    if (!state) return;
    if (!fromRemote) {
      state.meta.updatedAt = new Date().toISOString();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("LocalStorage kaydetme hatası:", e);
    }
    if (notify) emit();
    if (!fromRemote) emitLocalChange();
  }

  function applyRemoteState(incoming) {
    if (!incoming || typeof incoming !== "object") {
      throw new Error("Geçersiz bulut verisi.");
    }
    state = deepMerge(buildEmptyData(), incoming);
    state.meta.version = APP_VERSION;
    if (!state.meta.updatedAt) {
      state.meta.updatedAt = new Date().toISOString();
    }
    save(true, { fromRemote: true });
    return state;
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function subscribeLocalChange(fn) {
    localChangeListeners.add(fn);
    return () => localChangeListeners.delete(fn);
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function emitLocalChange() {
    localChangeListeners.forEach((fn) => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function touchUserChange() {
    // Kullanıcı değişiklik yaptığında veri saklanır
    save(true);
  }

  function clearToEmpty() {
    const keepTheme = state?.profile?.theme || "light";
    const keepName = state?.profile?.name || "Kullanıcı";
    state = buildEmptyData();
    state.profile.theme = keepTheme;
    state.profile.name = keepName;
    save(true);
  }

  function loadDemo() {
    const keepTheme = state?.profile?.theme || "light";
    state = buildDemoData();
    state.profile.theme = keepTheme;
    save(true);
  }

  function exportBackupJSON() {
    const payload = {
      app: "TROÇKİ VİTANEX",
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: getState()
    };
    state.meta.lastBackupAt = payload.exportedAt;
    save(true);
    return JSON.stringify(payload, null, 2);
  }

  function importBackupJSON(jsonString) {
    const parsed = JSON.parse(jsonString);
    const incoming = parsed && parsed.data ? parsed.data : parsed;
    if (!incoming || typeof incoming !== "object" || (!incoming.health && !incoming.finance && !incoming.tasks)) {
      throw new Error("Geçersiz TROÇKİ VİTANEX yedek dosyası.");
    }
    state = deepMerge(buildEmptyData(), incoming);
    state.meta.version = APP_VERSION;
    state.meta.isDemo = false;
    save(true);
    return state;
  }

  // ---------------- Hesaplamalar & Skorlar ----------------
  function getLatestVital() {
    const list = [...getState().health.vitals].sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
    return list[0] || null;
  }

  function getWaterMl(dateISO = todayISO()) {
    return Number(getState().health.water[dateISO]) || 0;
  }

  function addWater(amountMl, dateISO = todayISO()) {
    const s = getState();
    const next = Math.max(0, (Number(s.health.water[dateISO]) || 0) + Number(amountMl));
    s.health.water[dateISO] = next;
    if (amountMl > 0) {
      const now = new Date();
      s.health.waterLogs.unshift({
        id: uid("wl"),
        date: dateISO,
        time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
        amountMl: Number(amountMl)
      });
    }
    save(true);
    return next;
  }

  function getMedAdherenceToday(dateISO = todayISO()) {
    const active = getState().health.medications.filter((m) => m.active !== false);
    if (active.length === 0) return { total: 0, taken: 0, pct: 100 };
    const log = getState().health.medLogs[dateISO] || {};
    const taken = active.filter((m) => Boolean(log[m.id])).length;
    return { total: active.length, taken, pct: Math.round((taken / active.length) * 100) };
  }

  function calculateHealthScore() {
    const s = getState();
    const g = s.goals;
    const latest = getLatestVital();
    const waterPct = Math.min(1, getWaterMl(todayISO()) / Math.max(1, g.waterMl || 2500));
    const med = getMedAdherenceToday(todayISO());

    let points = 0;
    let maxPoints = 0;

    // Su (%25)
    maxPoints += 25;
    points += Math.round(waterPct * 25);

    // Uyku (%20)
    maxPoints += 20;
    if (latest && latest.sleepHours) {
      const sleepRatio = Math.min(1, latest.sleepHours / Math.max(1, g.sleepHours || 7.5));
      points += Math.round(sleepRatio * 20);
    }

    // Egzersiz (%20)
    maxPoints += 20;
    if (latest && latest.exerciseMin !== undefined && latest.exerciseMin !== "") {
      const exRatio = Math.min(1, Number(latest.exerciseMin) / Math.max(1, g.exerciseMin || 30));
      points += Math.round(exRatio * 20);
    }

    // İlaç uyumu (%15)
    maxPoints += 15;
    if (med.total > 0) {
      points += Math.round((med.taken / med.total) * 15);
    } else {
      points += 12; // İlaç yoksa nötr olumlu taban
    }

    // Güncel ölçüm kaydı & normal vital göstergesi (%20)
    maxPoints += 20;
    if (latest) {
      let vPts = 8;
      const daysOld = Math.abs(diffDays(latest.date));
      if (daysOld <= 3) vPts += 4;
      if (latest.spo2 && Number(latest.spo2) >= 95) vPts += 4;
      if (latest.systolic && Number(latest.systolic) >= 90 && Number(latest.systolic) <= 135) vPts += 4;
      points += vPts;
    }

    const score = maxPoints > 0 ? Math.min(100, Math.round((points / maxPoints) * 100)) : 0;
    let label = "Geliştirilebilir";
    let tone = "warning";
    if (score >= 82) { label = "Çok İyi"; tone = "success"; }
    else if (score >= 65) { label = "Dengeli"; tone = "accent"; }
    else if (score < 40) { label = "İlgi Gerekli"; tone = "danger"; }
    return { score, label, tone, hasData: Boolean(latest || getWaterMl() > 0 || med.total > 0) };
  }

  function getMonthlyFinanceSummary(monthKey = currentMonthKey()) {
    const txs = getState().finance.transactions.filter((t) => t.date && t.date.startsWith(monthKey));
    let income = 0;
    let expense = 0;
    const byCategory = {};
    txs.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (t.type === "income") {
        income += amt;
      } else {
        expense += amt;
        byCategory[t.category] = (byCategory[t.category] || 0) + amt;
      }
    });
    const net = income - expense;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    const breakdown = Object.entries(byCategory)
      .map(([catId, value]) => {
        const info = getCategoryInfo("expense", catId);
        return { id: catId, label: info.name, color: info.color, value, pct: expense > 0 ? Math.round((value / expense) * 100) : 0 };
      })
      .sort((a, b) => b.value - a.value);
    return { monthKey, income, expense, net, savingsRate, breakdown, count: txs.length, transactions: txs };
  }

  function getSixMonthFinanceSeries(endMonth = currentMonthKey()) {
    const list = [];
    for (let i = 5; i >= 0; i--) {
      const mk = shiftMonth(endMonth, -i);
      const sum = getMonthlyFinanceSummary(mk);
      list.push({
        monthKey: mk,
        label: formatMonthTR(mk, true),
        income: sum.income,
        expense: sum.expense,
        net: sum.net
      });
    }
    return list;
  }

  function getNutritionSummary(dateISO = todayISO()) {
    const meals = getState().nutrition.meals.filter((m) => m.date === dateISO);
    const totalCalories = meals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
    const target = Number(getState().goals.caloriesKcal) || 2100;
    const byType = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    meals.forEach((m) => {
      if (byType[m.mealType] !== undefined) byType[m.mealType] += Number(m.calories) || 0;
    });
    return { dateISO, meals, totalCalories, target, remaining: target - totalCalories, pct: Math.round((totalCalories / Math.max(1, target)) * 100), byType };
  }

  function getNutritionSuggestions(dateISO = todayISO()) {
    const sum = getNutritionSummary(dateISO);
    const waterMl = getWaterMl(dateISO);
    const waterTarget = Number(getState().goals.waterMl) || 2500;
    const tips = [];

    if (sum.meals.length === 0) {
      tips.push({ tone: "accent", title: "Öğün kaydına başlayın", text: "Bugün henüz öğün eklemediniz. Kahvaltı ve su kaydı ile gününüzü takip etmeye başlayabilirsiniz." });
    } else {
      if (sum.byType.breakfast === 0) tips.push({ tone: "warning", title: "Kahvaltı eksik görünüyor", text: "Protein ve lif içeren dengeli bir kahvaltı gün boyu enerji dengesine yardımcı olur." });
      if (sum.byType.dinner === 0 && new Date().getHours() >= 17) tips.push({ tone: "info", title: "Akşam öğünü planlayın", text: "Aylık menü sekmesinden bugünün hafif akşam yemeği önerisine göz atabilirsiniz." });
      if (sum.totalCalories > sum.target * 1.1) tips.push({ tone: "warning", title: "Kalori hedefi aşıldı", text: `Günlük hedefin ${sum.totalCalories - sum.target} kcal üzerindesiniz. Akşam hafif sebze ağırlıklı tercih ve yürüyüş dengeleyebilir.` });
      else if (sum.totalCalories > 0 && sum.totalCalories < sum.target * 0.65) tips.push({ tone: "info", title: "Kalori alımı düşük", text: `Hedefinize ulaşmak için yaklaşık ${sum.remaining} kcal daha dengeli protein/karbonhidrat alımı planlayabilirsiniz.` });
      else tips.push({ tone: "success", title: "Dengeli ilerliyorsunuz", text: "Bugünkü kalori alımınız hedefinize uyumlu bir aralıkta seyrediyor." });
    }

    if (waterMl < waterTarget * 0.6) {
      tips.push({ tone: "warning", title: "Su tüketimini artırın", text: `Hedefe ulaşmak için ${waterTarget - waterMl} ml su daha içmeniz önerilir.` });
    }
    return tips;
  }

  function getTaskStats() {
    const tasks = getState().tasks;
    const pending = tasks.filter((t) => t.status === "pending").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const done = tasks.filter((t) => t.status === "done").length;
    const total = tasks.length;
    const rate = total > 0 ? Math.round((done / total) * 100) : 0;
    const todayTasks = tasks.filter((t) => t.date === todayISO() && t.status !== "done");
    return { total, pending, inProgress, done, rate, todayOpen: todayTasks.length };
  }

  function getWalkingStats(dateISO = todayISO()) {
    const list = getState().walking;
    const todayEntry = list.filter((w) => w.date === dateISO);
    const todaySteps = todayEntry.reduce((s, w) => s + (Number(w.steps) || 0), 0);
    const target = Number(getState().goals.steps) || 8000;
    const last7Dates = getLastNDates(7, dateISO);
    const weekly = last7Dates.map((d) => {
      const entries = list.filter((w) => w.date === d);
      return {
        date: d,
        label: getDayShortLabel(d),
        steps: entries.reduce((s, w) => s + (Number(w.steps) || 0), 0),
        km: entries.reduce((s, w) => s + (Number(w.distanceKm) || 0), 0)
      };
    });
    const avgSteps = Math.round(weekly.reduce((s, w) => s + w.steps, 0) / 7);
    const totalKm = list.reduce((s, w) => s + (Number(w.distanceKm) || 0), 0);
    return { todaySteps, target, pct: Math.min(100, Math.round((todaySteps / Math.max(1, target)) * 100)), weekly, avgSteps, totalKm: Number(totalKm.toFixed(1)) };
  }

  function getHabitStreak(habit) {
    let streak = 0;
    let cursor = todayISO();
    if (!habit.checks || !habit.checks[cursor]) {
      cursor = addDays(cursor, -1);
    }
    while (habit.checks && habit.checks[cursor]) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  // ---------------- Bildirim Merkezi Motoru ----------------
  function getNotifications() {
    const s = getState();
    const today = todayISO();
    const readSet = new Set(s.notifications?.readIds || []);
    const items = [];

    // 1. İlaç hatırlatmaları
    const medLog = s.health.medLogs[today] || {};
    s.health.medications.filter((m) => m.active !== false).forEach((m) => {
      if (!medLog[m.id]) {
        const id = `med_${m.id}_${today}`;
        items.push({
          id,
          domain: "health",
          route: "health",
          severity: "warning",
          title: `İlaç hatırlatması: ${m.name}`,
          desc: `${m.dose || ""} · Planlanan saat: ${(m.times || []).join(", ") || "Günlük"}`,
          time: "Bugün",
          read: readSet.has(id)
        });
      }
    });

    // 2. Doktor randevuları (7 gün içinde)
    s.health.appointments.filter((a) => a.status === "planned" && a.date).forEach((a) => {
      const d = diffDays(a.date, today);
      if (d >= 0 && d <= 7) {
        const id = `appt_${a.id}_${a.date}`;
        items.push({
          id,
          domain: "health",
          route: "health",
          severity: d <= 1 ? "danger" : "info",
          title: `Doktor randevusu: ${a.specialty || a.doctor}`,
          desc: `${a.doctor} · ${formatShortDateTR(a.date)} ${a.time || ""}`,
          time: d === 0 ? "Bugün" : d === 1 ? "Yarın" : `${d} gün kaldı`,
          read: readSet.has(id)
        });
      }
    });

    // 3. Ödeme planları (gecikmiş veya 7 gün içinde)
    const curMonth = currentMonthKey();
    s.finance.paymentPlans.forEach((p) => {
      const paid = p.paidThisMonth && p.lastPaidMonth === curMonth;
      if (paid || !p.dueDate) return;
      const d = diffDays(p.dueDate, today);
      if (d <= 7) {
        const id = `pay_${p.id}_${p.dueDate}`;
        items.push({
          id,
          domain: "finance",
          route: "finance",
          severity: d < 0 ? "danger" : d <= 2 ? "warning" : "info",
          title: d < 0 ? `Geciken ödeme: ${p.title}` : `Yaklaşan ödeme: ${p.title}`,
          desc: `${PAYMENT_TYPES[p.planType] || p.planType} · ${formatMoney(p.amount)}`,
          time: d < 0 ? `${Math.abs(d)} gün gecikti` : d === 0 ? "Son gün bugün" : `${d} gün kaldı`,
          read: readSet.has(id)
        });
      }
    });

    // 4. Yüksek öncelikli açık görevler
    s.tasks.filter((t) => t.status !== "done" && (t.date <= today || t.priority === "high")).slice(0, 4).forEach((t) => {
      const id = `task_${t.id}_${t.date}`;
      items.push({
        id,
        domain: "tasks",
        route: "tasks",
        severity: t.priority === "high" ? "warning" : "info",
        title: `Görev: ${t.title}`,
        desc: `${DOMAIN_LABELS[t.domain] || "Genel"} · ${t.time || "Saat belirtilmedi"}`,
        time: t.date < today ? "Gecikmiş" : t.date === today ? "Bugün" : formatShortDateTR(t.date),
        read: readSet.has(id)
      });
    });

    // 5. Yaklaşan sosyal etkinlikler / özel günler (5 gün içinde)
    s.social.filter((ev) => ev.date).forEach((ev) => {
      const d = diffDays(ev.date, today);
      if (d >= 0 && d <= 5) {
        const id = `soc_${ev.id}_${ev.date}`;
        items.push({
          id,
          domain: "social",
          route: "social",
          severity: "info",
          title: `${SOCIAL_CATEGORIES[ev.category] || "Etkinlik"}: ${ev.title}`,
          desc: `${ev.person || ""} ${ev.location ? "· " + ev.location : ""}`.trim(),
          time: d === 0 ? "Bugün" : d === 1 ? "Yarın" : `${d} gün kaldı`,
          read: readSet.has(id)
        });
      }
    });

    // 6. Su tüketim hatırlatması
    const waterMl = getWaterMl(today);
    const waterGoal = Number(s.goals.waterMl) || 2500;
    if (waterMl < waterGoal * 0.75) {
      const id = `water_${today}`;
      items.push({
        id,
        domain: "health",
        route: "health",
        severity: "info",
        title: "Su tüketim hedefi",
        desc: `Bugün ${waterMl} / ${waterGoal} ml içtiniz. Kalan: ${waterGoal - waterMl} ml.`,
        time: "Günlük",
        read: readSet.has(id)
      });
    }

    // 7. Yedekleme hatırlatması
    if (!s.meta.isDemo) {
      const daysSinceBackup = s.meta.lastBackupAt ? Math.abs(diffDays(s.meta.lastBackupAt.slice(0, 10), today)) : 999;
      if (daysSinceBackup >= 14) {
        const id = `backup_${today.slice(0, 7)}`;
        items.push({
          id,
          domain: "settings",
          route: "settings",
          severity: "info",
          title: "JSON yedekleme önerisi",
          desc: "Kişisel verilerinizi güvende tutmak için Ayarlar bölümünden JSON yedeğinizi indirin.",
          time: s.meta.lastBackupAt ? `${daysSinceBackup} gündür yedek yok` : "Henüz yedek alınmadı",
          read: readSet.has(id)
        });
      }
    }

    const order = { danger: 0, warning: 1, info: 2 };
    items.sort((a, b) => (a.read - b.read) || (order[a.severity] - order[b.severity]));
    return items;
  }

  function markNotificationRead(id) {
    const s = getState();
    if (!s.notifications.readIds.includes(id)) {
      s.notifications.readIds.push(id);
      if (s.notifications.readIds.length > 200) {
        s.notifications.readIds = s.notifications.readIds.slice(-150);
      }
      save(true);
    }
  }

  function markAllNotificationsRead() {
    const s = getState();
    const ids = getNotifications().map((n) => n.id);
    s.notifications.readIds = Array.from(new Set([...s.notifications.readIds, ...ids]));
    save(true);
  }

  // ---------------- CSV Dışa Aktarma ----------------
  function toCSV(rows, headers) {
    const esc = (v) => {
      const s = String(v ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const lines = [headers.map((h) => esc(h.label)).join(";")];
    rows.forEach((r) => {
      lines.push(headers.map((h) => esc(r[h.key])).join(";"));
    });
    return "\uFEFF" + lines.join("\r\n");
  }

  load();

  global.VXStore = {
    APP_VERSION,
    STORAGE_KEY,
    CURRENCIES,
    MONTH_NAMES,
    MONTH_SHORT,
    INCOME_CATEGORIES,
    EXPENSE_CATEGORIES,
    PAYMENT_TYPES,
    MEAL_TYPES,
    PRIORITY_LABELS,
    TASK_STATUS_LABELS,
    SOCIAL_CATEGORIES,
    DOMAIN_LABELS,
    SAMPLE_MENUS,
    uid,
    pad,
    todayISO,
    addDays,
    diffDays,
    currentMonthKey,
    shiftMonth,
    formatMonthTR,
    formatDateTR,
    formatShortDateTR,
    getLastNDates,
    getDayShortLabel,
    formatMoney,
    formatCompactMoney,
    getCategoryInfo,
    getState,
    save,
    applyRemoteState,
    subscribe,
    subscribeLocalChange,
    touchUserChange,
    clearToEmpty,
    loadDemo,
    exportBackupJSON,
    importBackupJSON,
    generateMonthlyMenuMap,
    getLatestVital,
    getWaterMl,
    addWater,
    getMedAdherenceToday,
    calculateHealthScore,
    getMonthlyFinanceSummary,
    getSixMonthFinanceSeries,
    getNutritionSummary,
    getNutritionSuggestions,
    getTaskStats,
    getWalkingStats,
    getHabitStreak,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    toCSV
  };
})(window);
