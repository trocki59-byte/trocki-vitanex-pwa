/* ==========================================================================
   TROÇKİ VİTANEX v1.7 — Ortak Arayüz Yardımcıları (Modal, Toast, PDF, Esc)
   ========================================================================== */

(function (global) {
  "use strict";

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(message, type = "default", duration = 3200) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const node = document.createElement("div");
    node.className = `toast ${type !== "default" ? "is-" + type : ""}`;
    node.innerHTML = `<span>${esc(message)}</span>`;
    stack.appendChild(node);
    setTimeout(() => {
      node.style.opacity = "0";
      node.style.transform = "translateY(6px)";
      node.style.transition = "all 180ms ease";
      setTimeout(() => node.remove(), 200);
    }, duration);
  }

  let modalOnSubmit = null;

  function openModal({ title, subtitle = "", html = "", onMount = null }) {
    const backdrop = document.getElementById("modal-backdrop");
    const t = document.getElementById("modal-title");
    const s = document.getElementById("modal-sub");
    const body = document.getElementById("modal-body");
    if (!backdrop || !body) return;

    t.textContent = title;
    if (subtitle) {
      s.textContent = subtitle;
      s.classList.remove("hidden");
    } else {
      s.classList.add("hidden");
    }
    body.innerHTML = html;
    VXIcons.hydrate(body);
    backdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    modalOnSubmit = null;
    if (typeof onMount === "function") onMount(body);
    const firstInput = body.querySelector("input:not([type=hidden]), select, textarea");
    if (firstInput) setTimeout(() => firstInput.focus(), 40);
  }

  function closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) backdrop.classList.add("hidden");
    document.body.style.overflow = "";
    modalOnSubmit = null;
  }

  function confirmDialog({ title = "Onay", message = "Bu işlemi gerçekleştirmek istiyor musunuz?", confirmLabel = "Onayla", danger = true, onConfirm }) {
    openModal({
      title,
      html: `
        <p class="secondary" style="margin-bottom:14px">${esc(message)}</p>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-modal-cancel>Vazgeç</button>
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" id="vx-confirm-ok">${esc(confirmLabel)}</button>
        </div>
      `,
      onMount: (body) => {
        body.querySelector("[data-modal-cancel]").addEventListener("click", closeModal);
        body.querySelector("#vx-confirm-ok").addEventListener("click", () => {
          closeModal();
          if (typeof onConfirm === "function") onConfirm();
        });
      }
    });
  }

  function downloadFile(filename, content, mime = "application/json;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 150);
  }

  function printModuleReport(reportKey) {
    if (global.VXApp && typeof global.VXApp.navigate === "function") {
      global.VXApp.setReportType(reportKey);
      global.VXApp.navigate("reports");
      setTimeout(() => window.print(), 220);
    } else {
      window.print();
    }
  }

  function emptyState(icon, title, desc, btnHtml = "") {
    return `
      <div class="empty-state">
        <span class="empty-state-icon">${VXIcons.svg(icon)}</span>
        <h4>${esc(title)}</h4>
        <p>${esc(desc)}</p>
        ${btnHtml ? `<div style="margin-top:6px">${btnHtml}</div>` : ""}
      </div>
    `;
  }

  global.VXUI = {
    esc,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    downloadFile,
    printModuleReport,
    emptyState
  };
})(window);
