(() => {
  const METHOD_LABELS = {
    gt: "Ground truth",
    water4dgs: "Water-4DGS",
    deformable: "Deformable 3DGS",
    seaanchor: "SeaAnchor-GS",
    watersplat: "WaterSplatting",
  };

  const DEFAULT_LEFT = "gt";
  const DEFAULT_RIGHT = "water4dgs";

  const els = {
    tabs: document.getElementById("scene-tabs"),
    left: document.getElementById("left-method"),
    right: document.getElementById("right-method"),
    swap: document.getElementById("swap-methods"),
    slider: document.getElementById("compare-slider"),
    overlay: document.getElementById("cmp-overlay"),
    handle: document.getElementById("cmp-handle"),
    imgL: document.getElementById("cmp-left"),
    imgR: document.getElementById("cmp-right"),
    labelL: document.getElementById("label-left"),
    labelR: document.getElementById("label-right"),
    frameId: document.getElementById("frame-id"),
    temporal: document.getElementById("temporal-view"),
    range: document.getElementById("temporal-range"),
    temporalLabel: document.getElementById("temporal-label"),
    filmstrip: document.getElementById("filmstrip"),
    copy: document.getElementById("copy-bib"),
    bib: document.getElementById("bib"),
  };

  let manifest = null;
  let sceneId = null;
  let pos = 0.5;
  let dragging = false;

  const sceneOf = (id) => manifest.scenes.find((s) => s.id === id);

  function fillMethodSelect(select, preferred) {
    select.innerHTML = "";
    const scene = sceneOf(sceneId);
    Object.keys(METHOD_LABELS).forEach((key) => {
      if (!scene.methods[key]) return;
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = METHOD_LABELS[key];
      select.appendChild(opt);
    });
    if ([...select.options].some((o) => o.value === preferred)) {
      select.value = preferred;
    }
  }

  function setSlider(value) {
    pos = Math.min(0.98, Math.max(0.02, value));
    const pct = `${pos * 100}%`;
    els.overlay.style.width = pct;
    els.handle.style.left = pct;
    const width = els.slider.clientWidth || 1;
    els.imgL.style.setProperty("--slider-width", `${width}px`);
    els.imgL.style.width = `${width}px`;
  }

  function syncCompare() {
    const scene = sceneOf(sceneId);
    const left = els.left.value;
    const right = els.right.value;
    els.imgL.src = scene.methods[left].file;
    els.imgR.src = scene.methods[right].file;
    els.labelL.textContent = METHOD_LABELS[left];
    els.labelR.textContent = METHOD_LABELS[right];
    requestAnimationFrame(() => setSlider(pos));
  }

  function syncTemporal(index = 0) {
    const scene = sceneOf(sceneId);
    const frames = scene.temporal || [];
    if (!frames.length) return;
    const i = Math.max(0, Math.min(frames.length - 1, index));
    els.range.max = String(frames.length - 1);
    els.range.value = String(i);
    els.temporal.src = frames[i];
    els.temporalLabel.textContent = `frame ${i} / ${frames.length - 1}`;
    [...els.filmstrip.querySelectorAll("button")].forEach((btn, idx) => {
      btn.setAttribute("aria-current", idx === i ? "true" : "false");
    });
  }

  function buildFilmstrip() {
    const scene = sceneOf(sceneId);
    els.filmstrip.innerHTML = "";
    (scene.temporal || []).forEach((src, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.title = `Frame ${idx}`;
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      btn.appendChild(img);
      btn.addEventListener("click", () => syncTemporal(idx));
      els.filmstrip.appendChild(btn);
    });
  }

  function selectScene(id) {
    sceneId = id;
    [...els.tabs.querySelectorAll(".tab")].forEach((tab) => {
      tab.setAttribute("aria-selected", tab.dataset.scene === id ? "true" : "false");
    });
    fillMethodSelect(els.left, els.left.value || DEFAULT_LEFT);
    fillMethodSelect(els.right, els.right.value || DEFAULT_RIGHT);
    if (!els.left.value) els.left.value = DEFAULT_LEFT;
    if (!els.right.value) els.right.value = DEFAULT_RIGHT;
    if (els.left.value === els.right.value) {
      els.right.value = DEFAULT_RIGHT;
      if (els.left.value === els.right.value) {
        const alt = [...els.right.options].find((o) => o.value !== els.left.value);
        if (alt) els.right.value = alt.value;
      }
    }
    buildFilmstrip();
    syncCompare();
    syncTemporal(Number(els.range.value) || 0);
  }

  function pointerRatio(event) {
    const rect = els.slider.getBoundingClientRect();
    const x = ("touches" in event ? event.touches[0].clientX : event.clientX) - rect.left;
    return x / rect.width;
  }

  function onPointerDown(event) {
    dragging = true;
    els.slider.setPointerCapture?.(event.pointerId);
    setSlider(pointerRatio(event));
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!dragging) return;
    setSlider(pointerRatio(event));
  }

  function onPointerUp() {
    dragging = false;
  }

  async function init() {
    const res = await fetch("assets/manifest.json");
    manifest = await res.json();
    els.frameId.textContent = manifest.frame;

    manifest.scenes.forEach((scene, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab";
      btn.dataset.scene = scene.id;
      btn.textContent = scene.label;
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => selectScene(scene.id));
      els.tabs.appendChild(btn);
      if (idx === 0) sceneId = scene.id;
    });

    selectScene(sceneId || manifest.scenes[0].id);

    els.left.addEventListener("change", syncCompare);
    els.right.addEventListener("change", syncCompare);
    els.swap.addEventListener("click", () => {
      const a = els.left.value;
      els.left.value = els.right.value;
      els.right.value = a;
      syncCompare();
    });
    els.range.addEventListener("input", () => syncTemporal(Number(els.range.value)));

    els.slider.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    els.slider.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") setSlider(pos - 0.04);
      if (event.key === "ArrowRight") setSlider(pos + 0.04);
    });
    window.addEventListener("resize", () => setSlider(pos));

    els.copy.addEventListener("click", async () => {
      const text = els.bib.textContent;
      try {
        await navigator.clipboard.writeText(text);
        els.copy.textContent = "Copied";
        setTimeout(() => { els.copy.textContent = "Copy BibTeX"; }, 1200);
      } catch (_) {
        els.copy.textContent = "Select & copy manually";
      }
    });
  }

  init().catch((err) => {
    console.error(err);
    els.tabs.textContent = "Failed to load assets/manifest.json";
  });
})();
