(function () {
  "use strict";

  const { handles, clamp } = window.CALDesign;

  function bind(doc, resolve) {
    const win = doc.defaultView;
    const overlay = doc.createElement("div");
    overlay.className = "ve-media-resize";
    overlay.hidden = true;
    for (const edge of handles) {
      const handle = doc.createElement("span");
      handle.className = "design-resize";
      handle.dataset.resizeEdge = edge;
      overlay.append(handle);
    }
    doc.body.append(overlay);
    let selected;
    let moving = false;
    const observer = new win.ResizeObserver(position);

    function position() {
      const target = selected?.clip || selected?.media;
      const rect = target?.isConnected && target.getBoundingClientRect();
      overlay.hidden = !rect || !rect.width || !rect.height;
      if (overlay.hidden) return;
      Object.assign(overlay.style, {
        left: rect.left + "px", top: rect.top + "px",
        width: rect.width + "px", height: rect.height + "px",
      });
    }

    doc.addEventListener("click", (event) => {
      if (moving || overlay.contains(event.target)) return;
      const media = event.target.closest("img, video");
      if (selected?.media === media && !overlay.hidden) return;
      observer.disconnect();
      selected = media && resolve(media);
      if (selected) {
        observer.observe(selected.clip || media);
        window.requestAnimationFrame(position);
      }
      position();
    }, true);

    win.addEventListener("scroll", position, true);
    win.addEventListener("resize", position);

    overlay.addEventListener("pointerdown", (event) => {
      const edge = event.target.dataset.resizeEdge;
      if (!selected || !edge || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      moving = true;

      const { media, frame, clip, zoom, apply } = selected;
      const originalStyle = frame.getAttribute("style");
      const rect = (clip || media).getBoundingClientRect();
      const scale = rect.width / ((clip || media).offsetWidth || rect.width) || 1;
      let available = rect.width;
      if (!clip) {
        // Measure the actual slot, including the span assigned by a gallery grid.
        frame.style.width = frame.style.maxWidth = "100%";
        available = frame.getBoundingClientRect().width || rect.width;
        restore();
      }
      const initialX = event.clientX;
      const initialY = event.clientY;
      const sideX = edge.includes("e") ? 1 : edge.includes("w") ? -1 : 0;
      const sideY = edge.includes("s") ? 1 : edge.includes("n") ? -1 : 0;
      const handle = event.target;
      handle.setPointerCapture(event.pointerId);
      let value;

      function restore() {
        if (originalStyle === null) frame.removeAttribute("style");
        else frame.setAttribute("style", originalStyle);
      }

      function move(pointer) {
        if (pointer.pointerId !== event.pointerId) return;
        const dx = (pointer.clientX - initialX) * sideX;
        const dy = (pointer.clientY - initialY) * sideY;
        if (!value && Math.hypot(dx, dy) < 2) return;
        if (clip) {
          const change = (dx / rect.width + dy / rect.height) / (sideX && sideY ? 2 : 1);
          value = clamp(Math.round(zoom() + 200 * change), 100, 400);
          media.style.transform = `scale(${value / 100})`;
        } else {
          const width = clamp(Math.round((rect.width + dx) / available * 1000) / 10, 10, 100);
          let height = (rect.height + dy) / scale;
          if (pointer.shiftKey && sideX && sideY) height = rect.height * (width * available / 100) / rect.width / scale;
          height = clamp(Math.round(height), 16, 2000);
          value = { image_width: width, image_height: height };
          frame.style.width = frame.style.maxWidth = width + "%";
          frame.style.setProperty("--cal-media-height", height + "px");
        }
        position();
      }

      function finish(pointer) {
        if (pointer.pointerId !== event.pointerId) return;
        moving = false;
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", finish);
        handle.removeEventListener("lostpointercapture", finish);
        restore();
        if (value && pointer.type === "pointerup") apply(value);
        position();
      }
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", finish);
      handle.addEventListener("lostpointercapture", finish);
    });
  }

  window.CALMediaResize = { bind };
})();
