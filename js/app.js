/* ==========================================================================
   TROÇKİ VİTANEX v1.8.1 — Ana Uygulama Orkestratörü & PWA Yöneticisi
   ========================================================================== */

(function (global) {
  "use strict";

  const ROUTES = {
    home:      { title: "Ana Ekran",       subtitle: "Kişisel yaşam özetin ve hatırlatmalar", render: () => VXViewsCore.renderHome },
    health:    { title: "Sağlık",          subtitle: "Ölçümler, su takibi, ilaçlar ve randevular", render: () => VXViewsCore.renderHealth },
    nutrition: { title: "Beslenme",        subtitle: "Öğünler, kalori hedefi ve aylık yemek menüsü", render: () => VXViewsCore.renderNutrition },
    finance:   { title: "Finans",          subtitle: "Gelir, gider, bütçe ve ödeme planları", render: () => VXViewsCore.renderFinance },
    tasks:     { title: "Görevler",        subtitle: "Planlama, önceliklendirme ve tamamlanma takibi", render: () => VXViewsCore.renderTasks },
    walking:   { title: "Yürüyüş",         subtitle: "Günlük adımlar, mesafe ve haftalık grafik", render: () => VXViewsLife.renderWalking },
    education: { title: "Eğitim",          subtitle: "Kurslar, ders çalışma ve öğrenme hedefleri", render: () => VXViewsLife.renderEducation },
    growth:    { title: "Kişisel Gelişim", subtitle: "Alışkanlık zinciri, kitaplar ve günlük", render: () => VXViewsLife.renderGrowth },
    social:    { title: "Sosyal Yaşam",    subtitle: "Etkinlikler, buluşmalar ve özel günler", render: () => VXViewsLife.renderSocial },
    career:    { title: "İş ve Kariyer",   subtitle: "Projeler, hedefler ve çalışma günlüğü", render: () => VXViewsLife.renderCareer },
    reports:   { title: "Raporlar",        subtitle: "PDF raporlama ve yazdırma merkezi", render: () => VXViewsLife.renderReports },
    settings:  { title: "Ayarlar ve Yedek", subtitle: "Tercihler, hedefler ve JSON yedekleme", render: () => VXViewsLife.renderSettings }
  };

  let currentRoute = "home";
  let waitingWorker = null;
  let deferredInstallPrompt = null;
  let installBannerDismissed = false;
  let remoteUpdateInfo = null;
  let lastUpdateCheckAt = null;
  let dismissedUpdateVersion = null;
  let updateCheckInFlight = null;
  let lastAutoCheckMs = 0;
  let refreshing = false;

  const AUTO_UPDATE_INTERVAL_MS = 15 * 60 * 1000;
  const AUTO_UPDATE_DEBOUNCE_MS = 60 * 1000;

  function compareVersions(a, b) {
    const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }

  function formatCheckTime(iso) {
    if (!iso) return "Henüz yapılmadı";
    try {
      return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "—";
    }
  }

  function getUpdateStatus() {
    const remoteVer = remoteUpdateInfo?.version || null;
    const hasUpdate = Boolean(
      waitingWorker || (remoteVer && compareVersions(remoteVer, VXStore.APP_VERSION) > 0)
    );
    return {
      currentVersion: VXStore.APP_VERSION,
      remoteVersion: remoteVer,
      hasUpdate,
      notes: Array.isArray(remoteUpdateInfo?.notes) ? remoteUpdateInfo.notes : [],
      lastCheckedAt: lastUpdateCheckAt,
      lastCheckedLabel: formatCheckTime(lastUpdateCheckAt)
    };
  }

  function syncVersionLabels() {
    const label = `v${VXStore.APP_VERSION}`;
    document.querySelectorAll("[data-app-version]").forEach((el) => {
      el.textContent = label;
    });
    const statusEl = document.getElementById("update-status-text");
    if (statusEl) {
      const st = getUpdateStatus();
      if (st.hasUpdate) {
        const target = st.remoteVersion ? `v${st.remoteVersion}` : "yeni sürüm";
        statusEl.textContent = `Güncelleme hazır (${target}) · Yüklü: v${st.currentVersion}`;
      } else {
        statusEl.textContent = `Yüklü: v${st.currentVersion} · Son kontrol: ${st.lastCheckedLabel}`;
      }
    }
  }

  function showUpdateBanner(info, { force = false } = {}) {
    const banner = document.getElementById("update-banner");
    if (!banner) return;
    const targetVer = info?.version || remoteUpdateInfo?.version || null;
    if (!force && targetVer && dismissedUpdateVersion === targetVer) return;

    const textEl = document.getElementById("update-banner-text");
    const notesEl = document.getElementById("update-banner-notes");
    if (textEl) {
      textEl.textContent = targetVer
        ? `Yeni sürüm hazır: v${targetVer} (yüklü: v${VXStore.APP_VERSION}). Bilgisayar ve telefonunuzu eşitlemek için güncelleyin.`
        : "Yeni sürüm hazır. Güncellemek için yeniden yükleyin.";
    }
    const notes = Array.isArray(info?.notes) ? info.notes : (remoteUpdateInfo?.notes || []);
    if (notesEl) {
      if (notes.length > 0) {
        notesEl.textContent = notes[0];
        notesEl.classList.remove("hidden");
      } else {
        notesEl.textContent = "";
        notesEl.classList.add("hidden");
      }
    }
    banner.classList.remove("hidden");
    syncVersionLabels();
  }

  function waitForInstallingWorker(worker, timeoutMs = 4500) {
    return new Promise((resolve) => {
      if (!worker || worker.state === "installed" || worker.state === "activated" || worker.state === "redundant") {
        resolve(worker?.state || null);
        return;
      }
      const timer = setTimeout(() => {
        worker.removeEventListener("statechange", onChange);
        resolve(worker.state);
      }, timeoutMs);
      function onChange() {
        if (worker.state === "installed" || worker.state === "activated" || worker.state === "redundant") {
          clearTimeout(timer);
          worker.removeEventListener("statechange", onChange);
          resolve(worker.state);
        }
      }
      worker.addEventListener("statechange", onChange);
    });
  }

  function trackRegistration(reg) {
    if (!reg) return;
    if (reg.waiting) {
      waitingWorker = reg.waiting;
      showUpdateBanner(remoteUpdateInfo);
    }
    if (!reg.__vxUpdateBound) {
      reg.__vxUpdateBound = true;
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            waitingWorker = nw;
            showUpdateBanner(remoteUpdateInfo);
          }
        });
      });
    }
  }

  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", mode === "dark" ? "#0E1311" : "#0E6359");
    const slot = document.getElementById("theme-icon-slot");
    if (slot) slot.innerHTML = VXIcons.svg(mode === "dark" ? "sun" : "moon");
  }

  function updateChrome() {
    const st = VXStore.getState();
    applyTheme(st.profile.theme);

    const privSlot = document.getElementById("privacy-icon-slot");
    if (privSlot) privSlot.innerHTML = VXIcons.svg(st.profile.privacy ? "eyeOff" : "eye");

    // Görev rozeti
    const openTasks = VXStore.getTaskStats().pending + VXStore.getTaskStats().inProgress;
    const tb = document.getElementById("nav-tasks-badge");
    if (tb) {
      tb.textContent = String(openTasks);
      tb.classList.toggle("hidden", openTasks === 0);
    }

    // Bildirim rozeti
    const unread = VXStore.getNotifications().filter((n) => !n.read).length;
    const nb = document.getElementById("notif-badge");
    if (nb) {
      nb.textContent = unread > 9 ? "9+" : String(unread);
      nb.classList.toggle("hidden", unread === 0);
    }

    // Demo bilgi şeridi
    const demoBanner = document.getElementById("demo-banner");
    if (demoBanner) {
      demoBanner.classList.toggle("hidden", !(st.meta.isDemo && !st.meta.demoBannerDismissed));
    }

    // Çevrimdışı göstergesi
    const offPill = document.getElementById("offline-indicator");
    if (offPill) offPill.classList.toggle("hidden", navigator.onLine);

    syncVersionLabels();
  }

  function renderCurrentView() {
    const routeDef = ROUTES[currentRoute] || ROUTES.home;
    document.getElementById("page-title").textContent = routeDef.title;
    document.getElementById("page-subtitle").textContent = routeDef.subtitle;
    document.title = `${routeDef.title} — TROÇKİ VİTANEX`;

    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-nav") === currentRoute);
    });
    const moreBtn = document.getElementById("btn-mobile-more");
    if (moreBtn) {
      const mobilePrimary = ["home", "health", "nutrition", "finance"];
      moreBtn.classList.toggle("active", !mobilePrimary.includes(currentRoute));
    }

    const content = document.getElementById("app-content");
    if (content) {
      VXCharts.hideTip();
      routeDef.render()(content);
    }
    updateChrome();
  }

  function navigate(route, updateHash = true) {
    const target = ROUTES[route] ? route : "home";
    currentRoute = target;
    if (updateHash && window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    }
    closeMoreSheet();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ---------------- Bildirim Çekmecesi ----------------
  function renderNotifList() {
    const listEl = document.getElementById("notif-list");
    if (!listEl) return;
    const items = VXStore.getNotifications();
    const unread = items.filter((n) => !n.read).length;
    document.getElementById("notif-drawer-sub").textContent = `${unread} okunmamış · toplam ${items.length} bildirim`;
    if (items.length === 0) {
      listEl.innerHTML = VXUI.emptyState("bell", "Bildirim yok", "Şu anda bekleyen ilaç, ödeme veya randevu hatırlatmanız bulunmuyor.");
      return;
    }
    listEl.innerHTML = items.map((n) => `
      <div class="notif-item ${n.read ? "" : "unread"} severity-${n.severity}" data-notif-id="${n.id}" data-notif-route="${n.route}">
        <span class="list-dot" style="margin-top:6px;background:${n.severity === "danger" ? "var(--danger)" : n.severity === "warning" ? "var(--warning)" : "var(--accent)"}"></span>
        <div class="notif-item-body">
          <div class="notif-item-title">${VXUI.esc(n.title)}</div>
          <div class="notif-item-desc">${VXUI.esc(n.desc)}</div>
          <div class="notif-item-time">${VXUI.esc(n.time)}</div>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll("[data-notif-id]").forEach((el) => {
      el.addEventListener("click", () => {
        VXStore.markNotificationRead(el.getAttribute("data-notif-id"));
        closeNotifDrawer();
        navigate(el.getAttribute("data-notif-route"));
      });
    });
  }

  function openNotifDrawer() {
    renderNotifList();
    document.getElementById("notif-drawer-backdrop")?.classList.remove("hidden");
  }

  function closeNotifDrawer() {
    document.getElementById("notif-drawer-backdrop")?.classList.add("hidden");
  }

  function openMoreSheet() {
    document.getElementById("more-sheet-backdrop")?.classList.remove("hidden");
  }

  function closeMoreSheet() {
    document.getElementById("more-sheet-backdrop")?.classList.add("hidden");
  }

  // ---------------- Hızlı Kayıt Modalı ----------------
  function openQuickAdd() {
    VXUI.openModal({
      title: "Hızlı Kayıt",
      subtitle: "Eklemek istediğiniz kayıt türünü seçin",
      html: `
        <div class="quick-add-grid">
          <button type="button" class="quick-add-tile" data-qa="water">
            <span class="kpi-icon domain-health">${VXIcons.svg("droplet")}</span>
            <div><strong>+250 ml Su</strong><div class="muted" style="font-size:11.5px">Hızlı tüketim ekle</div></div>
          </button>
          <button type="button" class="quick-add-tile" data-qa="vital">
            <span class="kpi-icon domain-health">${VXIcons.svg("activity")}</span>
            <div><strong>Sağlık Ölçümü</strong><div class="muted" style="font-size:11.5px">Kilo, tansiyon, nabız</div></div>
          </button>
          <button type="button" class="quick-add-tile" data-qa="meal">
            <span class="kpi-icon domain-nutrition">${VXIcons.svg("utensils")}</span>
            <div><strong>Öğün Kaydı</strong><div class="muted" style="font-size:11.5px">Beslenme ve kalori</div></div>
          </button>
          <button type="button" class="quick-add-tile" data-qa="tx">
            <span class="kpi-icon domain-finance">${VXIcons.svg("wallet")}</span>
            <div><strong>Gelir / Gider</strong><div class="muted" style="font-size:11.5px">Finans kaydı oluştur</div></div>
          </button>
          <button type="button" class="quick-add-tile" data-qa="task">
            <span class="kpi-icon domain-tasks">${VXIcons.svg("checkSquare")}</span>
            <div><strong>Yeni Görev</strong><div class="muted" style="font-size:11.5px">Öncelikli plan ekle</div></div>
          </button>
          <button type="button" class="quick-add-tile" data-qa="walk">
            <span class="kpi-icon domain-walking">${VXIcons.svg("footprints")}</span>
            <div><strong>Yürüyüş</strong><div class="muted" style="font-size:11.5px">Adım &amp; mesafe</div></div>
          </button>
        </div>
      `,
      onMount: (b) => {
        b.querySelectorAll("[data-qa]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const act = btn.getAttribute("data-qa");
            VXUI.closeModal();
            if (act === "water") { VXStore.addWater(250); VXUI.toast("+250 ml su eklendi.", "success"); }
            else if (act === "vital") VXViewsCore.openVitalModal();
            else if (act === "meal") VXViewsCore.openMealModal();
            else if (act === "tx") VXViewsCore.openTxModal();
            else if (act === "task") VXViewsCore.openTaskModal();
            else if (act === "walk") navigate("walking");
          });
        });
      }
    });
  }

  // ---------------- Mobil Kurulum (PWA) ----------------
  function isStandaloneMode() {
    return window.matchMedia?.("(display-mode: standalone)").matches
      || window.navigator.standalone === true;
  }

  function isIOSDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent || "")
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function isMobileDevice() {
    return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "")
      || window.innerWidth <= 1023;
  }

  function getInstallState() {
    const installed = isStandaloneMode();
    return {
      installed,
      canPrompt: Boolean(deferredInstallPrompt),
      isIOS: isIOSDevice(),
      isMobile: isMobileDevice()
    };
  }

  function openInstallGuide() {
    const ios = isIOSDevice();
    VXUI.openModal({
      title: "Telefona Uygulama Olarak Kur",
      subtitle: ios ? "iPhone / iPad (Safari)" : "Android / Masaüstü (Chrome, Edge)",
      html: ios ? `
        <div class="stack-sm">
          <ol class="install-steps">
            <li>Bu sayfayı <strong>Safari</strong> tarayıcısında açın.</li>
            <li>Alt çubuktaki <strong>Paylaş</strong> simgesine (yukarı ok) dokunun.</li>
            <li>Listeden <strong>Ana Ekrana Ekle</strong> seçeneğini seçin ve <strong>Ekle</strong> deyin.</li>
          </ol>
          <div class="callout">${VXIcons.svg("smartphone")}<span>Kurulduktan sonra VİTANEX tam ekran açılır, çevrimdışı çalışır ve güncellemeleri otomatik alır.</span></div>
        </div>
      ` : `
        <div class="stack-sm">
          <ol class="install-steps">
            <li>Sayfayı telefonunuzda <strong>Chrome</strong> veya <strong>Edge</strong> ile açın.</li>
            <li>Tarayıcı menüsünü (<strong>⋮</strong>) açın.</li>
            <li><strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğine dokunun.</li>
          </ol>
          <div class="callout">${VXIcons.svg("smartphone")}<span>Kurulduktan sonra diğer uygulamalarınız gibi simge olarak eklenir ve bilgisayarınızla eşitlenir.</span></div>
        </div>
      `
    });
  }

  async function triggerInstall() {
    if (isStandaloneMode()) {
      VXUI.toast("VİTANEX bu cihazda zaten uygulama olarak kurulu.", "success");
      return;
    }
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        const res = await deferredInstallPrompt.userChoice;
        if (res && res.outcome === "accepted") {
          VXUI.toast("VİTANEX ana ekrana kuruluyor!", "success");
        }
      } catch (e) {}
      deferredInstallPrompt = null;
      syncInstallUI();
      return;
    }
    openInstallGuide();
  }

  function syncInstallUI() {
    const st = getInstallState();
    const banner = document.getElementById("install-banner");
    const bannerText = document.getElementById("install-banner-text");
    const sheetBtn = document.getElementById("btn-sheet-install");
    const settingsBtn = document.getElementById("btn-install-app");
    const settingsText = document.getElementById("install-status-text");

    if (banner) {
      const shouldShow = !st.installed && !installBannerDismissed && st.isMobile && (st.canPrompt || st.isIOS);
      banner.classList.toggle("hidden", !shouldShow);
      if (bannerText) {
        bannerText.textContent = st.isIOS && !st.canPrompt
          ? "Safari’de Paylaş → Ana Ekrana Ekle ile kurabilirsiniz."
          : "Ana ekrandan tam ekran açılır, çevrimdışı çalışır.";
      }
    }
    if (sheetBtn) {
      sheetBtn.classList.toggle("hidden", st.installed);
    }
    if (settingsBtn) {
      settingsBtn.classList.toggle("hidden", st.installed);
    }
    if (settingsText) {
      settingsText.textContent = st.installed
        ? "Bu cihazda uygulama olarak kurulu"
        : st.canPrompt
          ? "Tek tıkla ana ekrana kurabilirsiniz"
          : "Android Chrome veya iPhone Safari ile ana ekrana ekleyin";
    }
  }

  function initInstallPrompt() {
    try {
      installBannerDismissed = sessionStorage.getItem("vx_install_dismissed") === "1";
    } catch (e) {}

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      syncInstallUI();
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      syncInstallUI();
      VXUI.toast("VİTANEX başarıyla kuruldu!", "success");
    });

    document.getElementById("btn-install-banner")?.addEventListener("click", triggerInstall);
    document.getElementById("btn-sheet-install")?.addEventListener("click", () => {
      closeMoreSheet();
      triggerInstall();
    });
    document.getElementById("btn-dismiss-install")?.addEventListener("click", () => {
      installBannerDismissed = true;
      try { sessionStorage.setItem("vx_install_dismissed", "1"); } catch (e) {}
      syncInstallUI();
    });

    syncInstallUI();
  }

  // ---------------- Service Worker & Güncelleme ----------------
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isLocalFile = window.location.protocol === "file:";
    if (isLocalFile) return;

    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        trackRegistration(reg);
      })
      .catch(() => {});

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  async function fetchRemoteVersion() {
    const res = await fetch(`./version.json?t=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data.version !== "string") {
      throw new Error("Geçersiz version.json");
    }
    return data;
  }

  function checkForUpdate(opts = {}) {
    const manual = Boolean(opts.manual);
    const force = Boolean(opts.force || manual);

    if (window.location.protocol === "file:") {
      if (manual) VXUI.toast(`Güncel sürüm çalışıyor: v${VXStore.APP_VERSION}`, "success");
      return Promise.resolve(getUpdateStatus());
    }

    if (!force && !navigator.onLine) {
      return Promise.resolve(getUpdateStatus());
    }

    const now = Date.now();
    if (!force && lastAutoCheckMs && now - lastAutoCheckMs < AUTO_UPDATE_DEBOUNCE_MS) {
      return Promise.resolve(getUpdateStatus());
    }
    if (updateCheckInFlight) return updateCheckInFlight;

    lastAutoCheckMs = now;
    updateCheckInFlight = (async () => {
      let versionError = null;
      let reg = null;

      try {
        remoteUpdateInfo = await fetchRemoteVersion();
      } catch (err) {
        versionError = err;
      }

      if ("serviceWorker" in navigator) {
        try {
          reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            trackRegistration(reg);
            await reg.update();
            if (reg.installing) {
              await waitForInstallingWorker(reg.installing);
            }
            if (reg.waiting) {
              waitingWorker = reg.waiting;
            }
          }
        } catch (err) {
          if (!versionError) versionError = err;
        }
      }

      if (!versionError) {
        lastUpdateCheckAt = new Date().toISOString();
      }

      const status = getUpdateStatus();
      syncVersionLabels();

      if (status.hasUpdate) {
        showUpdateBanner(remoteUpdateInfo, { force: manual });
        if (manual) {
          const target = status.remoteVersion ? `v${status.remoteVersion}` : "yeni sürüm";
          VXUI.toast(`Yeni güncelleme hazır: ${target}`, "success");
        }
      } else if (versionError && !navigator.onLine) {
        if (manual) VXUI.toast("Çevrimdışı moddasınız, güncelleme denetlenemedi.", "warning");
      } else if (versionError) {
        if (manual) VXUI.toast(`Güncelleme denetlenemedi (yüklü: v${VXStore.APP_VERSION}).`, "warning");
      } else if (manual) {
        VXUI.toast(`En güncel sürümü kullanıyorsunuz (v${VXStore.APP_VERSION}).`, "success");
      }

      return status;
    })().finally(() => {
      updateCheckInFlight = null;
    });

    return updateCheckInFlight;
  }

  async function applyUpdate() {
    const targetVer = remoteUpdateInfo?.version || "";
    if (waitingWorker) {
      refreshing = false;
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
      // Bazı mobil tarayıcılarda controllerchange gecikirse güvenli yeniden yükleme
      setTimeout(() => {
        if (!refreshing) {
          refreshing = true;
          const q = targetVer ? `?v=${encodeURIComponent(targetVer)}` : "";
          window.location.replace(`${window.location.pathname}${q}${window.location.hash}`);
        }
      }, 1800);
      return;
    }

    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
    } catch (e) {}

    const q = `?v=${encodeURIComponent(targetVer || String(Date.now()))}`;
    window.location.replace(`${window.location.pathname}${q}${window.location.hash}`);
  }

  function handlePostUpdateNotice() {
    if (/[?&]v=/.test(window.location.search)) {
      try {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
      } catch (e) {}
      setTimeout(() => {
        VXUI.toast(`VİTANEX v${VXStore.APP_VERSION} sürümüne güncellendi.`, "success", 4000);
      }, 600);
    }
  }

  // ---------------- Başlatma ----------------
  function init() {
    VXIcons.hydrate(document);
    applyTheme(VXStore.getState().profile.theme);

    // Navigasyon bağlantıları
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        navigate(el.getAttribute("data-nav"));
      });
    });

    // Üst bar butonları
    document.getElementById("btn-quick-add-sidebar")?.addEventListener("click", openQuickAdd);
    document.getElementById("btn-quick-add-top")?.addEventListener("click", openQuickAdd);
    document.getElementById("btn-notifications")?.addEventListener("click", openNotifDrawer);
    document.getElementById("btn-close-notif")?.addEventListener("click", closeNotifDrawer);
    document.getElementById("notif-drawer-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "notif-drawer-backdrop") closeNotifDrawer();
    });
    document.getElementById("btn-mark-all-read")?.addEventListener("click", () => {
      VXStore.markAllNotificationsRead();
      renderNotifList();
      VXUI.toast("Tüm bildirimler okundu sayıldı.");
    });
    document.getElementById("btn-enable-browser-notif")?.addEventListener("click", () => {
      if (!("Notification" in window)) {
        VXUI.toast("Tarayıcınız masaüstü bildirimlerini desteklemiyor.", "warning");
        return;
      }
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          VXStore.getState().profile.browserNotifications = true;
          VXStore.save(false);
          new Notification("TROÇKİ VİTANEX", { body: "Hatırlatma bildirimleri etkinleştirildi.", icon: "./assets/icon-192.png" });
          VXUI.toast("Tarayıcı bildirimleri açıldı.", "success");
        } else {
          VXUI.toast("Bildirim izni verilmedi.", "warning");
        }
      });
    });

    document.getElementById("btn-sync-status")?.addEventListener("click", () => {
      if (global.VXSync?.openSyncModal) global.VXSync.openSyncModal();
    });

    document.getElementById("btn-privacy-toggle")?.addEventListener("click", () => {
      const s = VXStore.getState();
      s.profile.privacy = !s.profile.privacy;
      VXStore.touchUserChange();
      VXUI.toast(s.profile.privacy ? "Finans tutarları gizlendi." : "Finans tutarları gösteriliyor.");
    });

    document.getElementById("btn-theme-toggle")?.addEventListener("click", () => {
      const s = VXStore.getState();
      s.profile.theme = s.profile.theme === "dark" ? "light" : "dark";
      VXStore.touchUserChange();
    });

    // Mobil daha fazla menü sheet
    document.getElementById("btn-mobile-more")?.addEventListener("click", openMoreSheet);
    document.getElementById("btn-close-more")?.addEventListener("click", closeMoreSheet);
    document.getElementById("more-sheet-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "more-sheet-backdrop") closeMoreSheet();
    });

    // Modal kapatma
    document.getElementById("modal-close")?.addEventListener("click", VXUI.closeModal);
    document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") VXUI.closeModal();
    });

    // Demo bilgi şeridi butonları
    document.getElementById("btn-demo-clear")?.addEventListener("click", () => {
      VXUI.confirmDialog({
        title: "Sıfırdan Başla",
        message: "Örnek veriler temizlenip tertemiz bir başlangıç yapılacak. Devam edilsin mi?",
        confirmLabel: "Temizle ve Başla",
        danger: false,
        onConfirm: () => { VXStore.clearToEmpty(); VXUI.toast("Temiz başlangıç hazır!", "success"); }
      });
    });
    document.getElementById("btn-demo-dismiss")?.addEventListener("click", () => {
      VXStore.getState().meta.demoBannerDismissed = true;
      VXStore.save(true);
    });

    // JSON geri yükleme
    document.getElementById("json-import-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          VXStore.importBackupJSON(String(reader.result));
          VXUI.toast("Yedek başarıyla geri yüklendi!", "success");
        } catch (err) {
          VXUI.toast(err.message || "Yedek dosyası okunamadı.", "danger");
        }
      };
      reader.readAsText(file, "UTF-8");
      e.target.value = "";
    });

    // Güncelleme bildirimi
    document.getElementById("btn-apply-update")?.addEventListener("click", () => {
      applyUpdate();
    });
    document.getElementById("btn-dismiss-update")?.addEventListener("click", () => {
      if (remoteUpdateInfo?.version) dismissedUpdateVersion = remoteUpdateInfo.version;
      document.getElementById("update-banner")?.classList.add("hidden");
    });

    // Klavye kısayolları
    document.addEventListener("keydown", (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (e.key === "Escape") {
        VXUI.closeModal();
        closeNotifDrawer();
        closeMoreSheet();
      } else if (e.key.toLowerCase() === "q" && !["input", "textarea", "select"].includes(tag) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        openQuickAdd();
      }
    });

    // Çevrimiçi / çevrimdışı ve sekme/uygulama dönüşünde otomatik güncelleme denetimi
    window.addEventListener("online", () => {
      updateChrome();
      checkForUpdate({ force: true });
    });
    window.addEventListener("offline", updateChrome);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkForUpdate();
    });
    window.addEventListener("focus", () => checkForUpdate());
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) checkForUpdate({ force: true });
    });
    setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        checkForUpdate();
      }
    }, AUTO_UPDATE_INTERVAL_MS);

    // Hash değişimi (PWA kısayolları ve geri tuşu)
    window.addEventListener("hashchange", () => {
      const h = window.location.hash.replace(/^#/, "");
      if (ROUTES[h] && h !== currentRoute) navigate(h, false);
    });

    // Store abonelik
    VXStore.subscribe(() => {
      renderCurrentView();
      if (!document.getElementById("notif-drawer-backdrop")?.classList.contains("hidden")) {
        renderNotifList();
      }
    });

    // Bulut senkronizasyon göstergesi ve başlatma
    const updateSyncIndicator = (syncSt) => {
      const btn = document.getElementById("btn-sync-status");
      const iconSlot = document.getElementById("sync-icon-slot");
      const dot = document.getElementById("sync-status-dot");
      if (!btn || !dot) return;
      btn.title = syncSt.signedIn ? `${syncSt.email || "Bulut"} · ${syncSt.message}` : "Bulut Eşitleme (bağlı değil)";
      btn.classList.toggle("is-syncing", syncSt.phase === "syncing" || syncSt.phase === "connecting");
      if (iconSlot) {
        if (syncSt.phase === "offline") iconSlot.innerHTML = VXIcons.svg("cloudOff");
        else if (syncSt.phase === "syncing" || syncSt.phase === "connecting") iconSlot.innerHTML = VXIcons.svg("refresh");
        else iconSlot.innerHTML = VXIcons.svg("cloud");
      }
      dot.className = "sync-dot";
      if (!syncSt.signedIn) {
        dot.classList.add("hidden");
      } else {
        dot.classList.add(`is-${syncSt.phase}`);
      }
      const settingsPanel = document.getElementById("sync-settings-panel");
      if (settingsPanel && global.VXSync) {
        const showingForm = Boolean(settingsPanel.querySelector("#syncs-auth-form"));
        const userTyping = settingsPanel.contains(document.activeElement)
          && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName || "");
        if (!userTyping && (syncSt.signedIn || !showingForm)) {
          settingsPanel.innerHTML = global.VXSync.renderPanelHTML("syncs");
          global.VXSync.bindPanel(settingsPanel, "syncs");
        }
      }
    };

    if (global.VXSync) {
      global.VXSync.subscribeStatus(updateSyncIndicator);
      updateSyncIndicator(global.VXSync.getStatus());
      global.VXSync.init();
    }

    // İlk rota
    const initHash = window.location.hash.replace(/^#/, "");
    currentRoute = ROUTES[initHash] ? initHash : "home";
    renderCurrentView();
    initInstallPrompt();
    handlePostUpdateNotice();
    registerServiceWorker();
    setTimeout(() => checkForUpdate({ force: true }), 1800);
  }

  global.VXApp = {
    navigate,
    applyTheme,
    openNotifDrawer,
    setReportType: (k) => VXViewsLife.setReportType(k),
    checkForUpdate,
    applyUpdate,
    getUpdateStatus,
    triggerInstall,
    getInstallState,
    syncInstallUI
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
