/* ==========================================================================
   TROÇKİ VİTANEX v1.7 — Etkileşimli SVG Grafikler (Dış Kütüphanesiz)
   ========================================================================== */

(function (global) {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function tooltipEl() {
    return document.getElementById("chart-tooltip");
  }

  function showTip(html, ev) {
    const tip = tooltipEl();
    if (!tip) return;
    tip.innerHTML = html;
    tip.classList.remove("hidden");
    const pad = 12;
    const rect = tip.getBoundingClientRect();
    let x = ev.clientX + pad;
    let y = ev.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 10) x = ev.clientX - rect.width - pad;
    if (y < 10) y = ev.clientY + pad;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  function hideTip() {
    const tip = tooltipEl();
    if (tip) tip.classList.add("hidden");
  }

  function niceMax(val, fallback = 100) {
    if (!val || val <= 0) return fallback;
    const exp = Math.pow(10, Math.floor(Math.log10(val)));
    const f = val / exp;
    let nice = 10;
    if (f <= 1.2) nice = 1.2;
    else if (f <= 1.5) nice = 1.5;
    else if (f <= 2) nice = 2;
    else if (f <= 2.5) nice = 2.5;
    else if (f <= 5) nice = 5;
    else if (f <= 8) nice = 8;
    return nice * exp;
  }

  function renderRing(container, pct, opts = {}) {
    const size = opts.size || 86;
    const stroke = opts.stroke || 8;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const offset = circ - (clamped / 100) * circ;
    const color = opts.color || "var(--accent)";

    const svg = el("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": `${clamped}%` });
    el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: "var(--border-default)", "stroke-width": stroke }, svg);
    el("circle", {
      cx: size / 2, cy: size / 2, r, fill: "none", stroke: color, "stroke-width": stroke,
      "stroke-linecap": "round", "stroke-dasharray": circ, "stroke-dashoffset": offset,
      transform: `rotate(-90 ${size / 2} ${size / 2})`
    }, svg);
    const txt = el("text", {
      x: size / 2, y: size / 2 + 5, "text-anchor": "middle",
      fill: "var(--ink-primary)", "font-size": opts.fontSize || 18,
      "font-weight": "800", "font-family": "var(--font-display)"
    }, svg);
    txt.textContent = opts.centerText !== undefined ? opts.centerText : `${clamped}`;
    if (typeof container === "string") return svg.outerHTML;
    container.innerHTML = "";
    container.appendChild(svg);
  }

  function renderRingHTML(pct, opts = {}) {
    const size = opts.size || 82;
    const stroke = opts.stroke || 8;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const offset = circ - (clamped / 100) * circ;
    const color = opts.color || "var(--accent)";
    const text = opts.centerText !== undefined ? opts.centerText : `${clamped}`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${clamped}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--border-default)" stroke-width="${stroke}"></circle>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 ${size / 2} ${size / 2})"></circle>
      <text x="${size / 2}" y="${size / 2 + 6}" text-anchor="middle" fill="var(--ink-primary)" font-size="${opts.fontSize || 20}" font-weight="800" font-family="var(--font-display)">${text}</text>
    </svg>`;
  }

  function renderGroupedBars(container, series, opts = {}) {
    if (!container) return;
    container.innerHTML = "";
    if (!series || series.length === 0) return;

    const privacy = Boolean(opts.privacy);
    const width = 620;
    const height = 240;
    const m = { top: 20, right: 14, bottom: 32, left: 58 };
    const cw = width - m.left - m.right;
    const ch = height - m.top - m.bottom;

    const maxVal = niceMax(Math.max(1000, ...series.flatMap((d) => [d.income, d.expense])));
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": "Son 6 aylık gelir ve gider grafiği" }, container);

    for (let i = 0; i <= 4; i++) {
      const ratio = i / 4;
      const y = m.top + ch - ratio * ch;
      el("line", {
        x1: m.left, x2: m.left + cw, y1: y, y2: y,
        stroke: "var(--chart-grid)", "stroke-dasharray": i === 0 ? "none" : "3 3", "stroke-width": 1
      }, svg);
      const t = el("text", { x: m.left - 8, y: y + 4, "text-anchor": "end", fill: "var(--ink-muted)", "font-size": 11 }, svg);
      t.textContent = privacy ? "••" : VXStore.formatCompactMoney(maxVal * ratio);
    }

    const groupW = cw / series.length;
    const barW = Math.min(24, groupW * 0.31);
    const gap = 5;

    series.forEach((d, idx) => {
      const cx = m.left + groupW * idx + groupW / 2;
      const incH = Math.max(2, (d.income / maxVal) * ch);
      const expH = Math.max(2, (d.expense / maxVal) * ch);

      const hit = el("rect", {
        x: m.left + groupW * idx + 2, y: m.top, width: groupW - 4, height: ch,
        fill: "transparent", rx: 6
      }, svg);

      el("rect", {
        x: cx - barW - gap / 2, y: m.top + ch - incH, width: barW, height: incH,
        fill: "var(--chart-income)", rx: 4
      }, svg);
      el("rect", {
        x: cx + gap / 2, y: m.top + ch - expH, width: barW, height: expH,
        fill: "var(--chart-expense)", rx: 4
      }, svg);

      const lbl = el("text", {
        x: cx, y: height - 10, "text-anchor": "middle", fill: "var(--ink-muted)", "font-size": 11.5, "font-weight": 500
      }, svg);
      lbl.textContent = d.label;

      const html = `<strong>${VXUI.esc(d.label)}</strong><br/>Gelir: ${VXStore.formatMoney(d.income)}<br/>Gider: ${VXStore.formatMoney(d.expense)}<br/>Net: ${VXStore.formatMoney(d.net)}`;
      hit.addEventListener("mousemove", (e) => {
        hit.setAttribute("fill", "var(--bg-hover)");
        showTip(html, e);
      });
      hit.addEventListener("mouseleave", () => {
        hit.setAttribute("fill", "transparent");
        hideTip();
      });
    });
  }

  function renderDonut(container, items, opts = {}) {
    if (!container) return;
    container.innerHTML = "";
    const total = items.reduce((s, x) => s + (Number(x.value) || 0), 0);
    const size = opts.size || 180;
    const stroke = 26;
    const r = (size - stroke) / 2 - 4;
    const circ = 2 * Math.PI * r;

    const svg = el("svg", { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: "img", "aria-label": opts.ariaLabel || "Dağılım grafiği" }, container);

    if (total <= 0) {
      el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: "var(--border-default)", "stroke-width": stroke }, svg);
      const tx = el("text", { x: size / 2, y: size / 2 + 4, "text-anchor": "middle", fill: "var(--ink-muted)", "font-size": 12 }, svg);
      tx.textContent = "Kayıt yok";
      return;
    }

    let offset = 0;
    items.forEach((it) => {
      const val = Number(it.value) || 0;
      if (val <= 0) return;
      const len = (val / total) * circ;
      const seg = el("circle", {
        cx: size / 2, cy: size / 2, r, fill: "none", stroke: it.color || "var(--accent)",
        "stroke-width": stroke, "stroke-dasharray": `${Math.max(1, len - 1.5)} ${circ}`,
        "stroke-dashoffset": -offset, transform: `rotate(-90 ${size / 2} ${size / 2})`
      }, svg);
      seg.style.cursor = "pointer";
      const valLabel = opts.formatValue ? opts.formatValue(val) : String(val);
      seg.addEventListener("mousemove", (e) => showTip(`<strong>${VXUI.esc(it.label)}</strong><br/>${valLabel} (${Math.round((val / total) * 100)}%)`, e));
      seg.addEventListener("mouseleave", hideTip);
      offset += len;
    });

    const centerTop = el("text", {
      x: size / 2, y: size / 2 - 4, "text-anchor": "middle", fill: "var(--ink-muted)", "font-size": 11
    }, svg);
    centerTop.textContent = opts.centerLabel || "Toplam";

    const centerVal = el("text", {
      x: size / 2, y: size / 2 + 15, "text-anchor": "middle", fill: "var(--ink-primary)",
      "font-size": 14, "font-weight": 800, "font-family": "var(--font-display)"
    }, svg);
    centerVal.textContent = opts.centerValue || String(total);
  }

  function renderLineChart(container, points, opts = {}) {
    if (!container) return;
    container.innerHTML = "";
    const valid = (points || []).filter((p) => p.value !== null && p.value !== undefined && p.value !== "" && !isNaN(Number(p.value)));
    if (valid.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>${VXUI.esc(opts.emptyText || "Grafik için henüz yeterli kayıt yok.")}</p></div>`;
      return;
    }

    const width = 620;
    const height = 220;
    const m = { top: 20, right: 20, bottom: 32, left: 48 };
    const cw = width - m.left - m.right;
    const ch = height - m.top - m.bottom;

    const vals = valid.map((p) => Number(p.value));
    const secVals = valid.filter((p) => p.secondary !== undefined && p.secondary !== null && p.secondary !== "").map((p) => Number(p.secondary));
    const allVals = [...vals, ...secVals];
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (minV === maxV) { minV = Math.max(0, minV - 5); maxV = maxV + 5; }
    else {
      const padV = (maxV - minV) * 0.15;
      minV = Math.max(0, minV - padV);
      maxV = maxV + padV;
    }

    const color = opts.color || "var(--accent)";
    const secColor = opts.secondaryColor || "var(--info)";
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": opts.ariaLabel || "Ölçüm trend grafiği" }, container);

    for (let i = 0; i <= 4; i++) {
      const ratio = i / 4;
      const y = m.top + ch - ratio * ch;
      const v = minV + ratio * (maxV - minV);
      el("line", {
        x1: m.left, x2: m.left + cw, y1: y, y2: y,
        stroke: "var(--chart-grid)", "stroke-dasharray": i === 0 ? "none" : "3 3"
      }, svg);
      const t = el("text", { x: m.left - 8, y: y + 4, "text-anchor": "end", fill: "var(--ink-muted)", "font-size": 11 }, svg);
      t.textContent = Number.isInteger(v) ? String(v) : v.toFixed(1);
    }

    const xAt = (i) => valid.length === 1 ? m.left + cw / 2 : m.left + (i / (valid.length - 1)) * cw;
    const yAt = (v) => m.top + ch - ((Number(v) - minV) / (maxV - minV)) * ch;

    const coords = valid.map((p, i) => ({ x: xAt(i), y: yAt(p.value), p }));
    if (coords.length > 1) {
      const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
      const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${m.top + ch} L${coords[0].x.toFixed(1)},${m.top + ch} Z`;
      el("path", { d: areaPath, fill: color, opacity: "0.10" }, svg);
      el("path", { d: linePath, fill: "none", stroke: color, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    }

    if (secVals.length === valid.length && valid.length > 1) {
      const sPath = valid.map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.secondary).toFixed(1)}`).join(" ");
      el("path", { d: sPath, fill: "none", stroke: secColor, "stroke-width": 2.2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }, svg);
      valid.forEach((p, i) => {
        el("circle", { cx: xAt(i), cy: yAt(p.secondary), r: 3.5, fill: "var(--bg-surface)", stroke: secColor, "stroke-width": 2 }, svg);
      });
    }

    coords.forEach((c, i) => {
      const dot = el("circle", { cx: c.x, cy: c.y, r: 4.5, fill: "var(--bg-surface)", stroke: color, "stroke-width": 2.5 }, svg);
      dot.style.cursor = "pointer";
      const unit = opts.unit ? ` ${opts.unit}` : "";
      const secText = c.p.secondary !== undefined && c.p.secondary !== null && c.p.secondary !== ""
        ? `<br/>${VXUI.esc(opts.secondaryLabel || "İkinci")}: ${c.p.secondary}${unit}` : "";
      dot.addEventListener("mousemove", (e) => showTip(`<strong>${VXUI.esc(c.p.label)}</strong><br/>${VXUI.esc(opts.label || "Değer")}: ${c.p.value}${unit}${secText}`, e));
      dot.addEventListener("mouseleave", hideTip);

      // X ekseni etiketleri (kalabalıksa seyrelt)
      const step = Math.max(1, Math.ceil(valid.length / 7));
      if (i % step === 0 || i === valid.length - 1) {
        const xl = el("text", { x: c.x, y: height - 10, "text-anchor": "middle", fill: "var(--ink-muted)", "font-size": 11 }, svg);
        xl.textContent = c.p.label;
      }
    });
  }

  function renderSimpleBars(container, items, opts = {}) {
    if (!container) return;
    container.innerHTML = "";
    const width = 620;
    const height = 215;
    const m = { top: 20, right: 14, bottom: 32, left: 48 };
    const cw = width - m.left - m.right;
    const ch = height - m.top - m.bottom;

    const target = opts.target ? Number(opts.target) : 0;
    const maxVal = niceMax(Math.max(target, ...items.map((x) => Number(x.value) || 0)), 100);
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": opts.ariaLabel || "Çubuk grafik" }, container);

    for (let i = 0; i <= 4; i++) {
      const ratio = i / 4;
      const y = m.top + ch - ratio * ch;
      el("line", { x1: m.left, x2: m.left + cw, y1: y, y2: y, stroke: "var(--chart-grid)", "stroke-dasharray": i === 0 ? "none" : "3 3" }, svg);
      const t = el("text", { x: m.left - 8, y: y + 4, "text-anchor": "end", fill: "var(--ink-muted)", "font-size": 11 }, svg);
      t.textContent = String(Math.round(maxVal * ratio));
    }

    if (target > 0 && target <= maxVal) {
      const ty = m.top + ch - (target / maxVal) * ch;
      el("line", { x1: m.left, x2: m.left + cw, y1: ty, y2: ty, stroke: "var(--accent)", "stroke-width": 1.5, "stroke-dasharray": "6 4" }, svg);
    }

    const slotW = cw / Math.max(1, items.length);
    const barW = Math.min(38, slotW * 0.56);
    items.forEach((it, idx) => {
      const val = Number(it.value) || 0;
      const bh = Math.max(2, (val / maxVal) * ch);
      const cx = m.left + slotW * idx + slotW / 2;
      const hitColor = target > 0 && val >= target ? "var(--success)" : (opts.color || "var(--accent)");
      const rect = el("rect", {
        x: cx - barW / 2, y: m.top + ch - bh, width: barW, height: bh, rx: 5, fill: hitColor
      }, svg);
      rect.style.cursor = "pointer";
      const unit = opts.unit ? ` ${opts.unit}` : "";
      rect.addEventListener("mousemove", (e) => showTip(`<strong>${VXUI.esc(it.label)}</strong><br/>${val.toLocaleString("tr-TR")}${unit}`, e));
      rect.addEventListener("mouseleave", hideTip);

      const xl = el("text", { x: cx, y: height - 10, "text-anchor": "middle", fill: "var(--ink-muted)", "font-size": 11.5 }, svg);
      xl.textContent = it.label;
    });
  }

  global.VXCharts = {
    renderRing,
    renderRingHTML,
    renderGroupedBars,
    renderDonut,
    renderLineChart,
    renderSimpleBars,
    hideTip
  };
})(window);
