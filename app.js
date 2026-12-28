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
    videoTabs: document.getElementById("video-tabs"),
    video: document.getElementById("scene-video"),
    videoCaption: document.getElementById("video-caption"),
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
    lightbox: document.getElementById("lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxClose: document.getElementById("lightbox-close"),
  };

  let manifest = null;
  let sceneId = null;
  let videoId = null;
  let pos = 0.5;
  let dragging = false;

  const sceneOf = (id) => manifest.scenes.find((s) => s.id === id);
  const compareScenes = () => manifest.scenes.filter((scene) => scene.compare);
  const videoScenes = () => manifest.videos || [];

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

  function selectVideo(id) {
    const clip = videoScenes().find((item) => item.id === id) || videoScenes()[0];
    if (!clip) return;
    videoId = clip.id;
    [...els.videoTabs.querySelectorAll(".thumb")].forEach((tab) => {
      tab.setAttribute("aria-selected", tab.dataset.scene === clip.id ? "true" : "false");
    });
    els.video.src = clip.file;
    els.video.poster = clip.poster || "";
    els.videoCaption.textContent = clip.caption;
    els.video.play().catch(() => {});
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
    syncCompare();
  }

  function pointerRatio(event) {
    const rect = els.slider.getBoundingClientRect();
    const x = ("touches" in event ? event.touches[0].clientX : event.clientX) - rect.left;
    return x / rect.width;
  }

  function openLightbox(src, alt) {
    els.lightboxImg.src = src;
    els.lightboxImg.alt = alt || "";
    els.lightbox.hidden = false;
  }

  function closeLightbox() {
    els.lightbox.hidden = true;
    els.lightboxImg.src = "";
  }

  async function init() {
    const res = await fetch("assets/manifest.json");
    manifest = await res.json();
    els.frameId.textContent = manifest.frame;

    videoScenes().forEach((clip, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thumb";
      btn.dataset.scene = clip.id;
      btn.setAttribute("role", "tab");
      const img = document.createElement("img");
      img.src = clip.poster;
      img.alt = "";
      const label = document.createElement("span");
      label.textContent = clip.label;
      btn.append(img, label);
      btn.addEventListener("click", () => selectVideo(clip.id));
      els.videoTabs.appendChild(btn);
      if (idx === 0) videoId = clip.id;
    });
    selectVideo(videoId || videoScenes()[0].id);

    compareScenes().forEach((scene, idx) => {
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
    selectScene(sceneId || compareScenes()[0].id);

    els.left.addEventListener("change", syncCompare);
    els.right.addEventListener("change", syncCompare);
    els.swap.addEventListener("click", () => {
      const a = els.left.value;
      els.left.value = els.right.value;
      els.right.value = a;
      syncCompare();
    });

    els.slider.addEventListener("pointerdown", (event) => {
      dragging = true;
      els.slider.setPointerCapture?.(event.pointerId);
      setSlider(pointerRatio(event));
      event.preventDefault();
    });
    window.addEventListener("pointermove", (event) => {
      if (dragging) setSlider(pointerRatio(event));
    });
    window.addEventListener("pointerup", () => { dragging = false; });
    els.slider.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") setSlider(pos - 0.04);
      if (event.key === "ArrowRight") setSlider(pos + 0.04);
    });
    window.addEventListener("resize", () => setSlider(pos));

    document.querySelectorAll(".zoomable img").forEach((img) => {
      img.addEventListener("click", () => openLightbox(img.src, img.alt));
    });
    els.lightboxClose.addEventListener("click", closeLightbox);
    els.lightbox.addEventListener("click", (event) => {
      if (event.target === els.lightbox) closeLightbox();
    });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLightbox();
    });
  }

  init().catch((err) => {
    console.error(err);
    els.tabs.textContent = "Failed to load assets/manifest.json";
  });
})();
