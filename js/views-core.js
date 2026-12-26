/* ==========================================================================
   TROÇKİ VİTANEX v1.7 — Ana Ekran & Temel Modüller
   Ana Ekran · Sağlık · Beslenme · Finans · Görevler
   ========================================================================== */

(function (global) {
  "use strict";

  const S = () => global.VXStore;
  const UI = () => global.VXUI;
  const I = () => global.VXIcons;
  const C = () => global.VXCharts;

  // Modül içi kalıcı arayüz sekme/filtre durumları
  const viewState = {
    healthTab: "overview",
    healthChartMetric: "weight",
    nutritionTab: "daily",
    nutritionDate: null,
    financeTab: "overview",
    financeMonth: null,
    financeFilterType: "all",
    financeSearch: "",
    taskMode: "kanban",
    taskPriority: "all",
    taskSearch: ""
  };

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 6) return "İyi geceler";
    if (h < 12) return "Günaydın";
    if (h < 18) return "İyi günler";
    return "İyi akşamlar";
  }

  // =========================================================================
  // 1. ANA EKRAN
  // =========================================================================
  function renderHome(root) {
    const st = S().getState();
    const today = S().todayISO();
    const healthScore = S().calculateHealthScore();
    const latest = S().getLatestVital();
    const waterMl = S().getWaterMl(today);
    const fin = S().getMonthlyFinanceSummary(S().currentMonthKey());
    const taskStats = S().getTaskStats();
    const nut = S().getNutritionSummary(today);
    const walk = S().getWalkingStats(today);
    const med = S().getMedAdherenceToday(today);
    const notifications = S().getNotifications().filter((n) => !n.read).slice(0, 5);
    const allEdu = st.education.length;
    const activeHabits = st.growth.habits.length;
    const doneHabitsToday = st.growth.habits.filter((h) => h.checks && h.checks[today]).length;
    const upcomingSocial = st.social.filter((ev) => S().diffDays(ev.date, today) >= 0).length;
    const activeProjects = st.career.projects.filter((p) => p.status === "active").length;

    const ringColor = healthScore.tone === "success" ? "var(--success)"
      : healthScore.tone === "danger" ? "var(--danger)"
      : healthScore.tone === "warning" ? "var(--warning)" : "var(--accent)";

    const todayTasks = st.tasks
      .filter((t) => t.status !== "done")
      .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]))
      .slice(0, 4);

    const moduleCards = [
      { id: "health", title: "Sağlık", icon: "heart", cls: "domain-health", metric: `${healthScore.score}/100`, desc: `${waterMl} ml su · ${med.total ? med.taken + "/" + med.total + " ilaç" : "Takip aktif"}` },
      { id: "nutrition", title: "Beslenme", icon: "utensils", cls: "domain-nutrition", metric: `${nut.totalCalories} kcal`, desc: `Hedef: ${nut.target} kcal · ${nut.meals.length} öğün` },
      { id: "finance", title: "Finans", icon: "wallet", cls: "domain-finance", metric: S().formatMoney(fin.net), desc: `Tasarruf: %${fin.savingsRate} · ${fin.count} işlem` },
      { id: "tasks", title: "Görevler", icon: "checkSquare", cls: "domain-tasks", metric: `${taskStats.done}/${taskStats.total}`, desc: `%${taskStats.rate} tamamlandı · ${taskStats.pending} bekleyen` },
      { id: "walking", title: "Yürüyüş", icon: "footprints", cls: "domain-walking", metric: `${walk.todaySteps.toLocaleString("tr-TR")} adım`, desc: `Hedef: ${walk.target.toLocaleString("tr-TR")} · Ort: ${walk.avgSteps.toLocaleString("tr-TR")}` },
      { id: "education", title: "Eğitim", icon: "bookOpen", cls: "domain-education", metric: `${allEdu} kayıt`, desc: `${st.education.filter((e) => e.status === "active").length} aktif eğitim planı` },
      { id: "growth", title: "Kişisel Gelişim", icon: "sprout", cls: "domain-growth", metric: `${doneHabitsToday}/${activeHabits}`, desc: `Bugünkü alışkanlık · ${st.growth.books.length} kitap` },
      { id: "social", title: "Sosyal Yaşam", icon: "users", cls: "domain-social", metric: `${upcomingSocial} plan`, desc: "Yaklaşan etkinlik & özel günler" },
      { id: "career", title: "İş ve Kariyer", icon: "briefcase", cls: "domain-career", metric: `${activeProjects} proje`, desc: `${st.career.logs.length} çalışma & başarı kaydı` }
    ];

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="hero-card">
          <div>
            <div class="hero-date">${UI().esc(S().formatDateTR(today, true))}</div>
            <h2 class="hero-title">${getGreeting()}, ${UI().esc(st.profile.name || "Kullanıcı")}</h2>
            <p class="hero-desc">Hayatını sen yönet. Sağlık, beslenme, finans, görevler ve kişisel gelişim kayıtların tek merkezde, tamamen cihazında güvende.</p>
            <div class="hero-quick-actions">
              <button type="button" class="btn btn-primary btn-sm" id="home-add-water">${I().svg("droplet")} +250 ml Su</button>
              <button type="button" class="btn btn-secondary btn-sm" id="home-add-tx">${I().svg("wallet")} Gelir / Gider</button>
              <button type="button" class="btn btn-secondary btn-sm" id="home-add-task">${I().svg("checkSquare")} Yeni Görev</button>
              <button type="button" class="btn btn-ghost btn-sm" data-nav-inline="reports">${I().svg("printer")} PDF Rapor</button>
            </div>
          </div>
          <div class="hero-score">
            ${C().renderRingHTML(healthScore.score, { size: 84, stroke: 8, color: ringColor, fontSize: 21 })}
            <div class="hero-score-info">
              <span class="hero-score-label">Sağlık Skoru</span>
              <span class="hero-score-value">${UI().esc(healthScore.label)}</span>
              <span class="hero-score-hint">Tıbbi teşhis niteliği taşımaz</span>
            </div>
          </div>
        </section>

        <!-- Özet KPI Satırı -->
        <section class="grid grid-4">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Sağlık &amp; Su</span>
              <span class="kpi-icon domain-health">${I().svg("heart")}</span>
            </div>
            <div class="kpi-value">${waterMl.toLocaleString("tr-TR")} ml</div>
            <div class="progress progress-sm"><div class="progress-fill" style="width:${Math.min(100, Math.round((waterMl / Math.max(1, st.goals.waterMl)) * 100))}%"></div></div>
            <div class="kpi-meta">${latest ? `Kilo: ${latest.weightKg || "—"} kg · Nabız: ${latest.pulse || "—"}` : "Henüz ölçüm eklenmedi"}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Aylık Net Durum</span>
              <span class="kpi-icon domain-finance">${I().svg("wallet")}</span>
            </div>
            <div class="kpi-value ${fin.net < 0 ? "text-danger" : ""}">${S().formatMoney(fin.net)}</div>
            <div class="kpi-meta">Gelir: ${S().formatMoney(fin.income)} · Gider: ${S().formatMoney(fin.expense)}</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Tasarruf Oranı</span>
              <span class="kpi-icon domain-walking">${I().svg("trendUp")}</span>
            </div>
            <div class="kpi-value">%${fin.savingsRate}</div>
            <div class="kpi-meta">${UI().esc(S().formatMonthTR(S().currentMonthKey()))} dönemi</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Görev Tamamlanma</span>
              <span class="kpi-icon domain-tasks">${I().svg("checkSquare")}</span>
            </div>
            <div class="kpi-value">%${taskStats.rate}</div>
            <div class="progress progress-sm"><div class="progress-fill is-tasks" style="width:${taskStats.rate}%"></div></div>
            <div class="kpi-meta">${taskStats.pending} bekleyen · ${taskStats.inProgress} devam eden</div>
          </div>
        </section>

        <!-- Hatırlatmalar & Günlük Görev Özeti -->
        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Günlük Görev Özeti</h3>
                <p class="card-sub">Öncelikli açık görevlerin</p>
              </div>
              <button type="button" class="btn btn-ghost btn-xs" data-nav-inline="tasks">Tümünü Gör ${I().svg("chevronRight")}</button>
            </div>
            ${todayTasks.length === 0
              ? UI().emptyState("checkSquare", "Açık görev yok", "Bugün için tüm görevleriniz tamamlandı veya henüz görev eklemediniz.")
              : `<div class="list">
                  ${todayTasks.map((t) => {
                    const pr = S().PRIORITY_LABELS[t.priority] || S().PRIORITY_LABELS.medium;
                    return `
                      <div class="list-item">
                        <div class="list-item-main">
                          <button type="button" class="check-btn" data-home-done="${t.id}" aria-label="Tamamlandı olarak işaretle">${I().svg("check")}</button>
                          <div class="list-item-body">
                            <div class="list-item-title">${UI().esc(t.title)}</div>
                            <div class="list-item-sub">${UI().esc(S().DOMAIN_LABELS[t.domain] || "Genel")} · ${UI().esc(S().formatShortDateTR(t.date))} ${t.time ? "· " + UI().esc(t.time) : ""}</div>
                          </div>
                        </div>
                        <div class="list-item-end">
                          <span class="badge ${pr.badge}">${pr.label}</span>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>`
            }
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Hatırlatmalar</h3>
                <p class="card-sub">İlaç, ödeme, randevu ve etkinlikler</p>
              </div>
              <button type="button" class="btn btn-ghost btn-xs" id="home-open-notifs">Bildirim Merkezi</button>
            </div>
            ${notifications.length === 0
              ? UI().emptyState("bell", "Bekleyen hatırlatma yok", "Her şey yolunda görünüyor.")
              : `<div class="list">
                  ${notifications.map((n) => `
                    <div class="list-item" style="cursor:pointer" data-nav-inline="${n.route}">
                      <div class="list-item-main">
                        <span class="list-dot" style="background:${n.severity === "danger" ? "var(--danger)" : n.severity === "warning" ? "var(--warning)" : "var(--accent)"}"></span>
                        <div class="list-item-body">
                          <div class="list-item-title">${UI().esc(n.title)}</div>
                          <div class="list-item-sub">${UI().esc(n.desc)}</div>
                        </div>
                      </div>
                      <span class="badge ${n.severity === "danger" ? "badge-danger" : n.severity === "warning" ? "badge-warning" : "badge-accent"}">${UI().esc(n.time)}</span>
                    </div>
                  `).join("")}
                </div>`
            }
          </div>
        </section>

        <!-- Ana Modül Kartları -->
        <section class="stack-sm">
          <div class="section-header">
            <div>
              <h3 class="section-title">Yaşam Modülleri</h3>
              <p class="section-sub">Tüm modüllere tek dokunuşla erişin</p>
            </div>
          </div>
          <div class="grid grid-3">
            ${moduleCards.map((m) => `
              <button type="button" class="module-card" data-nav-inline="${m.id}">
                <div class="module-card-head">
                  <span class="kpi-icon ${m.cls}">${I().svg(m.icon)}</span>
                  <span class="module-card-arrow">${I().svg("chevronRight")}</span>
                </div>
                <div class="module-card-title">${m.title}</div>
                <div class="module-card-metric">${UI().esc(m.metric)}</div>
                <div class="module-card-desc">${UI().esc(m.desc)}</div>
              </button>
            `).join("")}
          </div>
        </section>
      </div>
    `;

    root.querySelectorAll("[data-nav-inline]").forEach((el) => {
      el.addEventListener("click", () => global.VXApp.navigate(el.getAttribute("data-nav-inline")));
    });
    root.querySelector("#home-add-water")?.addEventListener("click", () => {
      S().addWater(250);
      UI().toast("+250 ml su eklendi.", "success");
    });
    root.querySelector("#home-add-tx")?.addEventListener("click", () => openTxModal());
    root.querySelector("#home-add-task")?.addEventListener("click", () => openTaskModal());
    root.querySelector("#home-open-notifs")?.addEventListener("click", () => global.VXApp.openNotifDrawer());
    root.querySelectorAll("[data-home-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-home-done");
        const task = S().getState().tasks.find((t) => t.id === id);
        if (task) {
          task.status = "done";
          task.completedAt = today;
          S().touchUserChange();
          UI().toast("Görev tamamlandı.", "success");
        }
      });
    });
  }

  // =========================================================================
  // 2. SAĞLIK MODÜLÜ
  // =========================================================================
  function renderHealth(root) {
    const st = S().getState();
    const today = S().todayISO();
    const tab = viewState.healthTab;
    const score = S().calculateHealthScore();
    const latest = S().getLatestVital();
    const waterMl = S().getWaterMl(today);
    const waterGoal = Number(st.goals.waterMl) || 2500;
    const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100));
    const medStats = S().getMedAdherenceToday(today);
    const sortedVitals = [...st.health.vitals].sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
    const ringColor = score.tone === "success" ? "var(--success)" : score.tone === "danger" ? "var(--danger)" : score.tone === "warning" ? "var(--warning)" : "var(--accent)";

    let bodyHtml = "";
    if (tab === "overview") {
      bodyHtml = `
        <div class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Günlük Sağlık Göstergeleri</h3>
                <p class="card-sub">${latest ? `Son kayıt: ${S().formatDateTR(latest.date)} ${latest.time || ""}` : "Henüz ölçüm girilmedi"}</p>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-add-vital">${I().svg("plus")} Ölçüm Ekle</button>
            </div>
            <div class="grid grid-3">
              <div class="kpi-card">
                <span class="kpi-label">Kilo</span>
                <div class="kpi-value">${latest?.weightKg ? `${latest.weightKg} kg` : "—"}</div>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Tansiyon</span>
                <div class="kpi-value">${latest?.systolic && latest?.diastolic ? `${latest.systolic}/${latest.diastolic}` : "—"}</div>
                <span class="kpi-meta">mmHg</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Nabız</span>
                <div class="kpi-value">${latest?.pulse ? `${latest.pulse}` : "—"}</div>
                <span class="kpi-meta">atım / dk</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Oksijen (SpO₂)</span>
                <div class="kpi-value">${latest?.spo2 ? `%${latest.spo2}` : "—"}</div>
                <span class="kpi-meta">Kandaki oksijen</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Uyku Süresi</span>
                <div class="kpi-value">${latest?.sleepHours ? `${latest.sleepHours} sa` : "—"}</div>
                <span class="kpi-meta">Hedef: ${st.goals.sleepHours} sa</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Egzersiz Süresi</span>
                <div class="kpi-value">${latest?.exerciseMin !== undefined && latest?.exerciseMin !== "" ? `${latest.exerciseMin} dk` : "—"}</div>
                <span class="kpi-meta">Hedef: ${st.goals.exerciseMin} dk</span>
              </div>
            </div>
          </div>

          <div class="stack">
            <div class="card card-compact">
              <div class="row" style="gap:16px">
                ${C().renderRingHTML(score.score, { size: 78, stroke: 8, color: ringColor, fontSize: 19 })}
                <div>
                  <div class="card-sub">Genel Sağlık Skoru</div>
                  <div style="font-family:var(--font-display);font-size:20px;font-weight:800">${UI().esc(score.label)}</div>
                  <div class="card-sub">İlaç uyumu: %${medStats.pct}</div>
                </div>
              </div>
            </div>

            <div class="card card-compact">
              <div class="card-header" style="margin-bottom:8px">
                <div>
                  <h3 class="card-title">Günlük Su Takibi</h3>
                  <p class="card-sub">${waterMl.toLocaleString("tr-TR")} / ${waterGoal.toLocaleString("tr-TR")} ml (%${waterPct})</p>
                </div>
                <span class="kpi-icon domain-health">${I().svg("droplet")}</span>
              </div>
              <div class="progress"><div class="progress-fill" style="width:${waterPct}%"></div></div>
              <div class="water-pill-row">
                <button type="button" class="btn btn-soft btn-xs" data-add-water="200">+200 ml</button>
                <button type="button" class="btn btn-soft btn-xs" data-add-water="250">+250 ml</button>
                <button type="button" class="btn btn-soft btn-xs" data-add-water="500">+500 ml</button>
                <button type="button" class="btn btn-ghost btn-xs" data-add-water="-250">-250 ml</button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "water") {
      const last7 = S().getLastNDates(7).map((d) => ({ label: S().getDayShortLabel(d), value: S().getWaterMl(d) }));
      bodyHtml = `
        <div class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Son 7 Gün Su Tüketimi</h3>
                <p class="card-sub">Hedef çizgisi: ${waterGoal.toLocaleString("tr-TR")} ml</p>
              </div>
              <div class="row">
                <button type="button" class="btn btn-primary btn-xs" data-add-water="250">+250 ml</button>
                <button type="button" class="btn btn-soft btn-xs" data-add-water="500">+500 ml</button>
              </div>
            </div>
            <div class="chart-box" id="water-bar-chart"></div>
          </div>
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Günlük Sağlık Hedefleri</h3>
                <p class="card-sub">Skor hesaplamasında kullanılır</p>
              </div>
            </div>
            <form id="health-goals-form" class="stack-sm">
              <div class="form-field">
                <label class="form-label" for="hg-water">Su Hedefi (ml)</label>
                <input class="input" id="hg-water" type="number" min="500" step="100" value="${st.goals.waterMl}">
              </div>
              <div class="form-field">
                <label class="form-label" for="hg-sleep">Uyku Hedefi (saat)</label>
                <input class="input" id="hg-sleep" type="number" min="4" max="12" step="0.5" value="${st.goals.sleepHours}">
              </div>
              <div class="form-field">
                <label class="form-label" for="hg-exercise">Egzersiz Hedefi (dakika)</label>
                <input class="input" id="hg-exercise" type="number" min="5" max="300" step="5" value="${st.goals.exerciseMin}">
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Hedefleri Kaydet</button>
            </form>
          </div>
        </div>
      `;
    } else if (tab === "meds") {
      const todayLog = st.health.medLogs[today] || {};
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">İlaç Kayıtları &amp; Günlük Takip</h3>
              <p class="card-sub">Bugün alınan: ${medStats.taken} / ${medStats.total}</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-med">${I().svg("plus")} İlaç Ekle</button>
          </div>
          ${st.health.medications.length === 0
            ? UI().emptyState("pill", "İlaç kaydı yok", "Düzenli ilaç veya vitamin hatırlatması eklemek için butona tıklayın.")
            : `<div class="list">
                ${st.health.medications.map((m) => {
                  const taken = Boolean(todayLog[m.id]);
                  return `
                    <div class="list-item">
                      <div class="list-item-main">
                        <button type="button" class="check-btn ${taken ? "checked" : ""}" data-toggle-med="${m.id}" aria-label="Bugün alındı">${I().svg("check")}</button>
                        <div class="list-item-body">
                          <div class="list-item-title ${taken ? "strikethrough" : ""}">${UI().esc(m.name)} <span class="muted" style="font-weight:500">· ${UI().esc(m.dose || "")}</span></div>
                          <div class="list-item-sub">${UI().esc(m.frequency || "Günlük")} · Hatırlatma: ${UI().esc((m.times || []).join(", ") || "—")} ${m.note ? "· " + UI().esc(m.note) : ""}</div>
                        </div>
                      </div>
                      <div class="list-item-end">
                        <span class="badge ${taken ? "badge-success" : "badge-warning"}">${taken ? "Alındı" : "Bekliyor"}</span>
                        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-med="${m.id}" aria-label="Sil">${I().svg("trash")}</button>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>`
          }
        </div>
      `;
    } else if (tab === "appointments") {
      const sorted = [...st.health.appointments].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Doktor Randevuları</h3>
              <p class="card-sub">Yaklaşan randevular bildirim merkezinde hatırlatılır</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-appt">${I().svg("plus")} Randevu Ekle</button>
          </div>
          ${sorted.length === 0
            ? UI().emptyState("stethoscope", "Randevu kaydı yok", "Yaklaşan doktor randevularınızı ekleyebilirsiniz.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Tarih</th><th>Doktor / Branş</th><th>Kurum</th><th>Durum</th><th class="td-right">İşlem</th></tr></thead>
                  <tbody>
                    ${sorted.map((a) => `
                      <tr>
                        <td class="tabular"><strong>${UI().esc(S().formatDateTR(a.date))}</strong><div class="muted" style="font-size:11.5px">${UI().esc(a.time || "")}</div></td>
                        <td><strong>${UI().esc(a.doctor)}</strong><div class="muted" style="font-size:11.5px">${UI().esc(a.specialty || "")}</div></td>
                        <td>${UI().esc(a.hospital || "—")}${a.note ? `<div class="muted" style="font-size:11.5px">${UI().esc(a.note)}</div>` : ""}</td>
                        <td><span class="badge ${a.status === "done" ? "badge-success" : a.status === "cancelled" ? "badge-danger" : "badge-info"}">${a.status === "done" ? "Tamamlandı" : a.status === "cancelled" ? "İptal" : "Planlandı"}</span></td>
                        <td class="td-right">
                          <div class="td-actions">
                            ${a.status === "planned" ? `<button type="button" class="btn btn-soft btn-xs" data-done-appt="${a.id}">Tamam</button>` : ""}
                            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-appt="${a.id}" aria-label="Sil">${I().svg("trash")}</button>
                          </div>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;
    } else if (tab === "history") {
      bodyHtml = `
        <div class="stack">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Ölçüm Grafikleri</h3>
                <p class="card-sub">Zaman içindeki değişiminiz</p>
              </div>
              <div class="tabs" id="vital-metric-tabs">
                ${[
                  ["weight", "Kilo"], ["bp", "Tansiyon"], ["pulse", "Nabız"], ["spo2", "SpO₂"], ["sleep", "Uyku"]
                ].map(([k, lbl]) => `<button type="button" class="tab-btn ${viewState.healthChartMetric === k ? "active" : ""}" data-metric="${k}">${lbl}</button>`).join("")}
              </div>
            </div>
            <div class="chart-box" id="health-trend-chart"></div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Sağlık Geçmişi</h3>
                <p class="card-sub">Tüm ölçüm kayıtlarınız</p>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-add-vital-2">${I().svg("plus")} Yeni Ölçüm</button>
            </div>
            ${sortedVitals.length === 0
              ? UI().emptyState("activity", "Kayıt yok", "Henüz sağlık ölçümü eklenmemiş.")
              : `<div class="table-wrap">
                  <table>
                    <thead><tr><th>Tarih</th><th>Kilo</th><th>Tansiyon</th><th>Nabız</th><th>SpO₂</th><th>Uyku</th><th>Egzersiz</th><th class="td-right">Sil</th></tr></thead>
                    <tbody>
                      ${sortedVitals.map((v) => `
                        <tr>
                          <td class="tabular"><strong>${UI().esc(S().formatShortDateTR(v.date))}</strong> <span class="muted">${UI().esc(v.time || "")}</span></td>
                          <td class="tabular">${v.weightKg ? v.weightKg + " kg" : "—"}</td>
                          <td class="tabular">${v.systolic && v.diastolic ? v.systolic + "/" + v.diastolic : "—"}</td>
                          <td class="tabular">${v.pulse || "—"}</td>
                          <td class="tabular">${v.spo2 ? "%" + v.spo2 : "—"}</td>
                          <td class="tabular">${v.sleepHours ? v.sleepHours + " sa" : "—"}</td>
                          <td class="tabular">${v.exerciseMin !== "" && v.exerciseMin !== undefined ? v.exerciseMin + " dk" : "—"}</td>
                          <td class="td-right"><button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-vital="${v.id}" aria-label="Sil">${I().svg("trash")}</button></td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>`
            }
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="stack view-enter">
        <div class="module-toolbar">
          <div class="tabs" id="health-tabs">
            <button type="button" class="tab-btn ${tab === "overview" ? "active" : ""}" data-tab="overview">Özet &amp; Ölçümler</button>
            <button type="button" class="tab-btn ${tab === "water" ? "active" : ""}" data-tab="water">Su &amp; Hedefler</button>
            <button type="button" class="tab-btn ${tab === "meds" ? "active" : ""}" data-tab="meds">İlaçlar</button>
            <button type="button" class="tab-btn ${tab === "appointments" ? "active" : ""}" data-tab="appointments">Randevular</button>
            <button type="button" class="tab-btn ${tab === "history" ? "active" : ""}" data-tab="history">Grafikler &amp; Geçmiş</button>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-secondary btn-sm" id="health-print-btn">${I().svg("printer")} Sağlık Raporu (PDF)</button>
          </div>
        </div>

        <div class="callout">${I().svg("info")}<span><strong>Bilgilendirme:</strong> Sağlık skoru, kişisel kayıt ve hedeflere dayalı bir göstergedir; tıbbi teşhis niteliği taşımaz.</span></div>

        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll("#health-tabs [data-tab]").forEach((b) => {
      b.addEventListener("click", () => { viewState.healthTab = b.getAttribute("data-tab"); renderHealth(root); });
    });
    root.querySelector("#health-print-btn")?.addEventListener("click", () => UI().printModuleReport("health"));
    root.querySelector("#btn-add-vital")?.addEventListener("click", openVitalModal);
    root.querySelector("#btn-add-vital-2")?.addEventListener("click", openVitalModal);
    root.querySelector("#btn-add-med")?.addEventListener("click", openMedModal);
    root.querySelector("#btn-add-appt")?.addEventListener("click", openApptModal);

    root.querySelectorAll("[data-add-water]").forEach((b) => {
      b.addEventListener("click", () => {
        const amt = Number(b.getAttribute("data-add-water"));
        S().addWater(amt);
        UI().toast(amt > 0 ? `+${amt} ml su eklendi.` : `${amt} ml su güncellendi.`, "success");
      });
    });

    root.querySelector("#health-goals-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const s = S().getState();
      s.goals.waterMl = Number(root.querySelector("#hg-water").value) || 2500;
      s.goals.sleepHours = Number(root.querySelector("#hg-sleep").value) || 7.5;
      s.goals.exerciseMin = Number(root.querySelector("#hg-exercise").value) || 30;
      S().touchUserChange();
      UI().toast("Sağlık hedefleri kaydedildi.", "success");
    });

    root.querySelectorAll("[data-toggle-med]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-toggle-med");
        const s = S().getState();
        if (!s.health.medLogs[today]) s.health.medLogs[today] = {};
        s.health.medLogs[today][id] = !s.health.medLogs[today][id];
        S().touchUserChange();
      });
    });

    root.querySelectorAll("[data-del-med]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-med");
        UI().confirmDialog({ title: "İlaç kaydını sil", message: "Bu ilaç kaydı silinsin mi?", onConfirm: () => {
          const s = S().getState();
          s.health.medications = s.health.medications.filter((m) => m.id !== id);
          S().touchUserChange();
          UI().toast("İlaç silindi.");
        }});
      });
    });

    root.querySelectorAll("[data-done-appt]").forEach((b) => {
      b.addEventListener("click", () => {
        const a = S().getState().health.appointments.find((x) => x.id === b.getAttribute("data-done-appt"));
        if (a) { a.status = "done"; S().touchUserChange(); UI().toast("Randevu tamamlandı.", "success"); }
      });
    });

    root.querySelectorAll("[data-del-appt]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-appt");
        const s = S().getState();
        s.health.appointments = s.health.appointments.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Randevu silindi.");
      });
    });

    root.querySelectorAll("[data-del-vital]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-vital");
        const s = S().getState();
        s.health.vitals = s.health.vitals.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Ölçüm silindi.");
      });
    });

    if (tab === "water") {
      const last7 = S().getLastNDates(7).map((d) => ({ label: S().getDayShortLabel(d), value: S().getWaterMl(d) }));
      C().renderSimpleBars(root.querySelector("#water-bar-chart"), last7, { target: waterGoal, unit: "ml", color: "var(--accent)" });
    }

    if (tab === "history") {
      root.querySelectorAll("#vital-metric-tabs [data-metric]").forEach((b) => {
        b.addEventListener("click", () => { viewState.healthChartMetric = b.getAttribute("data-metric"); renderHealth(root); });
      });
      const asc = [...st.health.vitals].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
      const m = viewState.healthChartMetric;
      const chartEl = root.querySelector("#health-trend-chart");
      if (m === "weight") C().renderLineChart(chartEl, asc.map((v) => ({ label: S().formatShortDateTR(v.date), value: v.weightKg })), { label: "Kilo", unit: "kg", color: "var(--accent)" });
      else if (m === "bp") C().renderLineChart(chartEl, asc.map((v) => ({ label: S().formatShortDateTR(v.date), value: v.systolic, secondary: v.diastolic })), { label: "Büyük (Sistolik)", secondaryLabel: "Küçük (Diyastolik)", unit: "mmHg", color: "var(--danger)", secondaryColor: "var(--info)" });
      else if (m === "pulse") C().renderLineChart(chartEl, asc.map((v) => ({ label: S().formatShortDateTR(v.date), value: v.pulse })), { label: "Nabız", unit: "bpm", color: "var(--domain-social)" });
      else if (m === "spo2") C().renderLineChart(chartEl, asc.map((v) => ({ label: S().formatShortDateTR(v.date), value: v.spo2 })), { label: "SpO₂", unit: "%", color: "var(--info)" });
      else if (m === "sleep") C().renderLineChart(chartEl, asc.map((v) => ({ label: S().formatShortDateTR(v.date), value: v.sleepHours })), { label: "Uyku", unit: "saat", color: "var(--domain-education)" });
    }
  }

  // =========================================================================
  // 3. BESLENME MODÜLÜ
  // =========================================================================
  function renderNutrition(root) {
    const st = S().getState();
    const selDate = viewState.nutritionDate || S().todayISO();
    viewState.nutritionDate = selDate;
    const sum = S().getNutritionSummary(selDate);
    const tips = S().getNutritionSuggestions(selDate);
    const tab = viewState.nutritionTab;

    let bodyHtml = "";
    if (tab === "daily") {
      bodyHtml = `
        <div class="grid grid-asymmetric">
          <div class="stack">
            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">${UI().esc(S().formatDateTR(selDate))} — Öğün Kayıtları</h3>
                  <p class="card-sub">${sum.meals.length} öğün · Toplam ${sum.totalCalories} kcal</p>
                </div>
                <div class="row">
                  <input type="date" class="input input-sm" id="nut-date-picker" value="${selDate}" style="width:auto">
                  <button type="button" class="btn btn-primary btn-xs" id="btn-add-meal">${I().svg("plus")} Öğün Ekle</button>
                </div>
              </div>
              ${sum.meals.length === 0
                ? UI().emptyState("utensils", "Bu tarih için öğün kaydı yok", "Kahvaltı, öğle, akşam veya ara öğün ekleyin.")
                : `<div class="list">
                    ${sum.meals.map((ml) => {
                      const info = S().MEAL_TYPES[ml.mealType] || S().MEAL_TYPES.snack;
                      return `
                        <div class="list-item">
                          <div class="list-item-main">
                            <span class="list-dot" style="background:${info.color}"></span>
                            <div class="list-item-body">
                              <div class="list-item-title">${UI().esc(ml.name)}</div>
                              <div class="list-item-sub">${info.label}${ml.portion ? " · " + UI().esc(ml.portion) : ""}${ml.note ? " · " + UI().esc(ml.note) : ""}</div>
                            </div>
                          </div>
                          <div class="list-item-end">
                            <span class="badge tabular">${ml.calories} kcal</span>
                            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-meal="${ml.id}" aria-label="Sil">${I().svg("trash")}</button>
                          </div>
                        </div>
                      `;
                    }).join("")}
                  </div>`
              }
            </div>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">Kalori Dağılımı</h3>
                  <p class="card-sub">${sum.remaining >= 0 ? `Kalan: ${sum.remaining} kcal` : `Hedef aşımı: ${Math.abs(sum.remaining)} kcal`}</p>
                </div>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-edit-cal-goal">Hedef</button>
              </div>
              <div class="donut-layout">
                <div id="nutrition-donut"></div>
                <div class="donut-list">
                  ${Object.entries(S().MEAL_TYPES).map(([k, info]) => `
                    <div class="donut-list-item">
                      <span class="row" style="gap:7px"><span class="list-dot" style="background:${info.color}"></span>${info.label}</span>
                      <strong class="tabular">${sum.byType[k] || 0} kcal</strong>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>

            <div class="card card-compact">
              <h3 class="card-title" style="margin-bottom:8px">Günlük Beslenme Önerileri</h3>
              <div class="stack-sm">
                ${tips.map((t) => `<div class="callout ${t.tone === "warning" ? "callout-warning" : ""}">${I().svg("sparkle")}<div><strong>${UI().esc(t.title)}</strong><div>${UI().esc(t.text)}</div></div></div>`).join("")}
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "menu") {
      const mk = S().currentMonthKey();
      const [y, m] = mk.split("-").map(Number);
      const totalDays = new Date(y, m, 0).getDate();
      const today = S().todayISO();
      const menuMap = st.nutrition.monthlyMenu || {};
      const dayCards = [];
      for (let d = 1; d <= totalDays; d++) {
        const iso = `${y}-${S().pad(m)}-${S().pad(d)}`;
        const entry = menuMap[iso] || {};
        dayCards.push(`
          <div class="menu-day-card ${iso === today ? "is-today" : ""}">
            <div class="menu-day-head">
              <span>${d} ${S().MONTH_SHORT[m - 1]} ${iso === today ? "· Bugün" : ""}</span>
              <button type="button" class="icon-btn icon-btn-sm" data-edit-menu="${iso}" aria-label="Menüyü düzenle">${I().svg("edit")}</button>
            </div>
            <div class="menu-slot"><strong>Kahvaltı:</strong> ${UI().esc(entry.breakfast || "—")}</div>
            <div class="menu-slot"><strong>Öğle:</strong> ${UI().esc(entry.lunch || "—")}</div>
            <div class="menu-slot"><strong>Akşam:</strong> ${UI().esc(entry.dinner || "—")}</div>
            <div class="menu-slot"><strong>Ara Öğün:</strong> ${UI().esc(entry.snack || "—")}</div>
          </div>
        `);
      }
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${UI().esc(S().formatMonthTR(mk))} — Aylık Yemek Menüsü</h3>
              <p class="card-sub">Her günü ayrı ayrı düzenleyebilir veya dengeli örnek menü oluşturabilirsiniz</p>
            </div>
            <button type="button" class="btn btn-soft btn-xs" id="btn-gen-menu">${I().svg("sparkle")} Örnek Menü Oluştur</button>
          </div>
          <div class="menu-grid">${dayCards.join("")}</div>
        </div>
      `;
    } else {
      const grouped = {};
      st.nutrition.meals.forEach((ml) => {
        if (!grouped[ml.date]) grouped[ml.date] = { date: ml.date, count: 0, calories: 0 };
        grouped[ml.date].count++;
        grouped[ml.date].calories += Number(ml.calories) || 0;
      });
      const rows = Object.values(grouped).sort((a, b) => b.date.localeCompare(a.date));
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Günlük Beslenme Geçmişi</h3>
              <p class="card-sub">Hedef: ${st.goals.caloriesKcal} kcal / gün</p>
            </div>
          </div>
          ${rows.length === 0
            ? UI().emptyState("calendar", "Geçmiş kayıt yok", "Öğün ekledikçe günlük toplamlar burada listelenir.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Tarih</th><th>Öğün Sayısı</th><th>Toplam Kalori</th><th>Hedef Durumu</th><th class="td-right">Aç</th></tr></thead>
                  <tbody>
                    ${rows.map((r) => {
                      const diff = r.calories - st.goals.caloriesKcal;
                      return `
                        <tr>
                          <td><strong>${UI().esc(S().formatDateTR(r.date))}</strong></td>
                          <td class="tabular">${r.count} öğün</td>
                          <td class="tabular"><strong>${r.calories} kcal</strong></td>
                          <td><span class="badge ${Math.abs(diff) <= 250 ? "badge-success" : diff > 250 ? "badge-warning" : "badge-info"}">${diff > 0 ? "+" + diff : diff} kcal</span></td>
                          <td class="td-right"><button type="button" class="btn btn-ghost btn-xs" data-open-nut-date="${r.date}">Görüntüle</button></td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;
    }

    root.innerHTML = `
      <div class="stack view-enter">
        <div class="module-toolbar">
          <div class="tabs" id="nutrition-tabs">
            <button type="button" class="tab-btn ${tab === "daily" ? "active" : ""}" data-tab="daily">Günlük Takip</button>
            <button type="button" class="tab-btn ${tab === "menu" ? "active" : ""}" data-tab="menu">Aylık Yemek Menüsü</button>
            <button type="button" class="tab-btn ${tab === "history" ? "active" : ""}" data-tab="history">Beslenme Geçmişi</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="nut-print-btn">${I().svg("printer")} Beslenme Raporu (PDF)</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll("#nutrition-tabs [data-tab]").forEach((b) => {
      b.addEventListener("click", () => { viewState.nutritionTab = b.getAttribute("data-tab"); renderNutrition(root); });
    });
    root.querySelector("#nut-print-btn")?.addEventListener("click", () => UI().printModuleReport("nutrition"));
    root.querySelector("#nut-date-picker")?.addEventListener("change", (e) => { viewState.nutritionDate = e.target.value; renderNutrition(root); });
    root.querySelector("#btn-add-meal")?.addEventListener("click", () => openMealModal(selDate));
    root.querySelector("#btn-edit-cal-goal")?.addEventListener("click", () => {
      UI().openModal({
        title: "Günlük Kalori Hedefi",
        html: `
          <form id="cal-goal-form" class="stack-sm">
            <div class="form-field">
              <label class="form-label" for="cg-input">Günlük hedef (kcal)</label>
              <input class="input" id="cg-input" type="number" min="1000" max="6000" step="50" value="${st.goals.caloriesKcal}" required>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
              <button type="submit" class="btn btn-primary">Kaydet</button>
            </div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#cal-goal-form").addEventListener("submit", (e) => {
            e.preventDefault();
            S().getState().goals.caloriesKcal = Number(b.querySelector("#cg-input").value) || 2100;
            S().touchUserChange();
            UI().closeModal();
            UI().toast("Kalori hedefi güncellendi.", "success");
          });
        }
      });
    });

    root.querySelectorAll("[data-del-meal]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-meal");
        S().getState().nutrition.meals = S().getState().nutrition.meals.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Öğün silindi.");
      });
    });

    root.querySelectorAll("[data-open-nut-date]").forEach((b) => {
      b.addEventListener("click", () => {
        viewState.nutritionDate = b.getAttribute("data-open-nut-date");
        viewState.nutritionTab = "daily";
        renderNutrition(root);
      });
    });

    root.querySelector("#btn-gen-menu")?.addEventListener("click", () => {
      const mk = S().currentMonthKey();
      S().getState().nutrition.monthlyMenu = S().generateMonthlyMenuMap(mk);
      S().touchUserChange();
      UI().toast("Dengeli aylık yemek menüsü oluşturuldu.", "success");
    });

    root.querySelectorAll("[data-edit-menu]").forEach((b) => {
      b.addEventListener("click", () => openMenuDayModal(b.getAttribute("data-edit-menu")));
    });

    if (tab === "daily") {
      const donutItems = Object.entries(S().MEAL_TYPES).map(([k, info]) => ({ label: info.label, value: sum.byType[k] || 0, color: info.color }));
      C().renderDonut(root.querySelector("#nutrition-donut"), donutItems, {
        size: 172, centerLabel: "Toplam", centerValue: `${sum.totalCalories}`, formatValue: (v) => `${v} kcal`
      });
    }
  }

  // =========================================================================
  // 4. FİNANS MODÜLÜ
  // =========================================================================
  function renderFinance(root) {
    const st = S().getState();
    const mk = viewState.financeMonth || S().currentMonthKey();
    viewState.financeMonth = mk;
    const sum = S().getMonthlyFinanceSummary(mk);
    const series = S().getSixMonthFinanceSeries(mk);
    const budget = Number(st.goals.monthlyBudget) || 35000;
    const budgetPct = Math.min(100, Math.round((sum.expense / Math.max(1, budget)) * 100));
    const tab = viewState.financeTab;
    const curMonth = S().currentMonthKey();

    let bodyHtml = "";
    if (tab === "overview") {
      bodyHtml = `
        <section class="grid grid-4">
          <div class="kpi-card">
            <span class="kpi-label">Aylık Gelir</span>
            <div class="kpi-value text-success">${S().formatMoney(sum.income)}</div>
            <span class="kpi-meta">${UI().esc(S().formatMonthTR(mk))}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Aylık Gider</span>
            <div class="kpi-value text-danger">${S().formatMoney(sum.expense)}</div>
            <span class="kpi-meta">Bütçe: ${S().formatMoney(budget)}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Net Mali Durum</span>
            <div class="kpi-value ${sum.net < 0 ? "text-danger" : ""}">${S().formatMoney(sum.net)}</div>
            <span class="kpi-meta">${sum.count} kayıtlı işlem</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Tasarruf Oranı</span>
            <div class="kpi-value">%${sum.savingsRate}</div>
            <div class="progress progress-sm"><div class="progress-fill ${sum.expense > budget ? "is-danger" : "is-finance"}" style="width:${budgetPct}%"></div></div>
            <span class="kpi-meta">Bütçe kullanımı: %${budgetPct}</span>
          </div>
        </section>

        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Son 6 Aylık Gelir ve Gider</h3>
                <p class="card-sub">Karşılaştırmalı nakit akışı</p>
              </div>
              <div class="chart-legend" style="margin:0">
                <span class="legend-item"><span class="legend-swatch" style="background:var(--chart-income)"></span>Gelir</span>
                <span class="legend-item"><span class="legend-swatch" style="background:var(--chart-expense)"></span>Gider</span>
              </div>
            </div>
            <div class="chart-box" id="finance-6m-chart"></div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Harcama Dağılımı</h3>
                <p class="card-sub">${UI().esc(S().formatMonthTR(mk))} gider kategorileri</p>
              </div>
            </div>
            <div class="donut-layout">
              <div id="finance-donut-chart"></div>
              <div class="donut-list">
                ${sum.breakdown.slice(0, 6).map((b) => `
                  <div class="donut-list-item">
                    <span class="row" style="gap:7px;min-width:0"><span class="list-dot" style="background:${b.color}"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${UI().esc(b.label)}</span></span>
                    <strong class="tabular">${S().formatMoney(b.value)}</strong>
                  </div>
                `).join("") || '<span class="muted">Bu ayda gider kaydı yok.</span>'}
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (tab === "transactions") {
      let rows = [...sum.transactions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      if (viewState.financeFilterType !== "all") rows = rows.filter((t) => t.type === viewState.financeFilterType);
      if (viewState.financeSearch.trim()) {
        const q = viewState.financeSearch.toLowerCase();
        rows = rows.filter((t) => (t.title || "").toLowerCase().includes(q) || (t.note || "").toLowerCase().includes(q) || S().getCategoryInfo(t.type, t.category).name.toLowerCase().includes(q));
      }
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Gelir ve Gider Kayıtları</h3>
              <p class="card-sub">${rows.length} işlem listeleniyor</p>
            </div>
            <div class="row-wrap">
              <button type="button" class="btn btn-secondary btn-xs" id="btn-export-csv">${I().svg("download")} CSV İndir</button>
              <button type="button" class="btn btn-primary btn-xs" id="btn-add-tx-tab">${I().svg("plus")} Yeni Kayıt</button>
            </div>
          </div>
          <div class="filter-bar" style="margin-bottom:14px">
            <div class="search-wrap">${I().svg("search")}<input class="input input-sm" id="fin-search" placeholder="İşlem veya kategori ara..." value="${UI().esc(viewState.financeSearch)}"></div>
            <select class="select select-sm" id="fin-type-filter">
              <option value="all" ${viewState.financeFilterType === "all" ? "selected" : ""}>Tümü</option>
              <option value="income" ${viewState.financeFilterType === "income" ? "selected" : ""}>Gelirler</option>
              <option value="expense" ${viewState.financeFilterType === "expense" ? "selected" : ""}>Giderler</option>
            </select>
          </div>
          ${rows.length === 0
            ? UI().emptyState("wallet", "Kayıt bulunamadı", "Seçilen ay veya filtreye uygun gelir/gider kaydı yok.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Tarih</th><th>Açıklama</th><th>Kategori</th><th>Hesap</th><th class="td-right">Tutar</th><th class="td-right">İşlem</th></tr></thead>
                  <tbody>
                    ${rows.map((t) => {
                      const cat = S().getCategoryInfo(t.type, t.category);
                      return `
                        <tr>
                          <td class="tabular">${UI().esc(S().formatShortDateTR(t.date))}</td>
                          <td><strong>${UI().esc(t.title || cat.name)}</strong>${t.note ? `<div class="muted" style="font-size:11.5px">${UI().esc(t.note)}</div>` : ""}</td>
                          <td><span class="badge"><span class="list-dot" style="background:${cat.color}"></span>${UI().esc(cat.name)}</span></td>
                          <td class="muted">${UI().esc(t.account || "—")}</td>
                          <td class="td-right tabular ${t.type === "income" ? "text-success" : "text-danger"}"><strong>${t.type === "income" ? "+" : "-"}${S().formatMoney(t.amount)}</strong></td>
                          <td class="td-right">
                            <div class="td-actions">
                              <button type="button" class="icon-btn icon-btn-sm" data-edit-tx="${t.id}" aria-label="Düzenle">${I().svg("edit")}</button>
                              <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-tx="${t.id}" aria-label="Sil">${I().svg("trash")}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;
    } else if (tab === "plans") {
      const plans = [...st.finance.paymentPlans].sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Ödeme Planları &amp; Sabit Ödemeler</h3>
              <p class="card-sub">Kredi taksiti, kredi kartı, KMH, kira, aidat ve fatura takibi</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-plan">${I().svg("plus")} Ödeme Planı Ekle</button>
          </div>
          ${plans.length === 0
            ? UI().emptyState("creditCard", "Ödeme planı yok", "Kredi, kart, KMH, kira, aidat veya fatura hatırlatması ekleyin.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Başlık / Tür</th><th>Son Ödeme</th><th>Taksit / Not</th><th class="td-right">Tutar</th><th>Durum</th><th class="td-right">İşlem</th></tr></thead>
                  <tbody>
                    ${plans.map((p) => {
                      const paid = p.paidThisMonth && p.lastPaidMonth === curMonth;
                      const diff = p.dueDate ? S().diffDays(p.dueDate) : 99;
                      const statusBadge = paid ? `<span class="badge badge-success">Ödendi</span>`
                        : diff < 0 ? `<span class="badge badge-danger">${Math.abs(diff)} gün gecikti</span>`
                        : diff <= 3 ? `<span class="badge badge-warning">${diff === 0 ? "Bugün" : diff + " gün"}</span>`
                        : `<span class="badge badge-info">Bekliyor</span>`;
                      return `
                        <tr>
                          <td><strong>${UI().esc(p.title)}</strong><div class="muted" style="font-size:11.5px">${UI().esc(S().PAYMENT_TYPES[p.planType] || p.planType)} · ${UI().esc(p.account || "")}</div></td>
                          <td class="tabular">${UI().esc(S().formatDateTR(p.dueDate))}</td>
                          <td class="muted">${p.totalInstallments > 0 ? `${p.paidInstallments}/${p.totalInstallments} taksit` : UI().esc(p.note || "Düzenli")}</td>
                          <td class="td-right tabular"><strong>${S().formatMoney(p.amount)}</strong></td>
                          <td>${statusBadge}</td>
                          <td class="td-right">
                            <div class="td-actions">
                              ${!paid ? `<button type="button" class="btn btn-soft btn-xs" data-pay-plan="${p.id}">Ödendi İşle</button>` : ""}
                              <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-plan="${p.id}" aria-label="Sil">${I().svg("trash")}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;
    } else if (tab === "budget") {
      bodyHtml = `
        <div class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Kategori Bazlı Aylık Bütçe</h3>
                <p class="card-sub">%80 uyarı, %100+ aşım olarak gösterilir</p>
              </div>
              <button type="button" class="btn btn-secondary btn-xs" id="btn-edit-budgets">${I().svg("edit")} Limitleri Düzenle</button>
            </div>
            <div class="stack-sm">
              ${S().EXPENSE_CATEGORIES.filter((c) => (st.finance.categoryBudgets[c.id] || 0) > 0 || sum.breakdown.some((b) => b.id === c.id)).map((cat) => {
                const limit = Number(st.finance.categoryBudgets[cat.id]) || 0;
                const spent = sum.breakdown.find((b) => b.id === cat.id)?.value || 0;
                const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
                const barCls = pct >= 100 ? "is-danger" : pct >= 80 ? "is-warning" : "is-finance";
                return `
                  <div>
                    <div class="row-between" style="margin-bottom:4px;font-size:13px">
                      <span class="row" style="gap:7px"><span class="list-dot" style="background:${cat.color}"></span><strong>${UI().esc(cat.name)}</strong></span>
                      <span class="tabular">${S().formatMoney(spent)} ${limit > 0 ? `/ ${S().formatMoney(limit)} (%${pct})` : "(Limit yok)"}</span>
                    </div>
                    ${limit > 0 ? `<div class="progress progress-sm"><div class="progress-fill ${barCls}" style="width:${Math.min(100, pct)}%"></div></div>` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <div class="card card-compact">
            <h3 class="card-title" style="margin-bottom:10px">Genel Aylık Bütçe Hedefi</h3>
            <form id="monthly-budget-form" class="stack-sm">
              <div class="form-field">
                <label class="form-label" for="mb-limit">Toplam aylık harcama limiti</label>
                <input class="input" id="mb-limit" type="number" min="0" step="500" value="${budget}">
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Güncelle</button>
            </form>
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="stack view-enter">
        <div class="module-toolbar">
          <div class="tabs" id="finance-tabs">
            <button type="button" class="tab-btn ${tab === "overview" ? "active" : ""}" data-tab="overview">Özet &amp; Grafikler</button>
            <button type="button" class="tab-btn ${tab === "transactions" ? "active" : ""}" data-tab="transactions">Gelir / Gider</button>
            <button type="button" class="tab-btn ${tab === "plans" ? "active" : ""}" data-tab="plans">Ödeme Planları</button>
            <button type="button" class="tab-btn ${tab === "budget" ? "active" : ""}" data-tab="budget">Bütçe</button>
          </div>
          <div class="row-wrap">
            <div class="row" style="background:var(--bg-surface);border:1px solid var(--border-default);border-radius:var(--radius-sm);padding:2px">
              <button type="button" class="icon-btn icon-btn-sm" id="fin-prev-m" aria-label="Önceki ay">${I().svg("chevronLeft")}</button>
              <span style="font-size:12.5px;font-weight:600;padding:0 6px">${UI().esc(S().formatMonthTR(mk))}</span>
              <button type="button" class="icon-btn icon-btn-sm" id="fin-next-m" aria-label="Sonraki ay">${I().svg("chevronRight")}</button>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="fin-quick-tx">${I().svg("plus")} İşlem</button>
            <button type="button" class="btn btn-secondary btn-sm" id="fin-print-btn">${I().svg("printer")} PDF</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll("#finance-tabs [data-tab]").forEach((b) => {
      b.addEventListener("click", () => { viewState.financeTab = b.getAttribute("data-tab"); renderFinance(root); });
    });
    root.querySelector("#fin-prev-m")?.addEventListener("click", () => { viewState.financeMonth = S().shiftMonth(mk, -1); renderFinance(root); });
    root.querySelector("#fin-next-m")?.addEventListener("click", () => { viewState.financeMonth = S().shiftMonth(mk, 1); renderFinance(root); });
    root.querySelector("#fin-quick-tx")?.addEventListener("click", () => openTxModal());
    root.querySelector("#btn-add-tx-tab")?.addEventListener("click", () => openTxModal());
    root.querySelector("#fin-print-btn")?.addEventListener("click", () => UI().printModuleReport("finance"));
    root.querySelector("#btn-add-plan")?.addEventListener("click", openPaymentPlanModal);
    root.querySelector("#btn-edit-budgets")?.addEventListener("click", openBudgetLimitsModal);

    root.querySelector("#fin-search")?.addEventListener("input", (e) => {
      viewState.financeSearch = e.target.value;
      renderFinance(root);
      const inp = root.querySelector("#fin-search");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    root.querySelector("#fin-type-filter")?.addEventListener("change", (e) => { viewState.financeFilterType = e.target.value; renderFinance(root); });

    root.querySelector("#btn-export-csv")?.addEventListener("click", () => {
      const csvRows = sum.transactions.map((t) => ({
        date: t.date,
        type: t.type === "income" ? "Gelir" : "Gider",
        category: S().getCategoryInfo(t.type, t.category).name,
        title: t.title || "",
        account: t.account || "",
        amount: t.amount,
        note: t.note || ""
      }));
      const csv = S().toCSV(csvRows, [
        { key: "date", label: "Tarih" }, { key: "type", label: "Tür" },
        { key: "category", label: "Kategori" }, { key: "title", label: "Açıklama" },
        { key: "account", label: "Hesap" }, { key: "amount", label: "Tutar" }, { key: "note", label: "Not" }
      ]);
      UI().downloadFile(`vitanex-finans-${mk}.csv`, csv, "text/csv;charset=utf-8");
      UI().toast("Finans CSV dosyası indirildi.", "success");
    });

    root.querySelectorAll("[data-edit-tx]").forEach((b) => {
      b.addEventListener("click", () => {
        const tx = S().getState().finance.transactions.find((x) => x.id === b.getAttribute("data-edit-tx"));
        if (tx) openTxModal(tx);
      });
    });

    root.querySelectorAll("[data-del-tx]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-tx");
        UI().confirmDialog({ title: "İşlemi sil", message: "Bu gelir/gider kaydı silinsin mi?", onConfirm: () => {
          S().getState().finance.transactions = S().getState().finance.transactions.filter((x) => x.id !== id);
          S().touchUserChange();
          UI().toast("İşlem silindi.");
        }});
      });
    });

    root.querySelectorAll("[data-pay-plan]").forEach((b) => {
      b.addEventListener("click", () => {
        const s = S().getState();
        const p = s.finance.paymentPlans.find((x) => x.id === b.getAttribute("data-pay-plan"));
        if (!p) return;
        p.paidThisMonth = true;
        p.lastPaidMonth = curMonth;
        if (p.totalInstallments > 0) p.paidInstallments = Math.min(p.totalInstallments, (p.paidInstallments || 0) + 1);
        s.finance.transactions.push({
          id: S().uid("tx"),
          type: "expense",
          category: p.planType || "diger_gider",
          amount: Number(p.amount) || 0,
          date: S().todayISO(),
          title: p.title,
          account: p.account || "Banka Hesabı",
          note: "Ödeme planından işlendi"
        });
        S().touchUserChange();
        UI().toast(`"${p.title}" ödendi olarak giderlere eklendi.`, "success");
      });
    });

    root.querySelectorAll("[data-del-plan]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-plan");
        S().getState().finance.paymentPlans = S().getState().finance.paymentPlans.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Ödeme planı silindi.");
      });
    });

    root.querySelector("#monthly-budget-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      S().getState().goals.monthlyBudget = Number(root.querySelector("#mb-limit").value) || 0;
      S().touchUserChange();
      UI().toast("Aylık bütçe hedefi güncellendi.", "success");
    });

    if (tab === "overview") {
      C().renderGroupedBars(root.querySelector("#finance-6m-chart"), series, { privacy: st.profile.privacy });
      C().renderDonut(root.querySelector("#finance-donut-chart"), sum.breakdown, {
        size: 174, centerLabel: "Toplam", centerValue: st.profile.privacy ? "••••" : S().formatCompactMoney(sum.expense),
        formatValue: (v) => S().formatMoney(v)
      });
    }
  }

  // =========================================================================
  // 5. GÖREVLER MODÜLÜ
  // =========================================================================
  function renderTasks(root) {
    const st = S().getState();
    const stats = S().getTaskStats();
    let list = [...st.tasks];
    if (viewState.taskPriority !== "all") list = list.filter((t) => t.priority === viewState.taskPriority);
    if (viewState.taskSearch.trim()) {
      const q = viewState.taskSearch.toLowerCase();
      list = list.filter((t) => (t.title || "").toLowerCase().includes(q) || (t.desc || "").toLowerCase().includes(q));
    }
    list.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]));

    let bodyHtml = "";
    if (viewState.taskMode === "kanban") {
      const cols = [
        ["pending", "Bekleyen", list.filter((t) => t.status === "pending")],
        ["in_progress", "Devam Eden", list.filter((t) => t.status === "in_progress")],
        ["done", "Tamamlanan", list.filter((t) => t.status === "done")]
      ];
      bodyHtml = `
        <div class="kanban-grid">
          ${cols.map(([key, title, items]) => `
            <div class="kanban-col">
              <div class="kanban-col-head">
                <span class="kanban-col-title">${title}</span>
                <span class="badge">${items.length}</span>
              </div>
              ${items.length === 0 ? `<div class="muted" style="font-size:12px;padding:12px 4px">Bu sütunda görev yok.</div>` : items.map((t) => {
                const pr = S().PRIORITY_LABELS[t.priority] || S().PRIORITY_LABELS.medium;
                return `
                  <article class="task-card">
                    <div class="row-between" style="align-items:flex-start">
                      <span class="badge ${pr.badge}">${pr.label}</span>
                      <span class="muted" style="font-size:11.5px">${UI().esc(S().DOMAIN_LABELS[t.domain] || "Genel")}</span>
                    </div>
                    <div class="task-card-title ${t.status === "done" ? "strikethrough" : ""}">${UI().esc(t.title)}</div>
                    ${t.desc ? `<div class="task-card-desc">${UI().esc(t.desc)}</div>` : ""}
                    <div class="muted tabular" style="font-size:11.5px">${UI().esc(S().formatShortDateTR(t.date))} ${t.time ? "· " + UI().esc(t.time) : ""}</div>
                    <div class="task-card-foot">
                      <select class="select select-sm" data-task-status="${t.id}" style="padding:4px 6px;font-size:11.5px;width:auto">
                        <option value="pending" ${t.status === "pending" ? "selected" : ""}>Bekleyen</option>
                        <option value="in_progress" ${t.status === "in_progress" ? "selected" : ""}>Devam Eden</option>
                        <option value="done" ${t.status === "done" ? "selected" : ""}>Tamamlandı</option>
                      </select>
                      <div class="row" style="gap:2px">
                        <button type="button" class="icon-btn icon-btn-sm" data-edit-task="${t.id}" aria-label="Düzenle">${I().svg("edit")}</button>
                        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-task="${t.id}" aria-label="Sil">${I().svg("trash")}</button>
                      </div>
                    </div>
                  </article>
                `;
              }).join("")}
            </div>
          `).join("")}
        </div>
      `;
    } else {
      const display = viewState.taskMode === "history" ? list.filter((t) => t.status === "done") : list;
      bodyHtml = `
        <div class="card">
          ${display.length === 0
            ? UI().emptyState("checkSquare", "Görev bulunamadı", "Yeni bir görev oluşturarak planlamaya başlayabilirsiniz.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Görev</th><th>Tarih</th><th>Öncelik</th><th>Durum</th><th class="td-right">İşlem</th></tr></thead>
                  <tbody>
                    ${display.map((t) => {
                      const pr = S().PRIORITY_LABELS[t.priority] || S().PRIORITY_LABELS.medium;
                      const stLbl = S().TASK_STATUS_LABELS[t.status] || S().TASK_STATUS_LABELS.pending;
                      return `
                        <tr>
                          <td><strong class="${t.status === "done" ? "strikethrough" : ""}">${UI().esc(t.title)}</strong>${t.desc ? `<div class="muted" style="font-size:11.5px">${UI().esc(t.desc)}</div>` : ""}</td>
                          <td class="tabular">${UI().esc(S().formatDateTR(t.date))} ${t.time ? `<div class="muted" style="font-size:11.5px">${UI().esc(t.time)}</div>` : ""}</td>
                          <td><span class="badge ${pr.badge}">${pr.label}</span></td>
                          <td><span class="badge ${stLbl.badge}">${stLbl.label}</span></td>
                          <td class="td-right">
                            <div class="td-actions">
                              <button type="button" class="btn btn-soft btn-xs" data-cycle-task="${t.id}">${t.status === "done" ? "Geri Al" : "İlerlet"}</button>
                              <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-task="${t.id}" aria-label="Sil">${I().svg("trash")}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;
    }

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="grid grid-4">
          <div class="kpi-card"><span class="kpi-label">Bekleyen</span><div class="kpi-value text-warning">${stats.pending}</div></div>
          <div class="kpi-card"><span class="kpi-label">Devam Eden</span><div class="kpi-value text-info">${stats.inProgress}</div></div>
          <div class="kpi-card"><span class="kpi-label">Tamamlanan</span><div class="kpi-value text-success">${stats.done}</div></div>
          <div class="kpi-card">
            <span class="kpi-label">Tamamlanma Oranı</span>
            <div class="kpi-value">%${stats.rate}</div>
            <div class="progress progress-sm"><div class="progress-fill is-tasks" style="width:${stats.rate}%"></div></div>
          </div>
        </section>

        <div class="module-toolbar">
          <div class="tabs" id="task-mode-tabs">
            <button type="button" class="tab-btn ${viewState.taskMode === "kanban" ? "active" : ""}" data-mode="kanban">Pano</button>
            <button type="button" class="tab-btn ${viewState.taskMode === "list" ? "active" : ""}" data-mode="list">Liste</button>
            <button type="button" class="tab-btn ${viewState.taskMode === "history" ? "active" : ""}" data-mode="history">Görev Geçmişi</button>
          </div>
          <div class="row-wrap">
            <select class="select select-sm" id="task-priority-filter" style="width:auto">
              <option value="all" ${viewState.taskPriority === "all" ? "selected" : ""}>Tüm Öncelikler</option>
              <option value="high" ${viewState.taskPriority === "high" ? "selected" : ""}>Yüksek Öncelik</option>
              <option value="medium" ${viewState.taskPriority === "medium" ? "selected" : ""}>Orta Öncelik</option>
              <option value="low" ${viewState.taskPriority === "low" ? "selected" : ""}>Düşük Öncelik</option>
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-task">${I().svg("plus")} Yeni Görev</button>
            <button type="button" class="btn btn-secondary btn-sm" id="task-print-btn">${I().svg("printer")} PDF</button>
          </div>
        </div>

        <div class="search-wrap" style="max-width:340px">${I().svg("search")}<input class="input input-sm" id="task-search" placeholder="Görev ara..." value="${UI().esc(viewState.taskSearch)}"></div>

        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll("#task-mode-tabs [data-mode]").forEach((b) => {
      b.addEventListener("click", () => { viewState.taskMode = b.getAttribute("data-mode"); renderTasks(root); });
    });
    root.querySelector("#task-priority-filter")?.addEventListener("change", (e) => { viewState.taskPriority = e.target.value; renderTasks(root); });
    root.querySelector("#task-search")?.addEventListener("input", (e) => {
      viewState.taskSearch = e.target.value;
      renderTasks(root);
      const inp = root.querySelector("#task-search");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    root.querySelector("#btn-new-task")?.addEventListener("click", () => openTaskModal());
    root.querySelector("#task-print-btn")?.addEventListener("click", () => UI().printModuleReport("tasks"));

    root.querySelectorAll("[data-task-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const t = S().getState().tasks.find((x) => x.id === sel.getAttribute("data-task-status"));
        if (t) {
          t.status = sel.value;
          t.completedAt = t.status === "done" ? S().todayISO() : null;
          S().touchUserChange();
        }
      });
    });

    root.querySelectorAll("[data-cycle-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = S().getState().tasks.find((x) => x.id === btn.getAttribute("data-cycle-task"));
        if (!t) return;
        const next = { pending: "in_progress", in_progress: "done", done: "pending" }[t.status] || "pending";
        t.status = next;
        t.completedAt = next === "done" ? S().todayISO() : null;
        S().touchUserChange();
      });
    });

    root.querySelectorAll("[data-edit-task]").forEach((b) => {
      b.addEventListener("click", () => {
        const t = S().getState().tasks.find((x) => x.id === b.getAttribute("data-edit-task"));
        if (t) openTaskModal(t);
      });
    });

    root.querySelectorAll("[data-del-task]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-task");
        S().getState().tasks = S().getState().tasks.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Görev silindi.");
      });
    });
  }

  // =========================================================================
  // ORTAK MODALLER (CRUD Formları)
  // =========================================================================
  function openVitalModal() {
    const today = S().todayISO();
    const now = new Date();
    const tm = `${S().pad(now.getHours())}:${S().pad(now.getMinutes())}`;
    UI().openModal({
      title: "Yeni Sağlık Ölçümü",
      subtitle: "Doldurmak istediğiniz alanları girmeniz yeterlidir.",
      html: `
        <form id="vital-form">
          <div class="form-grid">
            <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${today}" required></div>
            <div class="form-field"><label class="form-label">Saat</label><input class="input" name="time" type="time" value="${tm}"></div>
            <div class="form-field"><label class="form-label">Kilo (kg)</label><input class="input" name="weightKg" type="number" step="0.1" placeholder="75.0"></div>
            <div class="form-field"><label class="form-label">SpO₂ (%)</label><input class="input" name="spo2" type="number" min="70" max="100" placeholder="98"></div>
            <div class="form-field"><label class="form-label">Büyük Tansiyon (Sistolik)</label><input class="input" name="systolic" type="number" placeholder="120"></div>
            <div class="form-field"><label class="form-label">Küçük Tansiyon (Diyastolik)</label><input class="input" name="diastolic" type="number" placeholder="80"></div>
            <div class="form-field"><label class="form-label">Nabız (atım/dk)</label><input class="input" name="pulse" type="number" placeholder="70"></div>
            <div class="form-field"><label class="form-label">Uyku Süresi (saat)</label><input class="input" name="sleepHours" type="number" step="0.25" placeholder="7.5"></div>
            <div class="form-field"><label class="form-label">Egzersiz Süresi (dk)</label><input class="input" name="exerciseMin" type="number" placeholder="30"></div>
            <div class="form-field full"><label class="form-label">Not</label><textarea class="textarea" name="note" placeholder="Örn: Sabah aç karnına ölçüldü"></textarea></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#vital-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          S().getState().health.vitals.push({
            id: S().uid("vt"),
            date: fd.get("date") || today,
            time: fd.get("time") || tm,
            weightKg: fd.get("weightKg") ? Number(fd.get("weightKg")) : "",
            systolic: fd.get("systolic") ? Number(fd.get("systolic")) : "",
            diastolic: fd.get("diastolic") ? Number(fd.get("diastolic")) : "",
            pulse: fd.get("pulse") ? Number(fd.get("pulse")) : "",
            spo2: fd.get("spo2") ? Number(fd.get("spo2")) : "",
            sleepHours: fd.get("sleepHours") ? Number(fd.get("sleepHours")) : "",
            exerciseMin: fd.get("exerciseMin") !== "" ? Number(fd.get("exerciseMin")) : "",
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Sağlık ölçümü kaydedildi.", "success");
        });
      }
    });
  }

  function openMedModal() {
    UI().openModal({
      title: "İlaç / Vitamin Ekle",
      html: `
        <form id="med-form">
          <div class="form-grid">
            <div class="form-field full"><label class="form-label">İlaç Adı</label><input class="input" name="name" required placeholder="Örn: D3 Vitamini"></div>
            <div class="form-field"><label class="form-label">Doz</label><input class="input" name="dose" placeholder="Örn: 1000 IU"></div>
            <div class="form-field"><label class="form-label">Sıklık</label><input class="input" name="frequency" value="Günde 1 kez"></div>
            <div class="form-field full"><label class="form-label">Hatırlatma Saatleri (virgülle ayırın)</label><input class="input" name="times" placeholder="09:00, 21:00"></div>
            <div class="form-field full"><label class="form-label">Not</label><textarea class="textarea" name="note" placeholder="Tok karnına alınır..."></textarea></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#med-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const times = String(fd.get("times") || "").split(",").map((x) => x.trim()).filter(Boolean);
          S().getState().health.medications.push({
            id: S().uid("md"),
            name: String(fd.get("name") || "").trim(),
            dose: String(fd.get("dose") || "").trim(),
            frequency: String(fd.get("frequency") || "Günde 1 kez").trim(),
            times,
            active: true,
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("İlaç eklendi.", "success");
        });
      }
    });
  }

  function openApptModal() {
    UI().openModal({
      title: "Doktor Randevusu Ekle",
      html: `
        <form id="appt-form">
          <div class="form-grid">
            <div class="form-field"><label class="form-label">Doktor Adı</label><input class="input" name="doctor" required placeholder="Uzm. Dr. ..."></div>
            <div class="form-field"><label class="form-label">Branş</label><input class="input" name="specialty" placeholder="Dahiliye, Göz..."></div>
            <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${S().addDays(S().todayISO(), 3)}" required></div>
            <div class="form-field"><label class="form-label">Saat</label><input class="input" name="time" type="time" value="10:00"></div>
            <div class="form-field full"><label class="form-label">Hastane / Klinik</label><input class="input" name="hospital" placeholder="Hastane adı"></div>
            <div class="form-field full"><label class="form-label">Not</label><textarea class="textarea" name="note" placeholder="Tahlil sonuçları götürülecek..."></textarea></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#appt-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          S().getState().health.appointments.push({
            id: S().uid("ap"),
            doctor: String(fd.get("doctor") || "").trim(),
            specialty: String(fd.get("specialty") || "").trim(),
            date: fd.get("date"),
            time: fd.get("time") || "",
            hospital: String(fd.get("hospital") || "").trim(),
            status: "planned",
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Randevu eklendi.", "success");
        });
      }
    });
  }

  function openMealModal(defaultDate = S().todayISO()) {
    UI().openModal({
      title: "Öğün Kaydı Ekle",
      html: `
        <form id="meal-form">
          <div class="form-grid">
            <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${defaultDate}" required></div>
            <div class="form-field">
              <label class="form-label">Öğün Türü</label>
              <select class="select" name="mealType">
                <option value="breakfast">Kahvaltı</option>
                <option value="lunch">Öğle Yemeği</option>
                <option value="dinner">Akşam Yemeği</option>
                <option value="snack">Ara Öğün</option>
              </select>
            </div>
            <div class="form-field full"><label class="form-label">Yemek / İçerik</label><input class="input" name="name" required placeholder="Örn: Izgara tavuk ve salata"></div>
            <div class="form-field"><label class="form-label">Kalori (kcal)</label><input class="input" name="calories" type="number" min="0" required placeholder="450"></div>
            <div class="form-field"><label class="form-label">Porsiyon</label><input class="input" name="portion" placeholder="1 porsiyon"></div>
            <div class="form-field full"><label class="form-label">Not</label><textarea class="textarea" name="note"></textarea></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#meal-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          S().getState().nutrition.meals.push({
            id: S().uid("ml"),
            date: fd.get("date"),
            mealType: fd.get("mealType"),
            name: String(fd.get("name") || "").trim(),
            calories: Number(fd.get("calories")) || 0,
            portion: String(fd.get("portion") || "").trim(),
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Öğün kaydedildi.", "success");
        });
      }
    });
  }

  function openMenuDayModal(iso) {
    const cur = (S().getState().nutrition.monthlyMenu || {})[iso] || {};
    UI().openModal({
      title: `${S().formatDateTR(iso)} Menüsü`,
      html: `
        <form id="menu-day-form" class="stack-sm">
          <div class="form-field"><label class="form-label">Kahvaltı</label><input class="input" name="breakfast" value="${UI().esc(cur.breakfast || "")}"></div>
          <div class="form-field"><label class="form-label">Öğle Yemeği</label><input class="input" name="lunch" value="${UI().esc(cur.lunch || "")}"></div>
          <div class="form-field"><label class="form-label">Akşam Yemeği</label><input class="input" name="dinner" value="${UI().esc(cur.dinner || "")}"></div>
          <div class="form-field"><label class="form-label">Ara Öğün</label><input class="input" name="snack" value="${UI().esc(cur.snack || "")}"></div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#menu-day-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const s = S().getState();
          if (!s.nutrition.monthlyMenu) s.nutrition.monthlyMenu = {};
          s.nutrition.monthlyMenu[iso] = {
            breakfast: String(fd.get("breakfast") || "").trim(),
            lunch: String(fd.get("lunch") || "").trim(),
            dinner: String(fd.get("dinner") || "").trim(),
            snack: String(fd.get("snack") || "").trim()
          };
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Günlük menü güncellendi.", "success");
        });
      }
    });
  }

  function openTxModal(existing = null) {
    const type = existing ? existing.type : "expense";
    const renderCats = (t, selected) => (t === "income" ? S().INCOME_CATEGORIES : S().EXPENSE_CATEGORIES)
      .map((c) => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${c.name}</option>`).join("");

    UI().openModal({
      title: existing ? "Finans Kaydını Düzenle" : "Yeni Gelir / Gider Kaydı",
      html: `
        <form id="tx-form">
          <div class="form-grid">
            <div class="form-field">
              <label class="form-label">Tür</label>
              <select class="select" name="type" id="tx-type-sel">
                <option value="expense" ${type === "expense" ? "selected" : ""}>Gider</option>
                <option value="income" ${type === "income" ? "selected" : ""}>Gelir</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Kategori</label>
              <select class="select" name="category" id="tx-cat-sel">${renderCats(type, existing?.category)}</select>
            </div>
            <div class="form-field">
              <label class="form-label">Tutar</label>
              <input class="input" name="amount" type="number" min="0.01" step="any" required value="${existing ? existing.amount : ""}" placeholder="0">
            </div>
            <div class="form-field">
              <label class="form-label">Tarih</label>
              <input class="input" name="date" type="date" required value="${existing ? existing.date : S().todayISO()}">
            </div>
            <div class="form-field full">
              <label class="form-label">Açıklama</label>
              <input class="input" name="title" required value="${UI().esc(existing?.title || "")}" placeholder="Örn: Market alışverişi">
            </div>
            <div class="form-field">
              <label class="form-label">Hesap / Ödeme Yöntemi</label>
              <input class="input" name="account" value="${UI().esc(existing?.account || "Banka Hesabı")}">
            </div>
            <div class="form-field">
              <label class="form-label">Not</label>
              <input class="input" name="note" value="${UI().esc(existing?.note || "")}">
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">${existing ? "Güncelle" : "Kaydet"}</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        const typeSel = b.querySelector("#tx-type-sel");
        const catSel = b.querySelector("#tx-cat-sel");
        typeSel.addEventListener("change", () => { catSel.innerHTML = renderCats(typeSel.value, ""); });
        b.querySelector("#tx-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            id: existing ? existing.id : S().uid("tx"),
            type: fd.get("type"),
            category: fd.get("category"),
            amount: Number(fd.get("amount")) || 0,
            date: fd.get("date"),
            title: String(fd.get("title") || "").trim(),
            account: String(fd.get("account") || "").trim(),
            note: String(fd.get("note") || "").trim()
          };
          const list = S().getState().finance.transactions;
          if (existing) {
            const idx = list.findIndex((x) => x.id === existing.id);
            if (idx >= 0) list[idx] = payload;
          } else {
            list.push(payload);
          }
          S().touchUserChange();
          UI().closeModal();
          UI().toast(existing ? "İşlem güncellendi." : "İşlem kaydedildi.", "success");
        });
      }
    });
  }

  function openPaymentPlanModal() {
    UI().openModal({
      title: "Yeni Ödeme Planı",
      html: `
        <form id="plan-form">
          <div class="form-grid">
            <div class="form-field full"><label class="form-label">Başlık</label><input class="input" name="title" required placeholder="Örn: Konut Kredisi"></div>
            <div class="form-field">
              <label class="form-label">Ödeme Türü</label>
              <select class="select" name="planType">
                ${Object.entries(S().PAYMENT_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}
              </select>
            </div>
            <div class="form-field"><label class="form-label">Tutar</label><input class="input" name="amount" type="number" min="0" step="any" required></div>
            <div class="form-field"><label class="form-label">Son Ödeme Tarihi</label><input class="input" name="dueDate" type="date" value="${S().addDays(S().todayISO(), 5)}" required></div>
            <div class="form-field"><label class="form-label">Banka / Hesap</label><input class="input" name="account" value="Banka Hesabı"></div>
            <div class="form-field"><label class="form-label">Toplam Taksit (ops.)</label><input class="input" name="totalInstallments" type="number" min="0" value="0"></div>
            <div class="form-field"><label class="form-label">Ödenen Taksit</label><input class="input" name="paidInstallments" type="number" min="0" value="0"></div>
            <div class="form-field full"><label class="form-label">Not</label><input class="input" name="note"></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#plan-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          S().getState().finance.paymentPlans.push({
            id: S().uid("pp"),
            title: String(fd.get("title") || "").trim(),
            planType: fd.get("planType"),
            amount: Number(fd.get("amount")) || 0,
            dueDate: fd.get("dueDate"),
            account: String(fd.get("account") || "").trim(),
            totalInstallments: Number(fd.get("totalInstallments")) || 0,
            paidInstallments: Number(fd.get("paidInstallments")) || 0,
            paidThisMonth: false,
            lastPaidMonth: "",
            recurring: true,
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Ödeme planı eklendi.", "success");
        });
      }
    });
  }

  function openBudgetLimitsModal() {
    const cur = S().getState().finance.categoryBudgets || {};
    UI().openModal({
      title: "Kategori Bütçe Limitleri",
      subtitle: "0 bırakılan kategorilerde limit uyarısı gösterilmez.",
      html: `
        <form id="budget-limits-form">
          <div class="form-grid">
            ${S().EXPENSE_CATEGORIES.map((c) => `
              <div class="form-field">
                <label class="form-label">${UI().esc(c.name)}</label>
                <input class="input input-sm" name="cat_${c.id}" type="number" min="0" step="100" value="${cur[c.id] || 0}">
              </div>
            `).join("")}
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Kaydet</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#budget-limits-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const next = {};
          S().EXPENSE_CATEGORIES.forEach((c) => {
            const v = Number(fd.get("cat_" + c.id)) || 0;
            if (v > 0) next[c.id] = v;
          });
          S().getState().finance.categoryBudgets = next;
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Kategori limitleri kaydedildi.", "success");
        });
      }
    });
  }

  function openTaskModal(existing = null) {
    UI().openModal({
      title: existing ? "Görevi Düzenle" : "Yeni Görev Oluştur",
      html: `
        <form id="task-form">
          <div class="form-grid">
            <div class="form-field full"><label class="form-label">Görev Başlığı</label><input class="input" name="title" required value="${UI().esc(existing?.title || "")}" placeholder="Örn: Fatura ödemesini yap"></div>
            <div class="form-field full"><label class="form-label">Açıklama</label><textarea class="textarea" name="desc">${UI().esc(existing?.desc || "")}</textarea></div>
            <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${existing ? existing.date : S().todayISO()}" required></div>
            <div class="form-field"><label class="form-label">Saat</label><input class="input" name="time" type="time" value="${UI().esc(existing?.time || "")}"></div>
            <div class="form-field">
              <label class="form-label">Öncelik</label>
              <select class="select" name="priority">
                <option value="low" ${existing?.priority === "low" ? "selected" : ""}>Düşük</option>
                <option value="medium" ${!existing || existing?.priority === "medium" ? "selected" : ""}>Orta</option>
                <option value="high" ${existing?.priority === "high" ? "selected" : ""}>Yüksek</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Durum</label>
              <select class="select" name="status">
                <option value="pending" ${!existing || existing?.status === "pending" ? "selected" : ""}>Bekleyen</option>
                <option value="in_progress" ${existing?.status === "in_progress" ? "selected" : ""}>Devam Eden</option>
                <option value="done" ${existing?.status === "done" ? "selected" : ""}>Tamamlanan</option>
              </select>
            </div>
            <div class="form-field full">
              <label class="form-label">Yaşam Alanı</label>
              <select class="select" name="domain">
                ${Object.entries(S().DOMAIN_LABELS).map(([k, v]) => `<option value="${k}" ${existing?.domain === k ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-close>Vazgeç</button>
            <button type="submit" class="btn btn-primary">${existing ? "Güncelle" : "Oluştur"}</button>
          </div>
        </form>
      `,
      onMount: (b) => {
        b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
        b.querySelector("#task-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const status = fd.get("status");
          const payload = {
            id: existing ? existing.id : S().uid("tk"),
            title: String(fd.get("title") || "").trim(),
            desc: String(fd.get("desc") || "").trim(),
            date: fd.get("date"),
            time: fd.get("time") || "",
            priority: fd.get("priority"),
            status,
            domain: fd.get("domain"),
            completedAt: status === "done" ? S().todayISO() : null
          };
          const list = S().getState().tasks;
          if (existing) {
            const idx = list.findIndex((x) => x.id === existing.id);
            if (idx >= 0) list[idx] = payload;
          } else {
            list.push(payload);
          }
          S().touchUserChange();
          UI().closeModal();
          UI().toast(existing ? "Görev güncellendi." : "Görev oluşturuldu.", "success");
        });
      }
    });
  }

  global.VXViewsCore = {
    renderHome,
    renderHealth,
    renderNutrition,
    renderFinance,
    renderTasks,
    openVitalModal,
    openMealModal,
    openTxModal,
    openTaskModal
  };
})(window);
