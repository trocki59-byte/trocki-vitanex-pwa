/* ==========================================================================
   TROÇKİ VİTANEX v1.7 — Yaşam Alanları, Raporlar ve Ayarlar Görünümleri
   Yürüyüş · Eğitim · Kişisel Gelişim · Sosyal Yaşam · İş ve Kariyer · Raporlar · Ayarlar
   ========================================================================== */

(function (global) {
  "use strict";

  const S = () => global.VXStore;
  const UI = () => global.VXUI;
  const I = () => global.VXIcons;
  const C = () => global.VXCharts;

  let activeReport = "overview";

  function setReportType(type) {
    activeReport = type || "overview";
  }

  // =========================================================================
  // 6. YÜRÜYÜŞ MODÜLÜ
  // =========================================================================
  function renderWalking(root) {
    const st = S().getState();
    const walk = S().getWalkingStats(S().todayISO());
    const sorted = [...st.walking].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="grid grid-4">
          <div class="kpi-card">
            <span class="kpi-label">Bugünkü Adım</span>
            <div class="kpi-value">${walk.todaySteps.toLocaleString("tr-TR")}</div>
            <div class="progress progress-sm"><div class="progress-fill is-walking" style="width:${walk.pct}%"></div></div>
            <span class="kpi-meta">Hedef: ${walk.target.toLocaleString("tr-TR")} (%${walk.pct})</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">7 Günlük Ortalama</span>
            <div class="kpi-value">${walk.avgSteps.toLocaleString("tr-TR")}</div>
            <span class="kpi-meta">adım / gün</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Toplam Mesafe</span>
            <div class="kpi-value">${walk.totalKm} km</div>
            <span class="kpi-meta">Tüm kayıtlar</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Kayıt Sayısı</span>
            <div class="kpi-value">${sorted.length}</div>
            <span class="kpi-meta">Yürüyüş oturumu</span>
          </div>
        </section>

        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Son 7 Günlük Adım Grafiği</h3>
                <p class="card-sub">Kesik çizgi günlük adım hedefinizi gösterir</p>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-add-walk">${I().svg("plus")} Yürüyüş Ekle</button>
            </div>
            <div class="chart-box" id="walking-chart"></div>
          </div>

          <div class="card card-compact">
            <h3 class="card-title" style="margin-bottom:10px">Günlük Adım Hedefi</h3>
            <form id="walk-goal-form" class="stack-sm">
              <div class="form-field">
                <label class="form-label" for="wg-steps">Hedef adım sayısı</label>
                <input class="input" id="wg-steps" type="number" min="1000" step="500" value="${walk.target}">
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Hedefi Kaydet</button>
            </form>
          </div>
        </section>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Yürüyüş Geçmişi</h3>
              <p class="card-sub">Rota, mesafe ve kalori kayıtları</p>
            </div>
          </div>
          ${sorted.length === 0
            ? UI().emptyState("footprints", "Henüz yürüyüş kaydı yok", "Günlük adımlarınızı ve rotalarınızı kaydederek ilerlemenizi takip edin.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Tarih</th><th>Rota / Not</th><th class="td-right">Adım</th><th class="td-right">Mesafe</th><th class="td-right">Süre</th><th class="td-right">Kalori</th><th class="td-right">Sil</th></tr></thead>
                  <tbody>
                    ${sorted.map((w) => `
                      <tr>
                        <td class="tabular"><strong>${UI().esc(S().formatDateTR(w.date))}</strong></td>
                        <td>${UI().esc(w.route || "—")}${w.note ? `<div class="muted" style="font-size:11.5px">${UI().esc(w.note)}</div>` : ""}</td>
                        <td class="td-right tabular"><strong>${Number(w.steps || 0).toLocaleString("tr-TR")}</strong></td>
                        <td class="td-right tabular">${w.distanceKm || 0} km</td>
                        <td class="td-right tabular">${w.durationMin || 0} dk</td>
                        <td class="td-right tabular">${w.calories || 0} kcal</td>
                        <td class="td-right"><button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-walk="${w.id}" aria-label="Sil">${I().svg("trash")}</button></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      </div>
    `;

    C().renderSimpleBars(root.querySelector("#walking-chart"), walk.weekly.map((x) => ({ label: x.label, value: x.steps })), { target: walk.target, unit: "adım", color: "var(--domain-walking)" });
    root.querySelector("#btn-add-walk")?.addEventListener("click", openWalkModal);
    root.querySelector("#walk-goal-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      S().getState().goals.steps = Number(root.querySelector("#wg-steps").value) || 8000;
      S().touchUserChange();
      UI().toast("Adım hedefi güncellendi.", "success");
    });
    root.querySelectorAll("[data-del-walk]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-walk");
        S().getState().walking = S().getState().walking.filter((x) => x.id !== id);
        S().touchUserChange();
        UI().toast("Yürüyüş kaydı silindi.");
      });
    });
  }

  function openWalkModal() {
    UI().openModal({
      title: "Yürüyüş Kaydı Ekle",
      html: `
        <form id="walk-form">
          <div class="form-grid">
            <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${S().todayISO()}" required></div>
            <div class="form-field"><label class="form-label">Adım Sayısı</label><input class="input" name="steps" type="number" min="0" required placeholder="8000"></div>
            <div class="form-field"><label class="form-label">Mesafe (km)</label><input class="input" name="distanceKm" type="number" step="0.1" placeholder="6.0"></div>
            <div class="form-field"><label class="form-label">Süre (dk)</label><input class="input" name="durationMin" type="number" placeholder="55"></div>
            <div class="form-field"><label class="form-label">Tahmini Kalori (kcal)</label><input class="input" name="calories" type="number" placeholder="280"></div>
            <div class="form-field"><label class="form-label">Rota</label><input class="input" name="route" placeholder="Sahil yolu, park..."></div>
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
        b.querySelector("#walk-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const steps = Number(fd.get("steps")) || 0;
          const dist = fd.get("distanceKm") ? Number(fd.get("distanceKm")) : Number((steps * 0.00075).toFixed(1));
          const cal = fd.get("calories") ? Number(fd.get("calories")) : Math.round(steps * 0.04);
          S().getState().walking.push({
            id: S().uid("wk"),
            date: fd.get("date"),
            steps,
            distanceKm: dist,
            durationMin: Number(fd.get("durationMin")) || Math.round(steps / 115),
            calories: cal,
            route: String(fd.get("route") || "").trim(),
            note: String(fd.get("note") || "").trim()
          });
          S().touchUserChange();
          UI().closeModal();
          UI().toast("Yürüyüş kaydı eklendi.", "success");
        });
      }
    });
  }

  // =========================================================================
  // 7. EĞİTİM MODÜLÜ
  // =========================================================================
  function renderEducation(root) {
    const items = S().getState().education;
    const totalDone = items.reduce((s, x) => s + (Number(x.completedHours) || 0), 0);
    const totalTarget = items.reduce((s, x) => s + (Number(x.targetHours) || 0), 0);
    const activeCount = items.filter((x) => x.status === "active").length;
    const doneCount = items.filter((x) => x.status === "completed").length;
    const typeLbl = { course: "Kurs", book: "Ders / Kitap", exam: "Sınav", skill: "Yetkinlik" };

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="grid grid-3">
          <div class="kpi-card"><span class="kpi-label">Aktif Eğitim</span><div class="kpi-value">${activeCount}</div></div>
          <div class="kpi-card"><span class="kpi-label">Tamamlanan</span><div class="kpi-value text-success">${doneCount}</div></div>
          <div class="kpi-card">
            <span class="kpi-label">Toplam Çalışma</span>
            <div class="kpi-value">${totalDone} / ${totalTarget} sa</div>
            <div class="progress progress-sm"><div class="progress-fill is-education" style="width:${totalTarget > 0 ? Math.min(100, Math.round((totalDone / totalTarget) * 100)) : 0}%"></div></div>
          </div>
        </section>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Eğitim Planları &amp; Çalışma Takibi</h3>
              <p class="card-sub">Hızlı butonlarla çalışma saatinizi artırabilirsiniz</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-edu">${I().svg("plus")} Eğitim Ekle</button>
          </div>
          ${items.length === 0
            ? UI().emptyState("bookOpen", "Eğitim kaydı yok", "Kurs, sınav veya yeni bir beceri hedefi ekleyebilirsiniz.")
            : `<div class="stack-sm">
                ${items.map((ed) => {
                  const pct = ed.targetHours > 0 ? Math.min(100, Math.round(((ed.completedHours || 0) / ed.targetHours) * 100)) : 0;
                  return `
                    <div class="card card-compact" style="box-shadow:none">
                      <div class="row-between" style="flex-wrap:wrap;gap:10px;margin-bottom:8px">
                        <div>
                          <div class="row" style="gap:8px;flex-wrap:wrap">
                            <strong>${UI().esc(ed.title)}</strong>
                            <span class="badge">${typeLbl[ed.type] || "Kurs"}</span>
                            <span class="badge ${ed.status === "completed" ? "badge-success" : "badge-info"}">${ed.status === "completed" ? "Tamamlandı" : ed.status === "planned" ? "Planlandı" : "Devam Ediyor"}</span>
                          </div>
                          <div class="muted" style="font-size:12px;margin-top:2px">${UI().esc(ed.note || "")} ${ed.deadline ? "· Hedef tarih: " + UI().esc(S().formatDateTR(ed.deadline)) : ""}</div>
                        </div>
                        <div class="row-wrap">
                          <button type="button" class="btn btn-soft btn-xs" data-edu-add="${ed.id}:0.5">+30 dk</button>
                          <button type="button" class="btn btn-soft btn-xs" data-edu-add="${ed.id}:1">+1 sa</button>
                          <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-edu="${ed.id}" aria-label="Sil">${I().svg("trash")}</button>
                        </div>
                      </div>
                      <div class="row-between" style="font-size:12px;margin-bottom:4px">
                        <span class="muted">İlerleme</span>
                        <strong class="tabular">${ed.completedHours || 0} / ${ed.targetHours || 0} sa (%${pct})</strong>
                      </div>
                      <div class="progress progress-sm"><div class="progress-fill ${pct >= 100 ? "is-success" : "is-education"}" style="width:${pct}%"></div></div>
                    </div>
                  `;
                }).join("")}
              </div>`
          }
        </div>
      </div>
    `;

    root.querySelector("#btn-add-edu")?.addEventListener("click", () => {
      UI().openModal({
        title: "Yeni Eğitim / Kurs",
        html: `
          <form id="edu-form">
            <div class="form-grid">
              <div class="form-field full"><label class="form-label">Başlık</label><input class="input" name="title" required placeholder="Örn: İngilizce B2 Konuşma"></div>
              <div class="form-field">
                <label class="form-label">Tür</label>
                <select class="select" name="type">
                  <option value="course">Kurs</option><option value="exam">Sınav</option><option value="skill">Yetkinlik</option><option value="book">Ders / Kitap</option>
                </select>
              </div>
              <div class="form-field"><label class="form-label">Hedef Süre (saat)</label><input class="input" name="targetHours" type="number" min="1" value="20" required></div>
              <div class="form-field"><label class="form-label">Tamamlanan (saat)</label><input class="input" name="completedHours" type="number" min="0" step="0.5" value="0"></div>
              <div class="form-field"><label class="form-label">Hedef Tarih</label><input class="input" name="deadline" type="date" value="${S().addDays(S().todayISO(), 30)}"></div>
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
          b.querySelector("#edu-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const th = Number(fd.get("targetHours")) || 20;
            const ch = Number(fd.get("completedHours")) || 0;
            S().getState().education.push({
              id: S().uid("ed"),
              title: String(fd.get("title") || "").trim(),
              type: fd.get("type"),
              status: ch >= th ? "completed" : "active",
              targetHours: th,
              completedHours: ch,
              deadline: fd.get("deadline") || "",
              note: String(fd.get("note") || "").trim()
            });
            S().touchUserChange();
            UI().closeModal();
            UI().toast("Eğitim kaydı eklendi.", "success");
          });
        }
      });
    });

    root.querySelectorAll("[data-edu-add]").forEach((b) => {
      b.addEventListener("click", () => {
        const [id, hrs] = b.getAttribute("data-edu-add").split(":");
        const ed = S().getState().education.find((x) => x.id === id);
        if (!ed) return;
        ed.completedHours = Number(((Number(ed.completedHours) || 0) + Number(hrs)).toFixed(1));
        if (ed.completedHours >= ed.targetHours) ed.status = "completed";
        S().touchUserChange();
        UI().toast(`+${hrs} saat çalışma eklendi.`, "success");
      });
    });

    root.querySelectorAll("[data-del-edu]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-edu");
        S().getState().education = S().getState().education.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });
  }

  // =========================================================================
  // 8. KİŞİSEL GELİŞİM MODÜLÜ
  // =========================================================================
  function renderGrowth(root) {
    const g = S().getState().growth;
    const last7 = S().getLastNDates(7);
    const today = S().todayISO();
    const moods = ["Harika", "İyi", "Dengeli", "Yorgun", "Stresli"];

    root.innerHTML = `
      <div class="stack view-enter">
        <!-- Alışkanlık Zinciri -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Günlük Alışkanlık Zinciri</h3>
              <p class="card-sub">Son 7 günü tek dokunuşla işaretleyin</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-habit">${I().svg("plus")} Alışkanlık</button>
          </div>
          ${g.habits.length === 0
            ? UI().emptyState("sprout", "Alışkanlık yok", "Günlük takip etmek istediğiniz alışkanlıkları ekleyin.")
            : `<div class="table-wrap">
                <div style="min-width:500px">
                  <div class="habit-row" style="padding-bottom:6px">
                    <span class="habit-head" style="text-align:left">Alışkanlık</span>
                    ${last7.map((d) => `<span class="habit-head">${S().getDayShortLabel(d)}<br>${d.slice(8)}</span>`).join("")}
                    <span class="habit-head">Seri</span>
                  </div>
                  ${g.habits.map((h) => `
                    <div class="habit-row">
                      <div style="min-width:0">
                        <div style="font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${UI().esc(h.name)}</div>
                        <div class="muted" style="font-size:11.5px">${UI().esc(h.targetNote || "")}</div>
                      </div>
                      ${last7.map((d) => {
                        const done = Boolean(h.checks && h.checks[d]);
                        return `<button type="button" class="habit-cell ${done ? "done" : ""} ${d === today ? "today" : ""}" data-toggle-habit="${h.id}|${d}" aria-label="${UI().esc(h.name)} ${d}">${I().svg("check")}</button>`;
                      }).join("")}
                      <div class="row" style="justify-content:flex-end;gap:4px">
                        <span class="badge badge-accent tabular">${S().getHabitStreak(h)}g</span>
                        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-habit="${h.id}" aria-label="Sil">${I().svg("trash")}</button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>`
          }
        </div>

        <section class="grid grid-2">
          <!-- Kitap Okuma -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Kitap Okuma Takibi</h3>
                <p class="card-sub">${g.books.filter((b) => b.status === "done").length} kitap tamamlandı</p>
              </div>
              <button type="button" class="btn btn-soft btn-xs" id="btn-add-book">${I().svg("plus")} Kitap Ekle</button>
            </div>
            ${g.books.length === 0
              ? UI().emptyState("bookOpen", "Kitap listeniz boş", "Okuduğunuz veya planladığınız kitapları ekleyin.")
              : `<div class="stack-sm">
                  ${g.books.map((bk) => {
                    const pct = bk.totalPages > 0 ? Math.min(100, Math.round((bk.currentPage / bk.totalPages) * 100)) : 0;
                    return `
                      <div style="padding:10px 0;border-bottom:1px solid var(--border-subtle)">
                        <div class="row-between" style="margin-bottom:5px">
                          <div><strong>${UI().esc(bk.title)}</strong><div class="muted" style="font-size:12px">${UI().esc(bk.author || "")}</div></div>
                          <div class="row" style="gap:4px">
                            <button type="button" class="btn btn-ghost btn-xs" data-book-plus="${bk.id}">+20 syf</button>
                            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-book="${bk.id}" aria-label="Sil">${I().svg("trash")}</button>
                          </div>
                        </div>
                        <div class="progress progress-sm"><div class="progress-fill ${pct >= 100 ? "is-success" : "is-growth"}" style="width:${pct}%"></div></div>
                        <div class="muted tabular" style="font-size:11.5px;margin-top:3px">${bk.currentPage}/${bk.totalPages} sayfa (%${pct})</div>
                      </div>
                    `;
                  }).join("")}
                </div>`
            }
          </div>

          <!-- Günlük Yansıtma -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Günlük Yansıtma &amp; Ruh Hali</h3>
                <p class="card-sub">Kendine kısa bir not bırak</p>
              </div>
            </div>
            <form id="journal-form" class="stack-sm" style="margin-bottom:14px">
              <div class="mood-row" id="mood-selector">
                ${moods.map((m, idx) => `<button type="button" class="mood-btn ${idx === 1 ? "active" : ""}" data-mood="${m}">${m}</button>`).join("")}
              </div>
              <input type="hidden" name="mood" id="journal-mood-input" value="İyi">
              <textarea class="textarea" name="note" required placeholder="Bugün neler iyi gitti? Neye şükrediyorsun?"></textarea>
              <button type="submit" class="btn btn-primary btn-sm">Günlüğe Kaydet</button>
            </form>
            <div class="list">
              ${g.journals.slice(0, 4).map((j) => `
                <div class="list-item">
                  <div class="list-item-body">
                    <div class="row-between" style="margin-bottom:2px">
                      <strong style="font-size:12.5px">${UI().esc(S().formatDateTR(j.date))}</strong>
                      <span class="badge">${UI().esc(j.mood)}</span>
                    </div>
                    <div class="secondary" style="font-size:12.5px">${UI().esc(j.note)}</div>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </section>
      </div>
    `;

    root.querySelectorAll("[data-toggle-habit]").forEach((b) => {
      b.addEventListener("click", () => {
        const [hid, date] = b.getAttribute("data-toggle-habit").split("|");
        const h = S().getState().growth.habits.find((x) => x.id === hid);
        if (!h) return;
        if (!h.checks) h.checks = {};
        h.checks[date] = !h.checks[date];
        S().touchUserChange();
      });
    });

    root.querySelectorAll("[data-del-habit]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-habit");
        S().getState().growth.habits = S().getState().growth.habits.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });

    root.querySelector("#btn-add-habit")?.addEventListener("click", () => {
      UI().openModal({
        title: "Yeni Alışkanlık",
        html: `
          <form id="habit-form" class="stack-sm">
            <div class="form-field"><label class="form-label">Alışkanlık Adı</label><input class="input" name="name" required placeholder="Örn: Sabah 10 dk esneme"></div>
            <div class="form-field"><label class="form-label">Hedef Notu</label><input class="input" name="targetNote" placeholder="Her gün"></div>
            <div class="form-actions"><button type="button" class="btn btn-secondary" data-close>Vazgeç</button><button type="submit" class="btn btn-primary">Ekle</button></div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#habit-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            S().getState().growth.habits.push({ id: S().uid("hb"), name: String(fd.get("name")).trim(), targetNote: String(fd.get("targetNote") || "").trim(), checks: {} });
            S().touchUserChange();
            UI().closeModal();
          });
        }
      });
    });

    root.querySelector("#btn-add-book")?.addEventListener("click", () => {
      UI().openModal({
        title: "Kitap Ekle",
        html: `
          <form id="book-form">
            <div class="form-grid">
              <div class="form-field full"><label class="form-label">Kitap Adı</label><input class="input" name="title" required></div>
              <div class="form-field full"><label class="form-label">Yazar</label><input class="input" name="author"></div>
              <div class="form-field"><label class="form-label">Toplam Sayfa</label><input class="input" name="totalPages" type="number" min="1" value="250" required></div>
              <div class="form-field"><label class="form-label">Kalınan Sayfa</label><input class="input" name="currentPage" type="number" min="0" value="0"></div>
            </div>
            <div class="form-actions"><button type="button" class="btn btn-secondary" data-close>Vazgeç</button><button type="submit" class="btn btn-primary">Kaydet</button></div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#book-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const tot = Number(fd.get("totalPages")) || 200;
            const cur = Number(fd.get("currentPage")) || 0;
            S().getState().growth.books.push({ id: S().uid("bk"), title: String(fd.get("title")).trim(), author: String(fd.get("author") || "").trim(), totalPages: tot, currentPage: cur, status: cur >= tot ? "done" : cur > 0 ? "reading" : "planned" });
            S().touchUserChange();
            UI().closeModal();
          });
        }
      });
    });

    root.querySelectorAll("[data-book-plus]").forEach((b) => {
      b.addEventListener("click", () => {
        const bk = S().getState().growth.books.find((x) => x.id === b.getAttribute("data-book-plus"));
        if (!bk) return;
        bk.currentPage = Math.min(bk.totalPages, (Number(bk.currentPage) || 0) + 20);
        if (bk.currentPage >= bk.totalPages) bk.status = "done";
        S().touchUserChange();
      });
    });

    root.querySelectorAll("[data-del-book]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-book");
        S().getState().growth.books = S().getState().growth.books.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });

    root.querySelectorAll("#mood-selector .mood-btn").forEach((b) => {
      b.addEventListener("click", () => {
        root.querySelectorAll("#mood-selector .mood-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        root.querySelector("#journal-mood-input").value = b.getAttribute("data-mood");
      });
    });

    root.querySelector("#journal-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S().getState().growth.journals.unshift({ id: S().uid("jr"), date: today, mood: fd.get("mood"), note: String(fd.get("note") || "").trim() });
      S().touchUserChange();
      UI().toast("Günlük notu kaydedildi.", "success");
    });
  }

  // =========================================================================
  // 9. SOSYAL YAŞAM MODÜLÜ
  // =========================================================================
  function renderSocial(root) {
    const items = [...S().getState().social].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const today = S().todayISO();

    root.innerHTML = `
      <div class="stack view-enter">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Sosyal Etkinlikler &amp; Özel Günler</h3>
              <p class="card-sub">Aile buluşmaları, arkadaşlar, doğum günleri ve etkinlikler</p>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-add-social">${I().svg("plus")} Plan Ekle</button>
          </div>
          ${items.length === 0
            ? UI().emptyState("users", "Sosyal plan yok", "Yaklaşan buluşma veya özel günleri ekleyerek hatırlatmaları açabilirsiniz.")
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Tarih</th><th>Etkinlik / Kişi</th><th>Kategori</th><th>Konum</th><th>Zaman</th><th class="td-right">Sil</th></tr></thead>
                  <tbody>
                    ${items.map((ev) => {
                      const d = ev.date ? S().diffDays(ev.date, today) : null;
                      const timeTag = d === null ? "—" : d < 0 ? `${Math.abs(d)}g geçti` : d === 0 ? "Bugün" : d === 1 ? "Yarın" : `${d} gün kaldı`;
                      return `
                        <tr>
                          <td class="tabular"><strong>${UI().esc(S().formatDateTR(ev.date))}</strong><div class="muted" style="font-size:11.5px">${UI().esc(ev.time || "")}</div></td>
                          <td><strong>${UI().esc(ev.title)}</strong><div class="muted" style="font-size:11.5px">${UI().esc(ev.person || "")}${ev.note ? " · " + UI().esc(ev.note) : ""}</div></td>
                          <td><span class="badge">${S().SOCIAL_CATEGORIES[ev.category] || "Etkinlik"}</span></td>
                          <td>${UI().esc(ev.location || "—")}</td>
                          <td><span class="badge ${d !== null && d >= 0 && d <= 3 ? "badge-warning" : ""}">${timeTag}</span></td>
                          <td class="td-right"><button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-soc="${ev.id}" aria-label="Sil">${I().svg("trash")}</button></td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      </div>
    `;

    root.querySelector("#btn-add-social")?.addEventListener("click", () => {
      UI().openModal({
        title: "Sosyal Plan / Özel Gün",
        html: `
          <form id="soc-form">
            <div class="form-grid">
              <div class="form-field full"><label class="form-label">Başlık</label><input class="input" name="title" required placeholder="Örn: Aile yemeği"></div>
              <div class="form-field"><label class="form-label">Kişi / Grup</label><input class="input" name="person"></div>
              <div class="form-field">
                <label class="form-label">Kategori</label>
                <select class="select" name="category">
                  <option value="aile">Aile</option><option value="arkadas">Arkadaş</option><option value="etkinlik">Etkinlik</option><option value="ozel_gun">Özel Gün</option>
                </select>
              </div>
              <div class="form-field"><label class="form-label">Tarih</label><input class="input" name="date" type="date" value="${S().addDays(today, 3)}" required></div>
              <div class="form-field"><label class="form-label">Saat</label><input class="input" name="time" type="time" value="19:00"></div>
              <div class="form-field full"><label class="form-label">Konum</label><input class="input" name="location"></div>
              <div class="form-field full"><label class="form-label">Not</label><input class="input" name="note"></div>
            </div>
            <div class="form-actions"><button type="button" class="btn btn-secondary" data-close>Vazgeç</button><button type="submit" class="btn btn-primary">Kaydet</button></div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#soc-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            S().getState().social.push({
              id: S().uid("sc"),
              title: String(fd.get("title")).trim(),
              person: String(fd.get("person") || "").trim(),
              category: fd.get("category"),
              date: fd.get("date"),
              time: fd.get("time") || "",
              location: String(fd.get("location") || "").trim(),
              note: String(fd.get("note") || "").trim()
            });
            S().touchUserChange();
            UI().closeModal();
            UI().toast("Sosyal plan eklendi.", "success");
          });
        }
      });
    });

    root.querySelectorAll("[data-del-soc]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-soc");
        S().getState().social = S().getState().social.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });
  }

  // =========================================================================
  // 10. İŞ VE KARİYER MODÜLÜ
  // =========================================================================
  function renderCareer(root) {
    const c = S().getState().career;
    const totalMin = c.logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const kindLbl = { calisma: "Odak Çalışma", toplanti: "Toplantı", basari: "Başarı" };

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="grid grid-3">
          <div class="kpi-card"><span class="kpi-label">Aktif Projeler</span><div class="kpi-value">${c.projects.filter((p) => p.status === "active").length}</div></div>
          <div class="kpi-card"><span class="kpi-label">Tamamlanan Projeler</span><div class="kpi-value text-success">${c.projects.filter((p) => p.status === "done").length}</div></div>
          <div class="kpi-card"><span class="kpi-label">Toplam Odak Süresi</span><div class="kpi-value">${Math.floor(totalMin / 60)} sa ${totalMin % 60} dk</div></div>
        </section>

        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Projeler &amp; Kariyer Hedefleri</h3>
                <p class="card-sub">İlerleme yüzdesini güncelleyebilirsiniz</p>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-add-proj">${I().svg("plus")} Proje Ekle</button>
            </div>
            ${c.projects.length === 0
              ? UI().emptyState("briefcase", "Proje yok", "Aktif iş veya kariyer hedeflerinizi ekleyin.")
              : `<div class="stack-sm">
                  ${c.projects.map((p) => `
                    <div class="card card-compact" style="box-shadow:none">
                      <div class="row-between" style="margin-bottom:6px;gap:8px">
                        <div>
                          <strong>${UI().esc(p.title)}</strong>
                          <div class="muted" style="font-size:12px">${UI().esc(p.note || "")}${p.deadline ? " · Bitiş: " + S().formatDateTR(p.deadline) : ""}</div>
                        </div>
                        <div class="row" style="gap:4px">
                          <span class="badge ${p.status === "done" ? "badge-success" : "badge-info"}">${p.progress}%</span>
                          <button type="button" class="btn btn-soft btn-xs" data-proj-inc="${p.id}">+10%</button>
                          <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-proj="${p.id}" aria-label="Sil">${I().svg("trash")}</button>
                        </div>
                      </div>
                      <div class="progress progress-sm"><div class="progress-fill ${p.progress >= 100 ? "is-success" : "is-career"}" style="width:${p.progress}%"></div></div>
                    </div>
                  `).join("")}
                </div>`
            }
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Çalışma &amp; Başarı Günlüğü</h3>
                <p class="card-sub">Toplantılar, odak blokları ve kazanımlar</p>
              </div>
              <button type="button" class="btn btn-soft btn-xs" id="btn-add-clog">${I().svg("plus")} Kayıt</button>
            </div>
            ${c.logs.length === 0
              ? UI().emptyState("award", "Kayıt yok", "Önemli toplantı veya başarılarınızı not alın.")
              : `<div class="list">
                  ${c.logs.map((l) => `
                    <div class="list-item">
                      <div class="list-item-body">
                        <div class="row-between"><strong style="font-size:13px">${UI().esc(l.title)}</strong><span class="badge">${kindLbl[l.kind] || "Not"}</span></div>
                        <div class="list-item-sub">${UI().esc(S().formatShortDateTR(l.date))} · ${l.minutes || 0} dk ${l.note ? "· " + UI().esc(l.note) : ""}</div>
                      </div>
                      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-clog="${l.id}" aria-label="Sil">${I().svg("trash")}</button>
                    </div>
                  `).join("")}
                </div>`
            }
          </div>
        </section>
      </div>
    `;

    root.querySelector("#btn-add-proj")?.addEventListener("click", () => {
      UI().openModal({
        title: "Yeni Proje / Hedef",
        html: `
          <form id="proj-form">
            <div class="form-grid">
              <div class="form-field full"><label class="form-label">Proje Adı</label><input class="input" name="title" required></div>
              <div class="form-field"><label class="form-label">İlerleme (%)</label><input class="input" name="progress" type="number" min="0" max="100" value="0"></div>
              <div class="form-field"><label class="form-label">Hedef Tarih</label><input class="input" name="deadline" type="date" value="${S().addDays(S().todayISO(), 14)}"></div>
              <div class="form-field full"><label class="form-label">Not</label><input class="input" name="note"></div>
            </div>
            <div class="form-actions"><button type="button" class="btn btn-secondary" data-close>Vazgeç</button><button type="submit" class="btn btn-primary">Kaydet</button></div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#proj-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const pr = Math.max(0, Math.min(100, Number(fd.get("progress")) || 0));
            S().getState().career.projects.push({ id: S().uid("pr"), title: String(fd.get("title")).trim(), status: pr >= 100 ? "done" : "active", progress: pr, priority: "medium", deadline: fd.get("deadline"), note: String(fd.get("note") || "").trim() });
            S().touchUserChange();
            UI().closeModal();
          });
        }
      });
    });

    root.querySelector("#btn-add-clog")?.addEventListener("click", () => {
      UI().openModal({
        title: "Çalışma / Başarı Kaydı",
        html: `
          <form id="clog-form">
            <div class="form-grid">
              <div class="form-field full"><label class="form-label">Başlık</label><input class="input" name="title" required></div>
              <div class="form-field">
                <label class="form-label">Tür</label>
                <select class="select" name="kind"><option value="calisma">Odak Çalışma</option><option value="toplanti">Toplantı</option><option value="basari">Başarı</option></select>
              </div>
              <div class="form-field"><label class="form-label">Süre (dk)</label><input class="input" name="minutes" type="number" min="0" value="45"></div>
              <div class="form-field full"><label class="form-label">Not</label><input class="input" name="note"></div>
            </div>
            <div class="form-actions"><button type="button" class="btn btn-secondary" data-close>Vazgeç</button><button type="submit" class="btn btn-primary">Kaydet</button></div>
          </form>
        `,
        onMount: (b) => {
          b.querySelector("[data-close]").addEventListener("click", UI().closeModal);
          b.querySelector("#clog-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            S().getState().career.logs.unshift({ id: S().uid("cl"), date: S().todayISO(), title: String(fd.get("title")).trim(), kind: fd.get("kind"), minutes: Number(fd.get("minutes")) || 0, note: String(fd.get("note") || "").trim() });
            S().touchUserChange();
            UI().closeModal();
          });
        }
      });
    });

    root.querySelectorAll("[data-proj-inc]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = S().getState().career.projects.find((x) => x.id === b.getAttribute("data-proj-inc"));
        if (!p) return;
        p.progress = Math.min(100, (Number(p.progress) || 0) + 10);
        if (p.progress >= 100) p.status = "done";
        S().touchUserChange();
      });
    });
    root.querySelectorAll("[data-del-proj]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-proj");
        S().getState().career.projects = S().getState().career.projects.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });
    root.querySelectorAll("[data-del-clog]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-clog");
        S().getState().career.logs = S().getState().career.logs.filter((x) => x.id !== id);
        S().touchUserChange();
      });
    });
  }

  // =========================================================================
  // 11. RAPORLAR MERKEZİ (PDF & YAZDIRMA)
  // =========================================================================
  function renderReports(root) {
    const st = S().getState();
    const today = S().todayISO();
    const mk = S().currentMonthKey();
    const score = S().calculateHealthScore();
    const latest = S().getLatestVital();
    const fin = S().getMonthlyFinanceSummary(mk);
    const nut = S().getNutritionSummary(today);
    const taskStats = S().getTaskStats();
    const walk = S().getWalkingStats(today);

    const titles = {
      overview: "Genel Yaşam Özet Raporu",
      health: "Sağlık Modülü Raporu",
      nutrition: "Beslenme Modülü Raporu",
      finance: "Finans Modülü Raporu",
      tasks: "Görevler Modülü Raporu"
    };

    let sheetContent = "";
    if (activeReport === "overview") {
      sheetContent = `
        <div class="grid grid-4" style="margin-bottom:18px">
          <div class="kpi-card"><span class="kpi-label">Sağlık Skoru</span><div class="kpi-value">${score.score}/100</div><span class="kpi-meta">${score.label}</span></div>
          <div class="kpi-card"><span class="kpi-label">Bugün Kalori</span><div class="kpi-value">${nut.totalCalories} kcal</div><span class="kpi-meta">Hedef: ${nut.target}</span></div>
          <div class="kpi-card"><span class="kpi-label">Aylık Net Finans</span><div class="kpi-value">${S().formatMoney(fin.net, null, false)}</div><span class="kpi-meta">Tasarruf: %${fin.savingsRate}</span></div>
          <div class="kpi-card"><span class="kpi-label">Görev Tamamlanma</span><div class="kpi-value">%${taskStats.rate}</div><span class="kpi-meta">${taskStats.done}/${taskStats.total} görev</span></div>
        </div>
        <h4 style="margin-bottom:8px">Modül Özeti</h4>
        <table>
          <thead><tr><th>Alan</th><th>Özet Bilgi</th><th>Durum</th></tr></thead>
          <tbody>
            <tr><td><strong>Sağlık</strong></td><td>Su: ${S().getWaterMl(today)}/${st.goals.waterMl} ml · Son kilo: ${latest?.weightKg || "—"} kg</td><td>${score.score}/100</td></tr>
            <tr><td><strong>Beslenme</strong></td><td>${nut.meals.length} öğün · ${nut.totalCalories} kcal</td><td>Hedef ${nut.target} kcal</td></tr>
            <tr><td><strong>Finans</strong></td><td>Gelir: ${S().formatMoney(fin.income, null, false)} · Gider: ${S().formatMoney(fin.expense, null, false)}</td><td>Net ${S().formatMoney(fin.net, null, false)}</td></tr>
            <tr><td><strong>Görevler</strong></td><td>${taskStats.pending} bekleyen, ${taskStats.inProgress} devam eden</td><td>%${taskStats.rate}</td></tr>
            <tr><td><strong>Yürüyüş</strong></td><td>Bugün ${walk.todaySteps.toLocaleString("tr-TR")} adım · Ort. ${walk.avgSteps.toLocaleString("tr-TR")}</td><td>Toplam ${walk.totalKm} km</td></tr>
            <tr><td><strong>Eğitim &amp; Gelişim</strong></td><td>${st.education.length} eğitim · ${st.growth.habits.length} alışkanlık · ${st.growth.books.length} kitap</td><td>Aktif</td></tr>
          </tbody>
        </table>
      `;
    } else if (activeReport === "health") {
      sheetContent = `
        <div class="callout" style="margin-bottom:14px">${I().svg("info")}<span>Sağlık skoru, kişisel kayıt ve hedeflere dayalı bir göstergedir; tıbbi teşhis niteliği taşımaz.</span></div>
        <div class="grid grid-3" style="margin-bottom:16px">
          <div class="kpi-card"><span class="kpi-label">Sağlık Skoru</span><div class="kpi-value">${score.score}/100</div></div>
          <div class="kpi-card"><span class="kpi-label">Bugün Su</span><div class="kpi-value">${S().getWaterMl(today)} ml</div></div>
          <div class="kpi-card"><span class="kpi-label">Son Tansiyon</span><div class="kpi-value">${latest?.systolic ? latest.systolic + "/" + latest.diastolic : "—"}</div></div>
        </div>
        <h4 style="margin-bottom:8px">Ölçüm Geçmişi</h4>
        <table>
          <thead><tr><th>Tarih</th><th>Kilo</th><th>Tansiyon</th><th>Nabız</th><th>SpO₂</th><th>Uyku</th><th>Egzersiz</th></tr></thead>
          <tbody>
            ${st.health.vitals.map((v) => `<tr><td>${S().formatDateTR(v.date)}</td><td>${v.weightKg || "—"}</td><td>${v.systolic ? v.systolic + "/" + v.diastolic : "—"}</td><td>${v.pulse || "—"}</td><td>${v.spo2 ? "%" + v.spo2 : "—"}</td><td>${v.sleepHours || "—"}</td><td>${v.exerciseMin || "—"} dk</td></tr>`).join("") || '<tr><td colspan="7">Kayıt yok</td></tr>'}
          </tbody>
        </table>
      `;
    } else if (activeReport === "nutrition") {
      sheetContent = `
        <p style="margin-bottom:12px">Günlük hedef: <strong>${nut.target} kcal</strong> · Bugün toplam: <strong>${nut.totalCalories} kcal</strong></p>
        <table>
          <thead><tr><th>Tarih</th><th>Öğün</th><th>İçerik</th><th class="td-right">Kalori</th></tr></thead>
          <tbody>
            ${st.nutrition.meals.map((m) => `<tr><td>${S().formatDateTR(m.date)}</td><td>${(S().MEAL_TYPES[m.mealType] || {}).label || m.mealType}</td><td>${UI().esc(m.name)}</td><td class="td-right">${m.calories} kcal</td></tr>`).join("") || '<tr><td colspan="4">Kayıt yok</td></tr>'}
          </tbody>
        </table>
      `;
    } else if (activeReport === "finance") {
      sheetContent = `
        <div class="grid grid-3" style="margin-bottom:16px">
          <div class="kpi-card"><span class="kpi-label">Aylık Gelir</span><div class="kpi-value">${S().formatMoney(fin.income, null, false)}</div></div>
          <div class="kpi-card"><span class="kpi-label">Aylık Gider</span><div class="kpi-value">${S().formatMoney(fin.expense, null, false)}</div></div>
          <div class="kpi-card"><span class="kpi-label">Net / Tasarruf</span><div class="kpi-value">${S().formatMoney(fin.net, null, false)} (%${fin.savingsRate})</div></div>
        </div>
        <h4 style="margin-bottom:8px">${S().formatMonthTR(mk)} İşlem Dökümü</h4>
        <table>
          <thead><tr><th>Tarih</th><th>Tür</th><th>Kategori</th><th>Açıklama</th><th class="td-right">Tutar</th></tr></thead>
          <tbody>
            ${fin.transactions.map((t) => `<tr><td>${S().formatDateTR(t.date)}</td><td>${t.type === "income" ? "Gelir" : "Gider"}</td><td>${UI().esc(S().getCategoryInfo(t.type, t.category).name)}</td><td>${UI().esc(t.title)}</td><td class="td-right">${S().formatMoney(t.amount, null, false)}</td></tr>`).join("") || '<tr><td colspan="5">Kayıt yok</td></tr>'}
          </tbody>
        </table>
      `;
    } else if (activeReport === "tasks") {
      sheetContent = `
        <p style="margin-bottom:12px">Toplam: <strong>${taskStats.total}</strong> · Tamamlanan: <strong>${taskStats.done}</strong> (%${taskStats.rate})</p>
        <table>
          <thead><tr><th>Tarih</th><th>Görev</th><th>Öncelik</th><th>Durum</th></tr></thead>
          <tbody>
            ${st.tasks.map((t) => `<tr><td>${S().formatDateTR(t.date)}</td><td>${UI().esc(t.title)}</td><td>${(S().PRIORITY_LABELS[t.priority] || {}).label}</td><td>${(S().TASK_STATUS_LABELS[t.status] || {}).label}</td></tr>`).join("") || '<tr><td colspan="4">Kayıt yok</td></tr>'}
          </tbody>
        </table>
      `;
    }

    root.innerHTML = `
      <div class="stack view-enter">
        <div class="module-toolbar report-controls">
          <div class="tabs" id="report-tabs">
            <button type="button" class="tab-btn ${activeReport === "overview" ? "active" : ""}" data-rep="overview">Genel Özet</button>
            <button type="button" class="tab-btn ${activeReport === "health" ? "active" : ""}" data-rep="health">Sağlık</button>
            <button type="button" class="tab-btn ${activeReport === "nutrition" ? "active" : ""}" data-rep="nutrition">Beslenme</button>
            <button type="button" class="tab-btn ${activeReport === "finance" ? "active" : ""}" data-rep="finance">Finans</button>
            <button type="button" class="tab-btn ${activeReport === "tasks" ? "active" : ""}" data-rep="tasks">Görevler</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-print-report">${I().svg("printer")} PDF Olarak Kaydet / Yazdır</button>
        </div>

        <article class="report-sheet">
          <header class="report-print-header">
            <div class="report-brand">
              <img src="./favicon.svg" alt="TROÇKİ VİTANEX">
              <div>
                <h2 style="font-size:18px;letter-spacing:0.01em">TROÇKİ VİTANEX</h2>
                <div class="muted" style="font-size:12px">${titles[activeReport] || titles.overview} · Sürüm ${S().APP_VERSION}</div>
              </div>
            </div>
            <div style="text-align:right;font-size:12px" class="muted">
              <div><strong>Kullanıcı:</strong> ${UI().esc(st.profile.name || "Kullanıcı")}</div>
              <div><strong>Rapor Tarihi:</strong> ${UI().esc(S().formatDateTR(today, true))}</div>
            </div>
          </header>
          ${sheetContent}
          <footer style="margin-top:24px;padding-top:10px;border-top:1px solid var(--border-subtle);font-size:11px;color:var(--ink-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
            <span>TROÇKİ STUDIO — Hayatını Sen Yönet</span>
            <span>Veriler yalnızca kullanıcının cihazında saklanır.</span>
          </footer>
        </article>
      </div>
    `;

    root.querySelectorAll("#report-tabs [data-rep]").forEach((b) => {
      b.addEventListener("click", () => { activeReport = b.getAttribute("data-rep"); renderReports(root); });
    });
    root.querySelector("#btn-print-report")?.addEventListener("click", () => window.print());
  }

  // =========================================================================
  // 12. AYARLAR & JSON YEDEKLEME
  // =========================================================================
  function renderSettings(root) {
    const st = S().getState();
    const lastBackup = st.meta.lastBackupAt ? S().formatDateTR(st.meta.lastBackupAt.slice(0, 10)) : "Henüz yedek alınmadı";

    root.innerHTML = `
      <div class="stack view-enter">
        <section class="grid grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Profil &amp; Görünüm</h3>
                <p class="card-sub">Karşılama, tema ve para birimi tercihleri</p>
              </div>
            </div>
            <form id="profile-form" class="stack-sm">
              <div class="form-field">
                <label class="form-label" for="prof-name">Ad Soyad / Hitap</label>
                <input class="input" id="prof-name" value="${UI().esc(st.profile.name || "")}" placeholder="Kullanıcı">
              </div>
              <div class="form-grid">
                <div class="form-field">
                  <label class="form-label" for="prof-currency">Para Birimi</label>
                  <select class="select" id="prof-currency">
                    ${Object.values(S().CURRENCIES).map((c) => `<option value="${c.code}" ${st.profile.currency === c.code ? "selected" : ""}>${c.label}</option>`).join("")}
                  </select>
                </div>
                <div class="form-field">
                  <label class="form-label" for="prof-theme">Tema</label>
                  <select class="select" id="prof-theme">
                    <option value="light" ${st.profile.theme === "light" ? "selected" : ""}>Açık Tema</option>
                    <option value="dark" ${st.profile.theme === "dark" ? "selected" : ""}>Koyu Tema</option>
                  </select>
                </div>
                <div class="form-field">
                  <label class="form-label" for="prof-age">Yaş (opsiyonel)</label>
                  <input class="input" id="prof-age" type="number" min="1" max="120" value="${UI().esc(st.profile.age || "")}">
                </div>
                <div class="form-field">
                  <label class="form-label" for="prof-height">Boy cm (opsiyonel)</label>
                  <input class="input" id="prof-height" type="number" min="80" max="240" value="${UI().esc(st.profile.heightCm || "")}">
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Profili Kaydet</button>
            </form>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Günlük Hedefler</h3>
                <p class="card-sub">Tüm modüllerde ortak kullanılır</p>
              </div>
            </div>
            <form id="all-goals-form" class="form-grid">
              <div class="form-field"><label class="form-label">Su Hedefi (ml)</label><input class="input" name="waterMl" type="number" value="${st.goals.waterMl}"></div>
              <div class="form-field"><label class="form-label">Kalori (kcal)</label><input class="input" name="caloriesKcal" type="number" value="${st.goals.caloriesKcal}"></div>
              <div class="form-field"><label class="form-label">Uyku (saat)</label><input class="input" name="sleepHours" type="number" step="0.5" value="${st.goals.sleepHours}"></div>
              <div class="form-field"><label class="form-label">Egzersiz (dk)</label><input class="input" name="exerciseMin" type="number" value="${st.goals.exerciseMin}"></div>
              <div class="form-field"><label class="form-label">Günlük Adım</label><input class="input" name="steps" type="number" value="${st.goals.steps}"></div>
              <div class="form-field"><label class="form-label">Aylık Bütçe</label><input class="input" name="monthlyBudget" type="number" value="${st.goals.monthlyBudget}"></div>
              <div class="form-field full"><button type="submit" class="btn btn-primary btn-sm">Hedefleri Güncelle</button></div>
            </form>
          </div>
        </section>

        <section>
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Bulut Eşitleme (Bilgisayar ↔ Telefon)</h3>
                <p class="card-sub">Supabase Auth + RLS korumalı otomatik kayıt senkronizasyonu</p>
              </div>
              <span class="kpi-icon domain-walking">${I().svg("cloud")}</span>
            </div>
            <div id="sync-settings-panel">
              ${global.VXSync ? global.VXSync.renderPanelHTML("syncs") : `<p class="muted">Bulut eşitleme modülü yüklenemedi.</p>`}
            </div>
          </div>
        </section>

        <section class="grid grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">JSON Yedekleme &amp; Veri Kontrolü</h3>
                <p class="card-sub">Son yedek: ${UI().esc(lastBackup)}</p>
              </div>
              <span class="kpi-icon domain-health">${I().svg("database")}</span>
            </div>
            <div class="stack-sm">
              <div class="row-wrap">
                <button type="button" class="btn btn-primary btn-sm" id="btn-backup-export">${I().svg("download")} JSON Yedeği İndir</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-backup-import">${I().svg("upload")} Yedekten Geri Yükle</button>
              </div>
              <div class="callout">${I().svg("shield")}<span>Kayıtlarınız varsayılan olarak tarayıcınızın <code>localStorage</code> alanında tutulur. Bulut Eşitleme’ye giriş yaptığınızda verileriniz yalnızca size özel (RLS korumalı) Supabase hesabınızla eşitlenir.</span></div>
              <div class="row-wrap" style="padding-top:6px">
                <button type="button" class="btn btn-soft btn-xs" id="btn-load-demo">${I().svg("sparkle")} Örnek Verileri Yükle</button>
                <button type="button" class="btn btn-danger-soft btn-xs" id="btn-clear-all">${I().svg("trash")} Tüm Verileri Temizle</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Gizlilik, Bildirim ve Sürüm</h3>
                <p class="card-sub">TROÇKİ STUDIO · Sürüm ${S().APP_VERSION}</p>
              </div>
            </div>
            <div>
              <div class="settings-row">
                <div class="settings-row-info">
                  <strong>Finans Gizlilik Modu</strong>
                  <span>Ekrandaki parasal tutarları maskele</span>
                </div>
                <label class="switch"><input type="checkbox" id="sw-privacy" ${st.profile.privacy ? "checked" : ""}><span class="switch-slider"></span></label>
              </div>
              <div class="settings-row">
                <div class="settings-row-info">
                  <strong>Telefona Uygulama Olarak Kur</strong>
                  <span id="install-status-text">Android Chrome veya iPhone Safari ile ana ekrana ekleyin</span>
                </div>
                <div class="row-wrap" style="gap:6px;flex-shrink:0">
                  <button type="button" class="btn btn-secondary btn-xs" id="btn-copy-app-url">${I().svg("copy")} Linki Kopyala</button>
                  <button type="button" class="btn btn-primary btn-xs" id="btn-install-app">${I().svg("smartphone")} Kur</button>
                </div>
              </div>
              <div class="settings-row">
                <div class="settings-row-info">
                  <strong>Çevrimdışı PWA &amp; Güncelleme</strong>
                  <span id="update-status-text">Yüklü: v${S().APP_VERSION} · Açılışta ve dönüşte otomatik denetlenir</span>
                </div>
                <button type="button" class="btn btn-secondary btn-xs" id="btn-check-update">${I().svg("refresh")} Kontrol Et</button>
              </div>
              <div class="settings-row">
                <div class="settings-row-info">
                  <strong>Uygulama Bilgisi</strong>
                  <span>TROÇKİ VİTANEX v${S().APP_VERSION} · HTML5 / CSS3 / JS / PWA</span>
                </div>
                <span class="badge badge-accent">Aktif</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    root.querySelector("#profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const s = S().getState();
      s.profile.name = root.querySelector("#prof-name").value.trim() || "Kullanıcı";
      s.profile.currency = root.querySelector("#prof-currency").value;
      s.profile.theme = root.querySelector("#prof-theme").value;
      s.profile.age = root.querySelector("#prof-age").value;
      s.profile.heightCm = root.querySelector("#prof-height").value;
      global.VXApp.applyTheme(s.profile.theme);
      S().touchUserChange();
      UI().toast("Profil tercihleri kaydedildi.", "success");
    });

    root.querySelector("#all-goals-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const g = S().getState().goals;
      g.waterMl = Number(fd.get("waterMl")) || 2500;
      g.caloriesKcal = Number(fd.get("caloriesKcal")) || 2100;
      g.sleepHours = Number(fd.get("sleepHours")) || 7.5;
      g.exerciseMin = Number(fd.get("exerciseMin")) || 40;
      g.steps = Number(fd.get("steps")) || 8000;
      g.monthlyBudget = Number(fd.get("monthlyBudget")) || 35000;
      S().touchUserChange();
      UI().toast("Günlük hedefler güncellendi.", "success");
    });

    root.querySelector("#sw-privacy")?.addEventListener("change", (e) => {
      S().getState().profile.privacy = e.target.checked;
      S().touchUserChange();
    });

    root.querySelector("#btn-backup-export")?.addEventListener("click", () => {
      const json = S().exportBackupJSON();
      UI().downloadFile(`trocki-vitanex-yedek-${S().todayISO()}.json`, json);
      UI().toast("JSON yedeği indirildi.", "success");
    });

    root.querySelector("#btn-backup-import")?.addEventListener("click", () => {
      document.getElementById("json-import-input")?.click();
    });

    root.querySelector("#btn-load-demo")?.addEventListener("click", () => {
      UI().confirmDialog({
        title: "Örnek verileri yükle",
        message: "Mevcut kayıtlarınızın yerine örnek veriler yüklenecek. Devam edilsin mi?",
        confirmLabel: "Yükle",
        danger: false,
        onConfirm: () => { S().loadDemo(); UI().toast("Örnek veriler yüklendi.", "success"); }
      });
    });

    root.querySelector("#btn-clear-all")?.addEventListener("click", () => {
      UI().confirmDialog({
        title: "Tüm verileri temizle",
        message: "Bu işlem tarayıcınızdaki tüm TROÇKİ VİTANEX kayıtlarını sıfırlar. Önce JSON yedeği almanız önerilir.",
        confirmLabel: "Evet, Temizle",
        danger: true,
        onConfirm: () => { S().clearToEmpty(); UI().toast("Tüm veriler temizlendi."); }
      });
    });

    if (global.VXSync) {
      global.VXSync.bindPanel(root.querySelector("#sync-settings-panel"), "syncs");
    }

    if (global.VXApp?.syncInstallUI) global.VXApp.syncInstallUI();

    root.querySelector("#btn-install-app")?.addEventListener("click", () => {
      if (global.VXApp?.triggerInstall) global.VXApp.triggerInstall();
    });

    root.querySelector("#btn-copy-app-url")?.addEventListener("click", async () => {
      const url = `${window.location.origin}${window.location.pathname}`;
      try {
        await navigator.clipboard.writeText(url);
        UI().toast("Uygulama bağlantısı kopyalandı.", "success");
      } catch (e) {
        UI().toast(url);
      }
    });

    root.querySelector("#btn-check-update")?.addEventListener("click", () => {
      if (global.VXApp?.checkForUpdate) global.VXApp.checkForUpdate({ manual: true, force: true });
    });
  }

  global.VXViewsLife = {
    setReportType,
    renderWalking,
    renderEducation,
    renderGrowth,
    renderSocial,
    renderCareer,
    renderReports,
    renderSettings
  };
})(window);
