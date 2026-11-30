/* ==========================================================================
   House Exterior — Interactive Vector Elevations Viewer Engine
   Calibrated to 1/4" = 1'-0" (18.0 SVG units = 1 foot; y = 0 is 1st Fl 0'-0")
   ========================================================================== */
(function () {
  "use strict";

  const UNITS_PER_FOOT = 18.0;
  const SVG_NS = "http://www.w3.org/2000/svg";

  // Architectural Datum Elevations (in feet above First Floor 0'-0")
  const DATUMS = [
    { label: "ROOF PEAK · +29'-7½\"",  ft: 533.2 / 18       },
    { label: "T.O.P. · +20'-9⅜\"",     ft: 20 + 9.375 / 12  },
    { label: "2ND FLOOR · +11'-8¼\"",  ft: 11 + 8.25 / 12   },
    { label: "1ST FLOOR · 0'-0\"",     ft: 0                },
    { label: "ADU FLOOR · -1'-6\"",    ft: -1.5             },
  ];

  // Board layout positions for "all" 4-side presentation view (identical 1/4"=1'-0" scale)
  const BOARD_SLOTS = [
    { key: "north", tx: -660, ty: 0,    label: "NORTH ELEVATION", code: "A3.0-1 · FRONT FACADE" },
    { key: "south", tx:  660, ty: 0,    label: "SOUTH ELEVATION", code: "A3.1-3 · REAR / ADU-END FACADE" },
    { key: "east",  tx:    0, ty: 740,  label: "EAST ELEVATION",  code: "A3.0-2 · COURTYARD & GARAGE FACADE" },
    { key: "west",  tx:    0, ty: 1480, label: "WEST ELEVATION",  code: "A3.1-4 · BACK & CARPORT FACADE" },
  ];

  const VIEW_META = {
    all:   { label: "ALL 4 ELEVATIONS · A3.0 / A3.1", box: { x: -1310, y: -570, w: 2620, h: 2210 } },
    north: { label: "A3.0-1 · NORTH ELEVATION",       box: null },
    east:  { label: "A3.0-2 · EAST ELEVATION",        box: null },
    south: { label: "A3.1-3 · SOUTH ELEVATION",       box: null },
    west:  { label: "A3.1-4 · WEST ELEVATION",        box: null },
  };

  // Curated Facade Detail Zoom Presets (coordinates in normalized y=0 first-floor space)
  const FOCUS_PRESETS = {
    entry:        { view: "north", box: { x: -460, y: -260, w: 720, h: 320 } },
    courtyard:    { view: "east",  box: { x:  140, y: -270, w: 940, h: 330 } },
    bnb:          { view: "east",  box: { x: -140, y: -550, w: 1200, h: 420 } },
    "patio-garage":{ view: "east", box: { x: -640, y: -270, w: 860, h: 340 } },
    "adu-south":  { view: "south", box: { x: -340, y: -540, w: 860, h: 600 } },
    skylight:     { view: "west",  box: { x: -1060, y: -555, w: 1220, h: 460 } },
  };

  // Complete Glazing & Exterior Opening Schedule (Sheet A2.3)
  const GLAZING_SCHEDULE = [
    ["A", "1'-6\"",  "5'-0\"",   "2", "FG",          "North facade fixed glass"],
    ["B", "1'-6\"",  "10'-0\"",  "2", "FG",          "South facade tall fixed (ADU)"],
    ["C", "3'-0\"",  "10'-0\"",  "1", "FG",          "Dining, north-facing toward pool (not visible on A3.0/A3.1)"],
    ["D", "2'-9\"",  "7'-0\"",   "4", "FG CURVED",   "East courtyard curved dining bay"],
    ["E", "3'-0\"",  "10'-0\"",  "1", "FG",          "West facade full-height fixed"],
    ["F", "5'-0\"",  "3'-0\"",   "1", "FG",          "Bath 1 fixed (not visible on A3.0/A3.1)"],
    ["G", "3'-0\"",  "5'-0\"",   "3", "CSMT",        "West facade casements (Office & ADU)"],
    ["H", "5'-6\"",  "2'-0\"",   "1", "FG",          "West ADU clerestory"],
    ["I", "1'-6\"",  "6'-0\"",   "4", "FG",          "North & West tall vertical fixed"],
    ["J", "3'-0\"",  "9'-0\"",   "1", "FG",          "East 2nd-floor tall fixed"],
    ["K", "4'-0\"",  "3'-0\"",   "2", "FG",          "East 2nd-floor horizontal band"],
    ["L", "10'-0\"", "3'-0\"",   "1", "FG",          "East 2nd-floor wide panoramic"],
    ["M", "3'-0\"",  "9'-0\"",   "2", "CSMT",        "East 2nd-floor tall casements"],
    ["N", "9'-0\"",  "6'-0\"",   "1", "3-PNL SLIDER","South 2nd-floor primary slider"],
    ["O", "9'-0\"",  "2'-0\"",   "1", "AWN",         "West 2nd-floor primary closet awning clerestory"],
    ["P", "7'-2\"",  "3'-0\"",   "1", "FG",          "West 2nd-floor Bath 3"],
    ["Q", "3'-0\"",  "3'-0\"",   "1", "CSMT",        "West 2nd-floor Bath 3 WC casement"],
    ["R", "5'-0\"",  "3'-0\"",   "1", "FG",          "West 2nd-floor Bath 2 fixed"],
    ["S", "3'-0\"",  "6'-0\"",   "1", "CSMT",        "West 2nd-floor Game Room casement"],
    ["T", "1'-9½\"", "5'-10¾\"", "1", "SKYLIGHT",    "West roof slope flat skylight"],
    ["U", "12'-0\"", "2'-0\"",   "1", "GLASS BLOCK", "Mud room transom into screened patio"],
    ["V", "1'-4\"",  "10'-0\"",  "5", "GLASS BLOCK", "North & East 10' tall glass-block strips"],
  ];

  // Calibrated 1/4" = 1'-0" SVG world coordinates for each orthographic 2D render (y=0 is 1st Fl 0'-0")
  const RENDER_RECTS = {
    north: { src: "renders/north.jpg?v=5", x: -611.76,  y: -569.23, w: 1139.77, h: 628.81,  clipW: 1180 },
    east:  { src: "renders/east.jpg?v=5",  x: -1179.79, y: -865.28, w: 2346.59, h: 1108.85, clipW: 2320 },
    south: { src: "renders/south.jpg?v=5", x: -432.00,  y: -570.82, w: 1012.00, h: 654.96,  clipW: 1180 },
    west:  { src: "renders/west.jpg?v=5",  x: -1173.00, y: -774.13, w: 2215.00, h: 943.66,  clipW: 2320 },
  };

  const R3D_BASE = "https://mikegofficial.github.io/3d-render";
  const GALLERY_ITEMS = [
    // Exterior (5)
    { category: "exterior", badge: "A3.0-1 · NORTH", title: "North Front Orthographic Elevation", subtitle: "Curved Iron Ore vertical brick entry, twin 10' glass-block slots V, black B&B channel & 4:12 overhang", image: "renders/north.jpg?v=5", viewKey: "north" },
    { category: "exterior", badge: "A3.0-2 · EAST",  title: "East Courtyard, Garage & ADU Elevation", subtitle: "2nd-story matte black Board & Batten band, arched steel pool doors 108, curved dining bay D & ADU brick", image: "renders/east.jpg?v=5", viewKey: "east" },
    { category: "exterior", badge: "A3.1-3 · SOUTH", title: "South ADU & Vaulted Primary Elevation", subtitle: "ADU south slots B & 3-bay glazed door 301, curved brick corner, 9'×6' primary slider N & black B&B panel", image: "renders/south.jpg?v=5", viewKey: "south" },
    { category: "exterior", badge: "A3.1-4 · WEST",  title: "West Standing-Seam Roof, Carport & ADU", subtitle: "4:12 standing-seam roof w/ Skylight T, clerestory awning O, open carport breezeway & ADU shed roof", image: "renders/west.jpg?v=5", viewKey: "west" },
    { category: "exterior", badge: "A1.0 · COURTYARD", title: "East Courtyard & Raised D-Pool", subtitle: "Dragon-scale tiled raised D-shaped plunge pool, breeze-block screen & twin arched living room doors", image: "renders/pool-courtyard.jpg?v=5", walkUrl: `${R3D_BASE}/?room=pool-courtyard` },
    // 2nd Floor (6)
    { category: "second", badge: "2ND FL · A2.1", title: "Vaulted Primary Bedroom", subtitle: "4:12 wood ceiling, gothic damask wallpaper on curved SE wall, fluted walnut arch & twin pocket doors 207/208", image: `${R3D_BASE}/assets/primary-bedroom.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=primary-bdrm&walk=1` },
    { category: "second", badge: "2ND FL · A5.2", title: "Primary Bath Sanctuary (Bath 3)", subtitle: "72\" black clawfoot tub under Skylight T, B&W star-and-cross mosaic floor & double walk-in shower", image: `${R3D_BASE}/assets/primary-bath.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=bath-3&walk=1` },
    { category: "second", badge: "2ND FL · A2.1", title: "Primary Walk-In Closet", subtitle: "18'-6\" dark stained walnut custom wardrobe under 9'×2' operable clerestory awning window O", image: `${R3D_BASE}/assets/primary-closet.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=primary-clst&walk=1` },
    { category: "second", badge: "2ND FL · A5.2", title: "Upstairs Laundry & Utility Room", subtitle: "Side-by-side graphite washer/dryer + steam closet, leathered Infiniti Black counter & pull-out hamper", image: `${R3D_BASE}/assets/laundry-room.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=laundry&walk=1` },
    { category: "second", badge: "2ND FL · A2.1", title: "Upstairs Game Room", subtitle: "9' perimeter LED cove, tambour reed wainscot, 3D sculpted wave wall & built-in dual workstation", image: `${R3D_BASE}/assets/game-room.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=game-room&walk=1` },
    { category: "second", badge: "2ND FL · A5.2", title: "Game Bath (Bath 2)", subtitle: "Bijoux Black terrazzo 24\"×48\" slabs, glass-brick walk-in shower & clerestory window R", image: `${R3D_BASE}/assets/game-bath.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=bath-2&walk=1` },
    // 1st Floor & ADU (10)
    { category: "first", badge: "1ST FL · A5.2", title: "Front Entry & Curved Stair", subtitle: "Diagonal B&W checkerboard tile, curved stair wall w/ walnut rail & wide-fluted stained walnut arch", image: `${R3D_BASE}/assets/entry-stair.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=entry&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Reading Nook", subtitle: "Moody gothic wallpaper, floor-to-ceiling collectibles shelving, twin 10' glass blocks V & linear hearth", image: `${R3D_BASE}/assets/reading-nook.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=reading-nook&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Pool / Powder Bath", subtitle: "Full-height Marigold metallic tile, floating stone vanity, pocket door 104 & courtyard pool door 105", image: `${R3D_BASE}/assets/pool-bath.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=powder&walk=1` },
    { category: "first", badge: "1ST FL · A2.0", title: "Study / Downstairs Office", subtitle: "Arched walnut door 101, floating corner workstation, 59\" live-edge shelves & moody rich wall palette", image: `${R3D_BASE}/assets/office-study.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=office&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Office Bath (Bath 1)", subtitle: "3D sculpted black chevron shower tile, emerald porcelain floor & remnant Avocatus stone vanity", image: `${R3D_BASE}/assets/office-bath.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=bath-1&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Living Room & Courtyard Arches", subtitle: "12'×10' arched black steel French doors & sidelites (108), variegated wood slats & sunken lounge", image: `${R3D_BASE}/assets/living-arches.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=living&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Kitchen & Avocatus Quartzite Island", subtitle: "10'-4\" Avocatus green quartzite island w/ tambour reed base, vertical black-stained walnut & dark bronze", image: `${R3D_BASE}/assets/kitchen-avocatus.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=kitchen&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Curved Dining Banquette", subtitle: "Built-in Crypton curved bench beneath 4× curved windows D, Wenge table & 3× faceted pendants", image: `${R3D_BASE}/assets/dining-banquette.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=dining&walk=1` },
    { category: "first", badge: "1ST FL · A5.1", title: "Mud Room, Pantry & Dog Station", subtitle: "12'×2' glass-block ribbon U, matte Fenix & walnut pantry, U.C. dog kennel & recessed bowl alcove", image: `${R3D_BASE}/assets/mud-room.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=mud-room&walk=1` },
    { category: "first", badge: "DETACHED ADU · A5.2", title: "Detached Rear ADU Living & Kitchenette", subtitle: "Two-tone matte Fenix cabinetry, Black Diamond stone, stainless suite & twin 10' glass-block slots V", image: `${R3D_BASE}/assets/adu-suite.jpg?v=5`, walkUrl: `${R3D_BASE}/?room=adu-living&walk=1` },
  ];

  const state = {
    view: "all",
    mode: "cad", // "cad" | "render" | "compare"
    compareType: "wipe", // "wipe" | "blend"
    comparePct: 50,
    theme: "paper",
    showDatums: false,
    showShadows: true,
    vb: { x: -1310, y: -570, w: 2620, h: 2210 },
    measuring: false,
    measureMode: "dist",
    measureDraft: [],
    mouseWorld: null,
    shiftDown: false,
    measurements: [],
  };

  const svg = document.getElementById("elev-svg");
  const viewport = document.getElementById("viewport");
  const defsEl = document.getElementById("elev-defs");
  const renderClipDefs = document.getElementById("render-clip-defs");
  const rendersSlot = document.getElementById("slot-renders");
  const stageEl = document.getElementById("elev-stage");
  const wipeSlot = document.getElementById("slot-wipe-line");
  const datumsSlot = document.getElementById("slot-datums");
  const measureSlot = document.getElementById("slot-measurements");

  // ========================================================================
  // 1. Mount Vector Definitions, Calibrated 2D Renders & Compare Overlay
  // ========================================================================
  function initDefs() {
    const data = window.EXTERIOR_LAYERS;
    if (!data) return;
    let allDefs = "";
    ["north", "east", "south", "west"].forEach((k) => {
      if (!data[k]) return;
      allDefs += data[k].defs;
      VIEW_META[k].box = data[k].box;
    });
    defsEl.innerHTML = allDefs;
  }

  function makeBoardCaption(slot) {
    const captionG = document.createElementNS(SVG_NS, "g");
    captionG.setAttribute("style", "cursor:pointer");
    const ruleW = slot.key === "east" || slot.key === "west" ? 2100 : 1080;
    const rule = document.createElementNS(SVG_NS, "line");
    rule.setAttribute("x1", -ruleW / 2);
    rule.setAttribute("x2", ruleW / 2);
    rule.setAttribute("y1", 86);
    rule.setAttribute("y2", 86);
    rule.setAttribute("class", "board-rule");
    captionG.appendChild(rule);

    const title = document.createElementNS(SVG_NS, "text");
    title.setAttribute("x", -ruleW / 2);
    title.setAttribute("y", 114);
    title.setAttribute("font-size", "22");
    title.setAttribute("class", "board-title");
    title.textContent = slot.label;
    captionG.appendChild(title);

    const sub = document.createElementNS(SVG_NS, "text");
    sub.setAttribute("x", ruleW / 2);
    sub.setAttribute("y", 114);
    sub.setAttribute("font-size", "16");
    sub.setAttribute("text-anchor", "end");
    sub.setAttribute("class", "board-sub");
    sub.textContent = `${slot.code} · CLICK TO ISOLATE`;
    captionG.appendChild(sub);

    captionG.addEventListener("click", () => setView(slot.key, true));
    return captionG;
  }

  function createCalibratedRenderImage(key, clipId) {
    const r = RENDER_RECTS[key];
    const img = document.createElementNS(SVG_NS, "image");
    img.setAttribute("href", r.src);
    img.setAttribute("x", r.x);
    img.setAttribute("y", r.y);
    img.setAttribute("width", r.w);
    img.setAttribute("height", r.h);
    img.setAttribute("preserveAspectRatio", "none");
    if (clipId) img.setAttribute("clip-path", `url(#${clipId})`);
    return img;
  }

  function updateCompareVisuals() {
    wipeSlot.innerHTML = "";
    stageEl.style.opacity = "1";
    stageEl.removeAttribute("clip-path");
    rendersSlot.removeAttribute("clip-path");

    const cmpBanner = document.getElementById("compare-banner");
    cmpBanner?.classList.toggle("visible", state.mode === "compare");

    const subEl = document.getElementById("hud-mode-sub");
    if (subEl) {
      subEl.textContent =
        state.mode === "render"
          ? "1/4\" = 1'-0\" · 2D ORTHO RENDER"
          : state.mode === "compare"
          ? "1/4\" = 1'-0\" · CAD + RENDER COMPARE"
          : "1/4\" = 1'-0\" · TRUE VECTOR";
    }

    if (state.mode === "cad") {
      rendersSlot.style.display = "none";
      stageEl.style.display = "";
      return;
    }

    if (state.mode === "render") {
      rendersSlot.style.display = "";
      stageEl.style.display = "none";
      return;
    }

    // Compare mode
    rendersSlot.style.display = "";
    stageEl.style.display = "";

    const lbl = document.getElementById("compare-slider-lbl");
    if (state.compareType === "blend") {
      stageEl.style.opacity = (state.comparePct / 100).toFixed(2);
      if (lbl) lbl.textContent = `CAD: ${state.comparePct}%`;
      return;
    }

    if (lbl) lbl.textContent = `Split: ${state.comparePct}%`;
    const box = VIEW_META[state.view].box;
    const minX = box.x - 160;
    const maxX = box.x + box.w + 160;
    const minY = box.y - 260;
    const maxY = box.y + box.h + 260;
    const splitX = box.x + (box.w * state.comparePct) / 100;

    document.getElementById("wipe-left-clip")?.remove();
    document.getElementById("wipe-right-clip")?.remove();
    renderClipDefs.insertAdjacentHTML(
      "beforeend",
      `<clipPath id="wipe-left-clip"><rect x="${minX}" y="${minY}" width="${Math.max(0, splitX - minX)}" height="${maxY - minY}" /></clipPath>
       <clipPath id="wipe-right-clip"><rect x="${splitX}" y="${minY}" width="${Math.max(0, maxX - splitX)}" height="${maxY - minY}" /></clipPath>`
    );
    rendersSlot.setAttribute("clip-path", "url(#wipe-left-clip)");
    stageEl.setAttribute("clip-path", "url(#wipe-right-clip)");

    const rect = viewport.getBoundingClientRect();
    const u = rect.width ? state.vb.w / rect.width : 1.5;
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", splitX);
    line.setAttribute("x2", splitX);
    line.setAttribute("y1", state.vb.y);
    line.setAttribute("y2", state.vb.y + state.vb.h);
    line.setAttribute("stroke", "var(--ui-accent)");
    line.setAttribute("stroke-width", (2.2 * u).toFixed(2));
    wipeSlot.appendChild(line);

    const badgeY = state.vb.y + 76 * u;
    const bw = 134 * u, bh = 22 * u;
    const pill = document.createElementNS(SVG_NS, "rect");
    pill.setAttribute("x", splitX - bw / 2);
    pill.setAttribute("y", badgeY - bh / 2);
    pill.setAttribute("width", bw);
    pill.setAttribute("height", bh);
    pill.setAttribute("rx", 5 * u);
    pill.setAttribute("fill", "var(--ui-accent)");
    wipeSlot.appendChild(pill);

    const ptxt = document.createElementNS(SVG_NS, "text");
    ptxt.setAttribute("x", splitX);
    ptxt.setAttribute("y", badgeY);
    ptxt.setAttribute("text-anchor", "middle");
    ptxt.setAttribute("dominant-baseline", "central");
    ptxt.setAttribute("fill", "#ffffff");
    ptxt.setAttribute("font-family", "monospace");
    ptxt.setAttribute("font-weight", "700");
    ptxt.setAttribute("font-size", (10 * u).toFixed(2));
    ptxt.textContent = "◀ RENDER | CAD ▶";
    wipeSlot.appendChild(ptxt);
  }

  function renderStage() {
    const data = window.EXTERIOR_LAYERS;
    if (!data) return;
    stageEl.innerHTML = "";
    rendersSlot.innerHTML = "";
    renderClipDefs.innerHTML = "";

    if (state.view === "all") {
      BOARD_SLOTS.forEach((slot) => {
        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("transform", `translate(${slot.tx},${slot.ty})`);
        g.innerHTML = data[slot.key].body;
        g.appendChild(makeBoardCaption(slot));
        stageEl.appendChild(g);

        const cw = RENDER_RECTS[slot.key].clipW;
        const cid = `slot-clip-${slot.key}`;
        renderClipDefs.innerHTML += `<clipPath id="${cid}"><rect x="${-cw / 2}" y="-565" width="${cw}" height="640" rx="8" /></clipPath>`;
        const rg = document.createElementNS(SVG_NS, "g");
        rg.setAttribute("transform", `translate(${slot.tx},${slot.ty})`);
        rg.appendChild(createCalibratedRenderImage(slot.key, cid));
        rg.appendChild(makeBoardCaption(slot));
        rendersSlot.appendChild(rg);
      });
    } else {
      stageEl.innerHTML = data[state.view].body;
      rendersSlot.appendChild(createCalibratedRenderImage(state.view, null));
    }

    stageEl.classList.toggle("hide-shadows", !state.showShadows);
    updateCompareVisuals();
    renderDatums();
    document.getElementById("hud-sheet").textContent = VIEW_META[state.view].label;

    document.querySelectorAll(".sheet-tab").forEach((btn) => {
      const active = btn.dataset.view === state.view;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });
    document.getElementById("btn-quick-render")?.classList.toggle("active", state.mode === "render");
    document.getElementById("btn-quick-compare")?.classList.toggle("active", state.mode === "compare");
  }

  function setMode(nextMode) {
    if (!["cad", "render", "compare"].includes(nextMode)) return;
    state.mode = nextMode;
    renderStage();
  }

  // ========================================================================
  // 2. Architectural Datum Guide Lines Overlay
  // ========================================================================
  function renderDatums() {
    datumsSlot.innerHTML = "";
    if (!state.showDatums) return;

    const rect = viewport.getBoundingClientRect();
    const unitPerPx = rect.width ? state.vb.w / rect.width : 1.5;
    const fontSize = 10.5 * unitPerPx;

    const rowBaselines = state.view === "all" ? [0, 740, 1480] : [0];
    const spanHalf = state.view === "all" ? 1320 : (VIEW_META[state.view].box.w / 2 + 120);

    rowBaselines.forEach((baseY) => {
      DATUMS.forEach((d) => {
        const y = baseY - d.ft * UNITS_PER_FOOT;
        const line = document.createElementNS(SVG_NS, "line");
        line.setAttribute("x1", -spanHalf);
        line.setAttribute("x2", spanHalf);
        line.setAttribute("y1", y.toFixed(1));
        line.setAttribute("y2", y.toFixed(1));
        line.setAttribute("class", "datum-line");
        datumsSlot.appendChild(line);

        if (state.view !== "all" || baseY === 0) {
          const padX = 6 * unitPerPx;
          const h = 17 * unitPerPx;
          const w = d.label.length * fontSize * 0.62 + padX * 2;
          const xLeft = -spanHalf + 10 * unitPerPx;

          const bg = document.createElementNS(SVG_NS, "rect");
          bg.setAttribute("x", xLeft);
          bg.setAttribute("y", y - h / 2);
          bg.setAttribute("width", w);
          bg.setAttribute("height", h);
          bg.setAttribute("rx", 3 * unitPerPx);
          bg.setAttribute("class", "datum-pill-bg");
          datumsSlot.appendChild(bg);

          const txt = document.createElementNS(SVG_NS, "text");
          txt.setAttribute("x", xLeft + padX);
          txt.setAttribute("y", y);
          txt.setAttribute("font-size", fontSize);
          txt.setAttribute("class", "datum-pill-text");
          txt.textContent = d.label;
          datumsSlot.appendChild(txt);
        }
      });
    });
  }

  // ========================================================================
  // 3. Unit Formatting & Camera Pan/Zoom
  // ========================================================================
  function formatFeetInches(units, showPlus = false) {
    const totalInches = (Math.abs(units) / UNITS_PER_FOOT) * 12;
    const quarters = Math.round(totalInches * 4);
    const feet = Math.floor(quarters / 48);
    const remQ = quarters % 48;
    const inches = Math.floor(remQ / 4);
    const fracQ = remQ % 4;
    const fracStr = fracQ === 1 ? "¼" : fracQ === 2 ? "½" : fracQ === 3 ? "¾" : "";
    const sign = units < 0 ? "-" : (showPlus ? "+" : "");
    return `${sign}${feet}'-${inches}${fracStr}"`;
  }

  function polygonAreaSF(pts) {
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum * 0.5) / (UNITS_PER_FOOT * UNITS_PER_FOOT);
  }

  let animRaf = null;
  function applyViewBox() {
    const { x, y, w, h } = state.vb;
    svg.setAttribute("viewBox", `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    updateZoomAndScaleHUD();
    if (state.mode === "compare" && state.compareType === "wipe") updateCompareVisuals();
    if (state.showDatums) renderDatums();
    renderMeasurements();
  }

  function fitBox(targetBox, animate = true) {
    const rect = viewport.getBoundingClientRect();
    const vw = Math.max(rect.width, 300);
    const vh = Math.max(rect.height, 200);
    const aspect = vw / vh;
    const pad = 1.08;
    let w = targetBox.w * pad;
    let h = targetBox.h * pad;
    if (w / h > aspect) h = w / aspect;
    else w = h * aspect;

    const cx = targetBox.x + targetBox.w / 2;
    const cy = targetBox.y + targetBox.h / 2;
    const dest = { x: cx - w / 2, y: cy - h / 2, w, h };

    if (!animate) {
      if (animRaf) cancelAnimationFrame(animRaf);
      state.vb = dest;
      applyViewBox();
      return;
    }
    if (animRaf) cancelAnimationFrame(animRaf);
    const start = { ...state.vb };
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / 280);
      const ease = 1 - Math.pow(1 - p, 3);
      state.vb.x = start.x + (dest.x - start.x) * ease;
      state.vb.y = start.y + (dest.y - start.y) * ease;
      state.vb.w = start.w + (dest.w - start.w) * ease;
      state.vb.h = start.h + (dest.h - start.h) * ease;
      applyViewBox();
      animRaf = p < 1 ? requestAnimationFrame(step) : null;
    }
    animRaf = requestAnimationFrame(step);
  }

  function screenToWorld(clientX, clientY) {
    const rect = viewport.getBoundingClientRect();
    return {
      x: state.vb.x + ((clientX - rect.left) / rect.width) * state.vb.w,
      y: state.vb.y + ((clientY - rect.top) / rect.height) * state.vb.h,
    };
  }

  function zoomAt(factor, clientX, clientY) {
    if (animRaf) cancelAnimationFrame(animRaf);
    const rect = viewport.getBoundingClientRect();
    const cx = clientX != null ? clientX : rect.left + rect.width / 2;
    const cy = clientY != null ? clientY : rect.top + rect.height / 2;
    const before = screenToWorld(cx, cy);

    const baseW = VIEW_META[state.view].box.w;
    const newW = Math.max(baseW / 18, Math.min(baseW * 3.5, state.vb.w * factor));
    const ratio = newW / state.vb.w;
    const newH = state.vb.h * ratio;

    state.vb.w = newW;
    state.vb.h = newH;
    state.vb.x = before.x - ((cx - rect.left) / rect.width) * newW;
    state.vb.y = before.y - ((cy - rect.top) / rect.height) * newH;
    applyViewBox();
  }

  function updateZoomAndScaleHUD() {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width) return;
    const baseW = VIEW_META[state.view].box.w * 1.08;
    document.getElementById("zoom-readout").textContent = `${Math.round((baseW / state.vb.w) * 100)}%`;

    const pxPerFoot = (rect.width / state.vb.w) * UNITS_PER_FOOT;
    const niceFeet = [1, 2, 4, 5, 10, 20, 25, 40, 50, 100];
    let chosenFt = 10;
    for (const ft of niceFeet) {
      const px = ft * pxPerFoot;
      if (px >= 75 && px <= 185) { chosenFt = ft; break; }
      if (px < 75) chosenFt = ft;
    }
    const barPx = Math.max(44, Math.min(200, Math.round(chosenFt * pxPerFoot)));
    document.getElementById("scale-bar-graphic").style.width = `${barPx}px`;
    document.getElementById("scale-bar-mid").textContent = `${chosenFt / 2}'`;
    document.getElementById("scale-bar-max").textContent = `${chosenFt} ft`;
  }

  function setView(viewKey, shouldFit = true) {
    if (!VIEW_META[viewKey]) return;
    state.view = viewKey;
    state.measurements = [];
    state.measureDraft = [];
    renderStage();
    renderMeasurements();
    if (shouldFit) fitBox(VIEW_META[viewKey].box, true);
  }

  // ========================================================================
  // 4. Measurement Tool (Height, Width & Facade Area)
  // ========================================================================
  function snapPoint(prev, raw) {
    if (!state.shiftDown || !prev) return raw;
    return Math.abs(raw.x - prev.x) >= Math.abs(raw.y - prev.y)
      ? { x: raw.x, y: prev.y }
      : { x: prev.x, y: raw.y };
  }

  function renderMeasurements() {
    measureSlot.innerHTML = "";
    const rect = viewport.getBoundingClientRect();
    if (!rect.width) return;
    const unitPerPx = state.vb.w / rect.width;
    const fontSize = 11.5 * unitPerPx;
    const dotR = 4.2 * unitPerPx;

    function addTag(cx, cy, label) {
      const padX = 7 * unitPerPx;
      const boxH = 20 * unitPerPx;
      const boxW = label.length * fontSize * 0.62 + padX * 2;
      const bg = document.createElementNS(SVG_NS, "rect");
      bg.setAttribute("x", cx - boxW / 2);
      bg.setAttribute("y", cy - boxH / 2);
      bg.setAttribute("width", boxW);
      bg.setAttribute("height", boxH);
      bg.setAttribute("rx", 4 * unitPerPx);
      bg.setAttribute("class", "measure-tag-bg");
      measureSlot.appendChild(bg);

      const txt = document.createElementNS(SVG_NS, "text");
      txt.setAttribute("x", cx);
      txt.setAttribute("y", cy);
      txt.setAttribute("font-size", fontSize);
      txt.setAttribute("class", "measure-tag-text");
      txt.textContent = label;
      measureSlot.appendChild(txt);
    }

    function addDot(p) {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", p.x);
      c.setAttribute("cy", p.y);
      c.setAttribute("r", dotR);
      c.setAttribute("class", "measure-dot");
      measureSlot.appendChild(c);
    }

    function drawDist(a, b, isPreview) {
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", a.x); line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
      line.setAttribute("class", "measure-line" + (isPreview ? " preview" : ""));
      measureSlot.appendChild(line);
      addDot(a); addDot(b);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      addTag((a.x + b.x) / 2, (a.y + b.y) / 2 - 14 * unitPerPx, `${formatFeetInches(dist)} (${(dist / UNITS_PER_FOOT).toFixed(2)}')`);
    }

    function drawArea(pts, isPreview) {
      if (pts.length < 2) return;
      const poly = document.createElementNS(SVG_NS, pts.length >= 3 ? "polygon" : "polyline");
      poly.setAttribute("points", pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
      poly.setAttribute("class", pts.length >= 3 ? "measure-poly" : "measure-line preview");
      measureSlot.appendChild(poly);
      pts.forEach(addDot);
      if (pts.length >= 3) {
        const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        addTag(cx, cy, `${polygonAreaSF(pts).toFixed(1)} SF`);
      }
    }

    state.measurements.forEach((m) => (m.type === "dist" ? drawDist(m.pts[0], m.pts[1], false) : drawArea(m.pts, false)));
    if (state.measuring && state.measureDraft.length > 0 && state.mouseWorld) {
      const cur = snapPoint(state.measureDraft[state.measureDraft.length - 1], state.mouseWorld);
      if (state.measureMode === "dist") drawDist(state.measureDraft[0], cur, true);
      else drawArea([...state.measureDraft, cur], true);
    }
  }

  function setMeasuring(active) {
    state.measuring = active;
    state.measureDraft = [];
    viewport.classList.toggle("measuring", active);
    document.getElementById("btn-measure").classList.toggle("active", active);
    document.getElementById("measure-banner").classList.toggle("visible", active);
    updateMeasureHint();
    renderMeasurements();
  }

  function updateMeasureHint() {
    document.getElementById("measure-hint").textContent =
      state.measureMode === "dist"
        ? "Click two points · Hold Shift for 90° ortho snap"
        : "Click vertices · Double-click or press Enter to close area";
    document.getElementById("btn-mode-dist").classList.toggle("active", state.measureMode === "dist");
    document.getElementById("btn-mode-area").classList.toggle("active", state.measureMode === "area");
  }

  function finishAreaDraft() {
    if (state.measureMode === "area" && state.measureDraft.length >= 3) {
      state.measurements.push({ type: "area", pts: [...state.measureDraft] });
      state.measureDraft = [];
      renderMeasurements();
    }
  }

  // ========================================================================
  // 5. Glazing Table & Standalone SVG Export
  // ========================================================================
  function buildGlazingTable(filter = "") {
    const q = filter.trim().toLowerCase();
    const rows = GLAZING_SCHEDULE.filter((r) => r.join(" ").toLowerCase().includes(q));
    document.getElementById("glazing-table").innerHTML = `
      <table class="sched-table">
        <thead><tr><th>Tag</th><th>W × H (Qty)</th><th>Type / Location</th></tr></thead>
        <tbody>
          ${rows.map(([m, w, h, c, f, n]) => `
            <tr>
              <td class="sched-mark">${m}</td>
              <td class="sched-dim">${w} × ${h} <span style="color:var(--ui-text-muted)">(${c})</span></td>
              <td class="sched-note"><strong>${f}</strong> · ${n}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  function exportCurrentSVG() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name) => cs.getPropertyValue(name).trim();
    const vb = `${state.vb.x.toFixed(1)} ${state.vb.y.toFixed(1)} ${state.vb.w.toFixed(1)} ${state.vb.h.toFixed(1)}`;
    const shadowRule = state.showShadows ? `.s-shadow{stroke:${v("--v-shadow")}}` : `.s-shadow{stroke:none}`;
    const out = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">
<style>
  svg{background:${v("--v-paper")};stroke-linecap:round;stroke-linejoin:round}
  .s-ink{stroke:${v("--v-ink")}}.s-mid{stroke:${v("--v-mid")}}.s-dim{stroke:${v("--v-dim")}}${shadowRule}.s-accent{stroke:${v("--v-accent")}}.s-paper{stroke:${v("--v-paper")}}
  .f-ink{fill:${v("--v-ink")}}.f-paper{fill:${v("--v-paper")}}.f-wall{fill:${v("--v-wall")}}.f-shade{fill:${v("--v-shadow")}}.f-accent{fill:${v("--v-accent")}}
  .board-title{fill:${v("--v-ink")};font-family:monospace;font-weight:700;letter-spacing:.08em}
  .board-sub{fill:${v("--v-dim")};font-family:monospace}
  .board-rule{stroke:${v("--v-dim")};stroke-opacity:.45;stroke-width:1}
  .datum-line{stroke:${v("--v-datum")};stroke-width:1.25;stroke-dasharray:8 5;opacity:.65}
  .datum-pill-bg{fill:${v("--v-datum")};opacity:.9}
  .datum-pill-text{fill:#fff;font-family:monospace;font-weight:600;dominant-baseline:central}
</style>
<defs>${defsEl.innerHTML}</defs>
${stageEl.innerHTML}
${datumsSlot.innerHTML}
</svg>`;
    const blob = new Blob([out], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `house-exterior-${state.view}-${state.theme}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ========================================================================
  // 6. Pointer, Wheel, Touch & Keyboard Events (HUD-Safe)
  // ========================================================================
  let isPanning = false, wasDragging = false, panStart = null, panStartVb = null, pinchDist = null;

  viewport.addEventListener("wheel", (e) => {
    if (!svg.contains(e.target)) return;
    e.preventDefault();
    zoomAt(e.deltaY > 0 ? 1.13 : 1 / 1.13, e.clientX, e.clientY);
  }, { passive: false });

  viewport.addEventListener("pointerdown", (e) => {
    if (!svg.contains(e.target)) return;
    if (e.button !== 0 && e.button !== 1) return;
    if (state.measuring && e.button === 0) {
      const raw = screenToWorld(e.clientX, e.clientY);
      const pt = snapPoint(state.measureDraft[state.measureDraft.length - 1], raw);
      if (state.measureMode === "dist") {
        if (state.measureDraft.length === 0) state.measureDraft = [pt];
        else { state.measurements.push({ type: "dist", pts: [state.measureDraft[0], pt] }); state.measureDraft = []; }
      } else {
        state.measureDraft.push(pt);
      }
      renderMeasurements();
      return;
    }
    isPanning = true;
    wasDragging = false;
    panStart = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    panStartVb = { ...state.vb };
    viewport.classList.add("panning");
  });

  viewport.addEventListener("pointermove", (e) => {
    const w = screenToWorld(e.clientX, e.clientY);
    state.mouseWorld = w;

    if (state.view === "all") {
      // Board coordinates aren't building dimensions; report elevation relative to the hovered row's 1st Fl. datum
      const rowBase = [0, 740, 1480].reduce((best, b) => (Math.abs(w.y - (b - 150)) < Math.abs(w.y - (best - 150)) ? b : best), 0);
      document.getElementById("coord-badge").textContent = `Elev: ${formatFeetInches(rowBase - w.y, true)}`;
    } else {
      document.getElementById("coord-badge").textContent = `Elev: ${formatFeetInches(-w.y, true)} · X: ${formatFeetInches(w.x)}`;
    }

    if (state.measuring && state.measureDraft.length > 0) renderMeasurements();
    if (!isPanning || !panStart) return;
    const dx = e.clientX - panStart.x, dy = e.clientY - panStart.y;
    if (!wasDragging && Math.hypot(dx, dy) > 4) {
      wasDragging = true;
      try { viewport.setPointerCapture(panStart.pointerId); } catch (_) {}
    }
    if (!wasDragging) return;
    const rect = viewport.getBoundingClientRect();
    state.vb.x = panStartVb.x - (dx / rect.width) * panStartVb.w;
    state.vb.y = panStartVb.y - (dy / rect.height) * panStartVb.h;
    applyViewBox();
  });

  function endPan(e) {
    if (!isPanning) return;
    isPanning = false;
    viewport.classList.remove("panning");
    try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
  }
  viewport.addEventListener("pointerup", endPan);
  viewport.addEventListener("pointercancel", endPan);

  viewport.addEventListener("dblclick", (e) => {
    if (!svg.contains(e.target)) return;
    if (state.measuring && state.measureMode === "area") {
      e.preventDefault();
      // A double-click fires two pointerdowns at (nearly) the same spot; drop the duplicate vertex
      const d = state.measureDraft;
      if (d.length >= 2) {
        const a = d[d.length - 1], b = d[d.length - 2];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 2) d.pop();
      }
      finishAreaDraft();
    }
  });

  viewport.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }, { passive: true });

  viewport.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && pinchDist) {
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      zoomAt(pinchDist / d, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
      pinchDist = d;
    }
  }, { passive: false });
  viewport.addEventListener("touchend", () => { pinchDist = null; });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Shift") { state.shiftDown = true; if (state.measuring && state.measureDraft.length) renderMeasurements(); }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const lb = document.getElementById("ext-lightbox");
    const gm = document.getElementById("ext-gallery-modal");
    if (lb && lb.classList.contains("open")) {
      if (e.key === "Escape") lb.classList.remove("open");
      else if (e.key === "ArrowLeft") stepExtLightbox(-1);
      else if (e.key === "ArrowRight") stepExtLightbox(1);
      return;
    }
    if (gm && gm.classList.contains("open")) {
      if (e.key === "Escape") gm.classList.remove("open");
      return;
    }
    const keys = { "1": "all", "2": "north", "3": "east", "4": "south", "5": "west" };
    if (keys[e.key]) { setView(keys[e.key], true); return; }
    if (e.key === "=" || e.key === "+") { zoomAt(1 / 1.25); return; }
    if (e.key === "-" || e.key === "_") { zoomAt(1.25); return; }
    if (e.key === "0") { fitBox(VIEW_META[state.view].box, true); return; }
    const k = e.key.toLowerCase();
    if (k === "v") { setMode("cad"); return; }
    if (k === "r") { setMode(state.mode === "render" ? "cad" : "render"); return; }
    if (k === "c") { setMode(state.mode === "compare" ? "cad" : "compare"); return; }
    if (k === "g") { openExtGallery(); return; }
    if (k === "m") { setMeasuring(!state.measuring); return; }
    if (k === "l") { toggleDatums(!state.showDatums); return; }
    if (k === "h") { toggleShadows(!state.showShadows); return; }
    if (k === "b") { document.getElementById("sidebar").classList.toggle("collapsed"); return; }
    if (e.key === "Enter" && state.measuring && state.measureMode === "area") { finishAreaDraft(); return; }
    if (e.key === "Escape") {
      if (state.measureDraft.length) { state.measureDraft = []; renderMeasurements(); }
      else if (state.measuring) setMeasuring(false);
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "Shift") { state.shiftDown = false; if (state.measuring && state.measureDraft.length) renderMeasurements(); }
  });

  // Keep the same world center & width on resize (fitBox would re-apply its 8% padding and zoom out each event)
  window.addEventListener("resize", () => {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = state.vb.x + state.vb.w / 2;
    const cy = state.vb.y + state.vb.h / 2;
    const w = state.vb.w;
    const h = w * (rect.height / rect.width);
    state.vb = { x: cx - w / 2, y: cy - h / 2, w, h };
    applyViewBox();
  });

  // ========================================================================
  // 7. Full 21-Plate 2D Render Gallery & Lightbox
  // ========================================================================
  let galCat = "all";
  let lbList = [];
  let lbIdx = 0;

  function filteredGalItems() {
    return galCat === "all" ? GALLERY_ITEMS : GALLERY_ITEMS.filter((it) => it.category === galCat);
  }

  function openExtLightbox(idx, list) {
    lbList = list && list.length ? list : GALLERY_ITEMS;
    lbIdx = ((idx % lbList.length) + lbList.length) % lbList.length;
    const it = lbList[lbIdx];
    document.getElementById("ext-lb-img").src = it.image;
    document.getElementById("ext-lb-caption").textContent = `${it.badge} · ${it.title} — ${it.subtitle}`;
    document.getElementById("ext-lightbox").classList.add("open");
  }

  function stepExtLightbox(delta) {
    if (!lbList.length) lbList = GALLERY_ITEMS;
    openExtLightbox(lbIdx + delta, lbList);
  }

  function renderExtGallery() {
    const grid = document.getElementById("ext-gallery-grid");
    if (!grid) return;
    const list = filteredGalItems();
    grid.innerHTML = list.map((it, idx) => {
      const action = it.viewKey
        ? `<button type="button" class="ext-gal-btn primary" data-open-elev="${it.viewKey}">Compare CAD →</button>`
        : `<a class="ext-gal-btn primary" href="${it.walkUrl}" target="_blank" rel="noopener">View in 3D ↗</a>`;
      return `
        <article class="ext-gal-card">
          <div class="ext-gal-thumb" data-lb="${idx}">
            <img src="${it.image}" alt="${it.title}" loading="lazy" />
            <span class="ext-gal-badge">${it.badge}</span>
          </div>
          <div class="ext-gal-body">
            <div class="ext-gal-name">${it.title}</div>
            <div class="ext-gal-desc">${it.subtitle}</div>
            <div class="ext-gal-actions">
              <button type="button" class="ext-gal-btn" data-lb="${idx}">Full Screen ⤢</button>
              ${action}
            </div>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll("[data-lb]").forEach((el) => {
      el.addEventListener("click", () => openExtLightbox(parseInt(el.dataset.lb, 10), list));
    });
    grid.querySelectorAll("[data-open-elev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("ext-gallery-modal").classList.remove("open");
        state.mode = "compare";
        setView(btn.dataset.openElev, true);
      });
    });
  }

  function openExtGallery(cat) {
    if (cat) {
      galCat = cat;
      document.querySelectorAll(".ext-gal-filter").forEach((b) => b.classList.toggle("active", b.dataset.galCat === cat));
    }
    renderExtGallery();
    document.getElementById("ext-gallery-modal").classList.add("open");
  }

  // ========================================================================
  // 8. Wire UI Controls
  // ========================================================================
  function toggleDatums(on) {
    state.showDatums = on;
    document.getElementById("toggle-datums").checked = on;
    document.getElementById("btn-quick-datums").classList.toggle("active", on);
    renderDatums();
  }

  function toggleShadows(on) {
    state.showShadows = on;
    document.getElementById("toggle-shadows").checked = on;
    stageEl.classList.toggle("hide-shadows", !on);
  }

  function bindUI() {
    document.querySelectorAll(".sheet-tab").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view, true)));
    document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    document.getElementById("btn-quick-render")?.addEventListener("click", () => setMode(state.mode === "render" ? "cad" : "render"));
    document.getElementById("btn-quick-compare")?.addEventListener("click", () => setMode(state.mode === "compare" ? "cad" : "compare"));

    document.getElementById("btn-cmp-wipe")?.addEventListener("click", () => {
      state.compareType = "wipe";
      document.getElementById("btn-cmp-wipe").classList.add("active");
      document.getElementById("btn-cmp-blend").classList.remove("active");
      updateCompareVisuals();
    });
    document.getElementById("btn-cmp-blend")?.addEventListener("click", () => {
      state.compareType = "blend";
      document.getElementById("btn-cmp-blend").classList.add("active");
      document.getElementById("btn-cmp-wipe").classList.remove("active");
      updateCompareVisuals();
    });
    document.getElementById("compare-slider")?.addEventListener("input", (e) => {
      state.comparePct = parseInt(e.target.value, 10);
      updateCompareVisuals();
    });

    const gm = document.getElementById("ext-gallery-modal");
    document.getElementById("btn-open-gallery")?.addEventListener("click", () => openExtGallery());
    document.getElementById("btn-sidebar-gallery")?.addEventListener("click", () => openExtGallery());
    document.getElementById("btn-close-ext-gallery")?.addEventListener("click", () => gm.classList.remove("open"));
    gm?.addEventListener("click", (e) => { if (e.target === gm) gm.classList.remove("open"); });
    document.querySelectorAll(".ext-gal-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        galCat = btn.dataset.galCat;
        document.querySelectorAll(".ext-gal-filter").forEach((b) => b.classList.toggle("active", b === btn));
        renderExtGallery();
      });
    });

    const lb = document.getElementById("ext-lightbox");
    lb?.addEventListener("click", (e) => { if (e.target === lb || e.target.id === "ext-lb-close") lb.classList.remove("open"); });
    document.getElementById("ext-lb-prev")?.addEventListener("click", (e) => { e.stopPropagation(); stepExtLightbox(-1); });
    document.getElementById("ext-lb-next")?.addEventListener("click", (e) => { e.stopPropagation(); stepExtLightbox(1); });

    document.getElementById("btn-toggle-sidebar").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("collapsed");
      setTimeout(updateZoomAndScaleHUD, 200);
    });
    document.querySelectorAll(".sidebar-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".sidebar-nav-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".sidebar-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`panel-${btn.dataset.panel}`).classList.add("active");
      });
    });
    document.querySelectorAll(".theme-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.theme = btn.dataset.theme;
        document.documentElement.setAttribute("data-theme", state.theme);
        document.querySelectorAll(".theme-swatch").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    document.getElementById("toggle-datums").addEventListener("change", (e) => toggleDatums(e.target.checked));
    document.getElementById("btn-quick-datums").addEventListener("click", () => toggleDatums(!state.showDatums));
    document.getElementById("toggle-shadows").addEventListener("change", (e) => toggleShadows(e.target.checked));

    document.querySelectorAll(".zone-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = FOCUS_PRESETS[btn.dataset.focus];
        if (!preset) return;
        if (state.view !== preset.view) {
          state.view = preset.view;
          state.measurements = [];
          state.measureDraft = [];
          renderStage();
          renderMeasurements();
        }
        fitBox(preset.box, true);
      });
    });

    document.getElementById("glazing-search").addEventListener("input", (e) => buildGlazingTable(e.target.value));
    document.getElementById("btn-zoom-in").addEventListener("click", () => zoomAt(1 / 1.28));
    document.getElementById("btn-zoom-out").addEventListener("click", () => zoomAt(1.28));
    document.getElementById("btn-fit").addEventListener("click", () => fitBox(VIEW_META[state.view].box, true));
    document.getElementById("btn-measure").addEventListener("click", () => setMeasuring(!state.measuring));
    document.getElementById("btn-mode-dist").addEventListener("click", () => { state.measureMode = "dist"; state.measureDraft = []; updateMeasureHint(); renderMeasurements(); });
    document.getElementById("btn-mode-area").addEventListener("click", () => { state.measureMode = "area"; state.measureDraft = []; updateMeasureHint(); renderMeasurements(); });
    document.getElementById("btn-clear-measures").addEventListener("click", () => { state.measurements = []; state.measureDraft = []; renderMeasurements(); });
    document.getElementById("btn-exit-measure").addEventListener("click", () => setMeasuring(false));
    document.getElementById("btn-export-svg").addEventListener("click", exportCurrentSVG);
    document.getElementById("btn-print").addEventListener("click", () => window.print());
  }

  initDefs();
  buildGlazingTable();
  bindUI();

  const params = new URLSearchParams(window.location.search);
  const qView = params.get("view");
  const qMode = params.get("mode");
  if (qView && VIEW_META[qView]) state.view = qView;
  if (qMode && ["cad", "render", "compare"].includes(qMode)) state.mode = qMode;

  renderStage();
  fitBox(VIEW_META[state.view].box, false);

  if (params.get("gallery") === "1") {
    openExtGallery(params.get("cat") || "all");
  }
})();
