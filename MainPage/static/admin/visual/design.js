/* Shared by Eleventy and the editor so the canvas uses the published layout. */
(function () {
  "use strict";

  const devices = { desktop: 1280, tablet: 768, mobile: 390 };
  const kinds = ["heading", "text", "image", "video", "button"];
  const fields = {
    x: [0, 100, "%"], y: [0, 3000, "px"], width: [1, 100, "%"],
    height: [16, 2000, "px"], font: [10, 180, "px"],
    radius: [0, 150, "px"], layer: [0, 100, ""],
  };
  const initial = { x: 8, y: 32, width: 84, height: 90, font: 24, radius: 0, layer: 0 };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const number = (value, min, max, fallback) =>
    typeof value === "number" && Number.isFinite(value) ? clamp(value, min, max) : fallback;
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
  const color = (value, fallback) =>
    typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : fallback;

  function url(value) {
    if (typeof value !== "string") return "";
    value = value.trim();
    if (/^\/(?![\/\\])[^\x00-\x20\\]*$/.test(value) || /^#[\w-]*$/.test(value)) return value;
    try {
      return new URL(value).protocol === "https:" ? value : "";
    } catch {
      return "";
    }
  }

  function geometry(item, device) {
    const layouts = item.layouts || {};
    const values = { ...layouts.desktop, ...layouts[device] };
    const result = {};
    for (const [key, [min, max]] of Object.entries(fields)) {
      result[key] = number(values[key], min, max, initial[key]);
    }
    result.x = Math.min(result.x, 100 - result.width);
    return result;
  }

  function height(section, device) {
    const heights = section.heights || {};
    const requested = number(heights[device], 100, 5000, number(heights.desktop, 100, 5000, 420));
    return Math.max(requested, ...items(section).map((item) => {
      const box = geometry(item, device);
      return box.y + box.height;
    }));
  }

  function items(section) {
    return Array.isArray(section.elements) ? section.elements.filter((item) => item && kinds.includes(item.kind)) : [];
  }

  function variables(section, item) {
    return Object.keys(devices).map((device) => {
      if (!item) return `--design-${device}-height:${height(section, device)}px;`;
      const box = geometry(item, device);
      return Object.entries(fields).map(([key, [, , unit]]) =>
        `--design-${device}-${key}:${box[key]}${unit};`
      ).join("");
    }).join("");
  }

  function content(item) {
    const text = escape(item.text);
    const src = escape(url(item.src));
    switch (item.kind) {
      case "heading": return `<h2>${text}</h2>`;
      case "text": return `<p>${text}</p>`;
      case "image": return src ? `<img src="${src}" alt="${escape(item.alt)}" loading="lazy">` : "";
      case "video": return src ? `<video src="${src}" controls playsinline preload="metadata" aria-label="${escape(item.alt || "Video")}"></video>` : "";
      case "button": {
        const href = escape(url(item.href));
        return href ? `<a href="${href}">${text}</a>` : `<span>${text}</span>`;
      }
    }
  }

  function render(section, preview = false) {
    const elements = items(section).map((item, index) => {
      const label = item.kind[0].toUpperCase() + item.kind.slice(1);
      const controls = preview ? `<button type="button" class="design-move" aria-label="Move ${label}">Move</button>` +
        handles.map((edge) => `<span class="design-resize" data-resize-edge="${edge}" aria-hidden="true"></span>`).join("") : "";
      const fallback = preview ? `<span class="design-placeholder">Choose ${label.toLowerCase()}</span>` : "";
      const style = variables(section, item) +
        `color:${color(item.color, item.kind === "button" ? "#ffffff" : "#171717")};` +
        `--design-button:${color(item.background, "#171717")};--design-fit:${item.fit === "contain" ? "contain" : "cover"};` +
        `text-align:${["left", "center", "right"].includes(item.align) ? item.align : "left"};`;
      const focus = preview ? ` tabindex="0" aria-label="${label} ${index + 1}"` : "";
      return `<div class="design-object design-object--${item.kind}" data-design-item="${index}"${focus} style="${style}">${content(item) || fallback}${controls}</div>`;
    }).join("");
    const root = preview ? ' data-cms-section-type="design"' : "";
    const empty = preview ? '<div class="design-placeholder design-section-empty">Select this section, then add an element.</div>' : "";
    return `<section class="design-section${preview ? " design-section--editor" : ""}"${root} aria-label="Design section" style="${variables(section)}background:${color(section.background, "#ffffff")}">${elements || empty}</section>`;
  }

  function convert(section) {
    const element = (kind, content, layout) => ({ kind, ...content, layouts: { desktop: layout } });
    if (section.type === "headline") {
      return {
        type: "design",
        heights: { desktop: 220 },
        elements: [element("heading", { text: section.text || "" }, { y: 48, height: 132, font: 46 })],
      };
    }
    if (section.type !== "image" && section.type !== "video") return null;
    const src = section.type === "image" ? section.image : section.video_url;
    if (!url(src)) return null;
    const width = number(Number(section.image_width), 10, 100, 84);
    const x = section.image_align === "left" ? 0 : section.image_align === "right" ? 100 - width : (100 - width) / 2;
    const media = element(section.type, {
      src, alt: section.alt || section.caption || "",
      fit: section.fit_mode === "fill" ? "cover" : "contain",
    }, { x, width, y: 24, height: 360 });
    media.layouts.mobile = { x: 0, width: 100, height: 210 };
    const elements = [media];
    if (section.caption) {
      const caption = element("text", { text: section.caption }, { x, width, y: 396, height: 48, font: 16 });
      caption.layouts.mobile = { x: 4, width: 92, y: 246 };
      elements.push(caption);
    }
    return { type: "design", heights: { desktop: 460, mobile: 310 }, elements };
  }

  const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
  const api = { fields, devices, kinds, geometry, height, items, render, clamp, convert, handles };
  if (typeof module === "object" && module.exports) module.exports = api;
  else window.CALDesign = api;
})();
