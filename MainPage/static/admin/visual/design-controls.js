(function () {
  "use strict";

  const D = window.CALDesign;
  const labels = { x: "X (%)", y: "Y (px)", width: "Width (%)", height: "Height (px)", font: "Text size (px)", radius: "Corners (px)", layer: "Layer" };
  const title = (kind) => kind[0].toUpperCase() + kind.slice(1);
  const isMedia = (item) => item.kind === "image" || item.kind === "video";

  function input(host, label, value, options, commit) {
    const wrap = document.createElement("label");
    wrap.textContent = label;
    const field = document.createElement(options.type === "textarea" ? "textarea" : "input");
    if (field.tagName === "INPUT") field.type = options.type || "text";
    field.value = value ?? "";
    field.className = "ve-design-input";
    if (options.min != null) field.min = options.min;
    if (options.max != null) field.max = options.max;
    if (options.step != null) field.step = options.step;
    field.addEventListener("change", () => {
      if (options.type === "number" && !Number.isFinite(field.valueAsNumber)) {
        field.value = value;
        return;
      }
      commit(options.type === "number" ? field.valueAsNumber : field.value);
    });
    wrap.append(field);
    host.append(wrap);
  }

  function button(host, label, action) {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "ve-button ve-button--small";
    node.textContent = label;
    node.addEventListener("click", action);
    host.append(node);
  }

  function panel(host, section, index, device, change, select) {
    const controls = document.createElement("div");
    controls.className = "ve-design-panel";
    const elements = D.items(section);
    const item = elements[index];
    const changeItem = (patch) => {
      const next = [...elements];
      next[index] = { ...item, ...patch };
      change({ ...section, elements: next }, index);
    };
    const layout = (patch) => changeItem({
      layouts: { ...item.layouts, [device]: { ...item.layouts?.[device], ...patch } },
    });

    const tools = document.createElement("div");
    tools.className = "ve-design-tools";
    for (const kind of D.kinds) {
      button(tools, "+ " + title(kind), () => {
        const start = {
          x: 8, y: Math.min(2800, 32 + elements.length * 48), width: kind === "button" ? 40 : 68,
          height: kind === "image" || kind === "video" ? 180 : 72, font: kind === "heading" ? 42 : 20,
          layer: Math.min(100, elements.length),
        };
        const next = { kind, text: kind === "button" ? "Learn more" : title(kind), layouts: { desktop: start } };
        change({ ...section, elements: [...elements, next] }, elements.length);
      });
    }
    controls.append(tools);
    input(controls, title(device) + " section height (px)", D.height(section, device), { type: "number", min: 100, max: 5000 }, (value) =>
      change({ ...section, heights: { ...section.heights, [device]: D.clamp(value, 100, 5000) } }, index)
    );
    input(controls, "Section background", section.background || "#ffffff", { type: "color" }, (background) =>
      change({ ...section, background }, index)
    );
    if (elements.length) {
      const layerList = document.createElement("select");
      layerList.className = "ve-design-input";
      layerList.setAttribute("aria-label", "Select an element");
      elements.forEach((element, i) => layerList.add(new Option(`${i + 1}. ${title(element.kind)}`, String(i))));
      layerList.selectedIndex = index;
      layerList.addEventListener("change", () => select(layerList.selectedIndex));
      controls.append(layerList);
    }
    if (item) {
      const grid = document.createElement("div");
      grid.className = "ve-design-grid";
      const box = D.geometry(item, device);
      for (const [key, [min, max]] of Object.entries(D.fields)) {
        if (key === "font" && isMedia(item)) continue;
        input(grid, labels[key], box[key], { type: "number", min, max, step: key === "x" || key === "width" ? 0.1 : 1 }, (value) =>
          layout({ [key]: D.clamp(value, min, key === "x" ? 100 - box.width : key === "width" ? 100 - box.x : max) })
        );
      }
      controls.append(grid);
      if (isMedia(item)) {
        input(controls, "Media URL", item.src, {}, (src) => changeItem({ src }));
        input(controls, "Alt text / label", item.alt, {}, (alt) => changeItem({ alt }));
        button(controls, "Choose media", () => window.VCMSMedia.open({
          kind: item.kind, multiple: false, onSelect: (urls) => { if (urls[0]) changeItem({ src: urls[0] }); },
        }));
        button(controls, item.fit === "contain" ? "Crop to fill" : "Fit whole media", () => changeItem({ fit: item.fit === "contain" ? "cover" : "contain" }));
      } else {
        input(controls, "Text", item.text, { type: "textarea" }, (text) => changeItem({ text }));
        input(controls, "Text color", item.color || (item.kind === "button" ? "#ffffff" : "#171717"), { type: "color" }, (color) => changeItem({ color }));
        if (item.kind === "button") {
          input(controls, "Link", item.href, {}, (href) => changeItem({ href }));
          input(controls, "Button background", item.background || "#171717", { type: "color" }, (background) => changeItem({ background }));
        } else {
          const alignment = document.createElement("div");
          alignment.className = "ve-design-tools";
          for (const align of ["left", "center", "right"]) {
            button(alignment, title(align), () => changeItem({ align }));
          }
          controls.append(alignment);
        }
      }
      if (device !== "desktop") {
        button(controls, "Reset to desktop layout", () => {
          const layouts = { ...item.layouts };
          delete layouts[device];
          changeItem({ layouts });
        });
      }
      button(controls, "Duplicate element", () => change({
        ...section, elements: [...elements, { ...item }],
      }, elements.length));
      button(controls, "Remove element", () => change({
        ...section, elements: elements.filter((_, i) => i !== index),
      }, Math.min(index, elements.length - 2)));
    }
    host.prepend(controls);
  }

  function bindCanvas(doc, select) {
    doc.addEventListener("keydown", (event) => {
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const direction = directions[event.key];
      const object = event.target;
      if (!direction || !object.matches?.(".design-section--editor .design-object")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const root = object.parentElement;
      const index = Number(object.dataset.designItem);
      const selection = select(root, index);
      if (!selection) return;
      const { section, device, commit } = selection;
      const elements = D.items(section);
      const item = elements[index];
      const box = D.geometry(item, device);
      const step = event.shiftKey ? 10 : 1;
      const x = Math.round((box.x + direction[0] * step / Math.max(1, root.offsetWidth) * 100) * 100) / 100;
      elements[index] = {
        ...item,
        layouts: { ...item.layouts, [device]: {
          ...item.layouts?.[device],
          x: D.clamp(x, 0, 100 - box.width), y: D.clamp(box.y + direction[1] * step, 0, 3000),
        } },
      };
      commit({ ...section, elements }, index);
      root.querySelectorAll(".design-object")[index]?.focus({ preventScroll: true });
    }, true);
    doc.addEventListener("dblclick", (event) => {
      const object = event.target.closest?.(".design-section--editor .design-object");
      if (!object || event.target.closest("button, textarea")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const index = Number(object.dataset.designItem);
      const selection = select(object.parentElement, index);
      if (!selection) return;
      const elements = D.items(selection.section);
      const item = elements[index];
      if (isMedia(item)) {
        window.VCMSMedia.open({
          kind: item.kind, multiple: false,
          onSelect: (urls) => {
            if (!urls[0]) return;
            elements[index] = { ...item, src: urls[0] };
            selection.commit({ ...selection.section, elements }, index);
          },
        });
        return;
      }
      const field = doc.createElement("textarea");
      field.className = "design-inline-edit";
      field.setAttribute("aria-label", "Edit " + item.kind + " text");
      field.value = item.text || "";
      let cancelled = false;
      field.addEventListener("keydown", (key) => {
        key.stopPropagation();
        cancelled = key.key === "Escape";
        if (cancelled || (key.key === "Enter" && (key.ctrlKey || key.metaKey))) {
          key.preventDefault();
          field.blur();
        }
      });
      field.addEventListener("blur", () => {
        field.remove();
        if (cancelled || field.value === item.text) return;
        elements[index] = { ...item, text: field.value };
        selection.commit({ ...selection.section, elements }, index);
      }, { once: true });
      object.append(field);
      field.focus();
      field.select();
    }, true);
    doc.addEventListener("pointerdown", (event) => {
      const object = event.target.closest?.(".design-section--editor .design-object");
      if (!object || event.button !== 0 || event.target.closest("textarea")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      object.focus({ preventScroll: true });
      const index = Number(object.dataset.designItem);
      const selection = select(object.parentElement, index);
      if (!selection) return;
      const { section, device, commit } = selection;
      const item = D.items(section)[index];
      const box = D.geometry(item, device);
      const root = object.parentElement;
      const scale = root.getBoundingClientRect().width / root.offsetWidth || 1;
      const edge = event.target.dataset.resizeEdge;
      const start = { x: event.clientX, y: event.clientY };
      let patch;
      object.setPointerCapture(event.pointerId);

      function move(pointer) {
        if (pointer.pointerId !== event.pointerId) return;
        const dx = pointer.clientX - start.x;
        const dy = pointer.clientY - start.y;
        if (!patch && Math.hypot(dx, dy) < 3) return;
        const step = pointer.shiftKey ? 1 : 4;
        const snap = (value) => Math.round(value / step) * step;
        const percent = (value) => Math.round(value / root.offsetWidth * 1000) / 10;
        if (edge) {
          const horizontal = percent(dx / scale);
          const vertical = Math.round(dy / scale);
          let { x, y, width, height } = box;
          if (edge.includes("w")) {
            x = D.clamp(box.x + horizontal, 0, box.x + box.width - 1);
            width += box.x - x;
          }
          if (edge.includes("e")) width = D.clamp(width + horizontal, 1, 100 - x);
          if (edge.includes("n")) {
            y = D.clamp(y + vertical, Math.max(0, box.y + height - 2000), Math.min(3000, box.y + height - 16));
            height += box.y - y;
          }
          if (edge.includes("s")) height = D.clamp(height + vertical, 16, 2000);
          patch = { x, y, width, height };
          object.style.left = patch.x + "%";
          object.style.top = patch.y + "px";
          object.style.width = patch.width + "%";
          object.style.height = patch.height + "px";
        } else {
          patch = {
            x: D.clamp(box.x + percent(snap(dx / scale)), 0, 100 - box.width),
            y: D.clamp(box.y + snap(dy / scale), 0, 3000),
          };
          object.style.left = patch.x + "%";
          object.style.top = patch.y + "px";
        }
      }

      function finish(pointer) {
        if (pointer.pointerId !== event.pointerId) return;
        object.removeEventListener("pointermove", move);
        object.removeEventListener("pointerup", finish);
        object.removeEventListener("lostpointercapture", finish);
        for (const property of ["width", "height", "left", "top"]) object.style.removeProperty(property);
        if (!patch || pointer.type !== "pointerup") return;
        const elements = D.items(section);
        elements[index] = { ...item, layouts: { ...item.layouts, [device]: { ...item.layouts?.[device], ...patch } } };
        commit({ ...section, elements }, index);
      }
      object.addEventListener("pointermove", move);
      object.addEventListener("pointerup", finish);
      object.addEventListener("lostpointercapture", finish);
    }, true);
  }

  window.CALDesignControls = { panel, bindCanvas };
})();
