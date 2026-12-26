/* ==========================================================================
   TROÇKİ VİTANEX v1.7 — Ana Uygulama Orkestratörü & PWA Yöneticisi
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

  // ---------------- Service Worker & Güncelleme ----------------
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isLocalFile = window.location.protocol === "file:";
    if (isLocalFile) return;
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      if (reg.waiting) {
        waitingWorker = reg.waiting;
        document.getElementById("update-banner")?.classList.remove("hidden");
      }
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            waitingWorker = nw;
            document.getElementById("update-banner")?.classList.remove("hidden");
          }
        });
      });
    }).catch(() => {});

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  function checkForUpdate() {
    if (!("serviceWorker" in navigator) || window.location.protocol === "file:") {
      VXUI.toast(`Güncel sürüm çalışıyor: v${VXStore.APP_VERSION}`, "success");
      return;
    }
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) {
        VXUI.toast(`Sürüm v${VXStore.APP_VERSION} aktif.`, "success");
        return;
      }
      reg.update().then(() => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          document.getElementById("update-banner")?.classList.remove("hidden");
          VXUI.toast("Yeni güncelleme hazır!", "success");
        } else {
          VXUI.toast(`En güncel sürümü kullanıyorsunuz (v${VXStore.APP_VERSION}).`, "success");
        }
      }).catch(() => VXUI.toast("Çevrimdışı moddasınız, güncelleme denetlenemedi."));
    });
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
      if (waitingWorker) waitingWorker.postMessage({ type: "SKIP_WAITING" });
      else window.location.reload();
    });
    document.getElementById("btn-dismiss-update")?.addEventListener("click", () => {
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

    // Çevrimiçi / çevrimdışı dinleyicileri
    window.addEventListener("online", updateChrome);
    window.addEventListener("offline", updateChrome);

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

    // İlk rota
    const initHash = window.location.hash.replace(/^#/, "");
    currentRoute = ROUTES[initHash] ? initHash : "home";
    renderCurrentView();
    registerServiceWorker();
  }

  global.VXApp = {
    navigate,
    applyTheme,
    openNotifDrawer,
    setReportType: (k) => VXViewsLife.setReportType(k),
    checkForUpdate
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
