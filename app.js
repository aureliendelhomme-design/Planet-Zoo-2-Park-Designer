
const grid = document.getElementById("gridCanvas");
const view2d = document.getElementById("view2d");
const view3d = document.getElementById("view3d");
const panel2d = document.getElementById("view2dPanel");
const panel3d = document.getElementById("view3dPanel");

const NS = "http://www.w3.org/2000/svg";
const SIZE = 250;

let zoom = 100;
let selectedTool = "select";
let objects = [];
let selectedId = null;
let drawing = null;
let nextId = 1;

const colors = {
  habitat: { fill: "#a6bf83", stroke: "#42613b", name: "Enclos" },
  path: { fill: "#c5b89c", stroke: "#766951", name: "Allée" },
  building: { fill: "#c99b79", stroke: "#78533e", name: "Bâtiment" },
  water: { fill: "#78b9d1", stroke: "#367f9c", name: "Eau" },
  vegetation: { fill: "#548c4d", stroke: "#315e32", name: "Végétation" }
};

function createSVG(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, value]) => {
    el.setAttribute(key, value);
  });
  return el;
}

// Interface de dessin
grid.innerHTML = "";
grid.style.background = "none";

const svg = createSVG("svg", {
  viewBox: `0 0 ${SIZE} ${SIZE}`,
  width: 1000,
  height: 1000,
  xmlns: NS
});

svg.style.display = "block";
svg.style.width = "1000px";
svg.style.height = "1000px";
svg.style.touchAction = "none";

const defs = createSVG("defs");
const pattern = createSVG("pattern", {
  id: "gridPattern",
  width: 1,
  height: 1,
  patternUnits: "userSpaceOnUse"
});

pattern.appendChild(createSVG("path", {
  d: "M 1 0 L 0 0 0 1",
  fill: "none",
  stroke: "#b9c9b0",
  "stroke-width": 0.035
}));

defs.appendChild(pattern);
svg.appendChild(defs);

svg.appendChild(createSVG("rect", {
  x: 0, y: 0, width: SIZE, height: SIZE,
  fill: "#e1ead9"
}));

svg.appendChild(createSVG("rect", {
  x: 0, y: 0, width: SIZE, height: SIZE,
  fill: "url(#gridPattern)"
}));

const objectLayer = createSVG("g");
const previewLayer = createSVG("g");

svg.appendChild(objectLayer);
svg.appendChild(previewLayer);
grid.appendChild(svg);

// Barre d'informations
const info = document.createElement("div");
info.style.cssText =
  "padding:10px;background:#25352c;color:white;font-size:13px;";
info.textContent =
  "Terrain : 250 × 250 m | 1 case = 1 m | Sélectionne un outil pour commencer.";
document.querySelector(".editor").appendChild(info);

function position(event) {
  const rect = svg.getBoundingClientRect();

  return {
    x: Math.max(0, Math.min(SIZE,
      (event.clientX - rect.left) / rect.width * SIZE)),
    y: Math.max(0, Math.min(SIZE,
      (event.clientY - rect.top) / rect.height * SIZE))
  };
}

function rounded(value) {
  return Math.round(value * 10) / 10;
}

function render() {
  objectLayer.innerHTML = "";

  objects.forEach(obj => {
    const color = colors[obj.type];
    const group = createSVG("g", { "data-id": obj.id });

    let shape;

    if (obj.type === "path") {
      shape = createSVG("line", {
        x1: obj.x,
        y1: obj.y,
        x2: obj.x + obj.w,
        y2: obj.y + obj.h,
        stroke: color.stroke,
        "stroke-width": 2.5,
        "stroke-linecap": "round"
      });
    } else if (obj.type === "vegetation") {
      shape = createSVG("circle", {
        cx: obj.x + obj.w / 2,
        cy: obj.y + obj.h / 2,
        r: Math.max(0.5, Math.min(obj.w, obj.h) / 2),
        fill: color.fill,
        stroke: color.stroke,
        "stroke-width": 0.25
      });
    } else {
      shape = createSVG("rect", {
        x: obj.x,
        y: obj.y,
        width: obj.w,
        height: obj.h,
        fill: color.fill,
        stroke: color.stroke,
        "stroke-width": 0.35,
        rx: obj.type === "building" ? 0.5 : 0.15
      });
    }

    shape.style.cursor = "pointer";
    group.appendChild(shape);

    if (obj.type !== "vegetation" && obj.type !== "path") {
      const label = createSVG("text", {
        x: obj.x + obj.w / 2,
        y: obj.y + obj.h / 2,
        "text-anchor": "middle",
        "dominant-baseline": "middle",
        "font-size": Math.min(3, Math.max(1.5, obj.w / 8)),
        fill: "#243329",
        "pointer-events": "none"
      });
      label.textContent = color.name;
      group.appendChild(label);
    }

    if (obj.id === selectedId) {
      group.appendChild(createSVG("rect", {
        x: obj.x - 0.5,
        y: obj.y - 0.5,
        width: Math.max(1, obj.w) + 1,
        height: Math.max(1, obj.h) + 1,
        fill: "none",
        stroke: "#e15c36",
        "stroke-width": 0.5,
        "stroke-dasharray": "1 0.6",
        "pointer-events": "none"
      }));
    }

    objectLayer.appendChild(group);
  });

  updateInfo();
}

function updateInfo() {
  const obj = objects.find(o => o.id === selectedId);

  if (obj) {
    info.textContent =
      `${colors[obj.type].name} | Position : ${rounded(obj.x)}, ${rounded(obj.y)} m | Dimensions : ${rounded(Math.abs(obj.w))} × ${rounded(Math.abs(obj.h))} m | Supprimer : touche Suppr`;
  } else {
    info.textContent =
      `Terrain : 250 × 250 m | 1 case = 1 m | ${objects.length} élément(s)`;
  }
}

function renderPreview(obj) {
  previewLayer.innerHTML = "";
  if (!obj) return;

  const color = colors[obj.type];
  let shape;

  if (obj.type === "path") {
    shape = createSVG("line", {
      x1: obj.x, y1: obj.y,
      x2: obj.x + obj.w, y2: obj.y + obj.h,
      stroke: color.stroke,
      "stroke-width": 2.5,
      "stroke-dasharray": "1 0.5"
    });
  } else {
    shape = createSVG("rect", {
      x: obj.x,
      y: obj.y,
      width: obj.w,
      height: obj.h,
      fill: color.fill,
      "fill-opacity": 0.55,
      stroke: color.stroke,
      "stroke-dasharray": "1 0.5",
      "stroke-width": 0.4
    });
  }

  previewLayer.appendChild(shape);
}

// Choix des outils
document.querySelectorAll(".tool").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tool").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    selectedTool = button.dataset.tool;
    selectedId = null;
    render();
  });
});


// Dessin et déplacement - VERSION CORRIGÉE

svg.addEventListener("pointerdown", event => {
  event.preventDefault();

  const p = position(event);

  if (selectedTool === "select") {
    const group = event.target.closest("[data-id]");
    selectedId = group ? Number(group.dataset.id) : null;

    const obj = objects.find(o => o.id === selectedId);

    if (obj) {
      drawing = {
        mode: "move",
        id: obj.id,
        start: p,
        originalX: obj.x,
        originalY: obj.y,
        pointerId: event.pointerId
      };
    }

    render();
    return;
  }

  if (!colors[selectedTool]) return;

  selectedId = null;

  drawing = {
    mode: "draw",
    type: selectedTool,
    start: p,
    pointerId: event.pointerId
  };

  renderPreview({
    type: selectedTool,
    x: p.x,
    y: p.y,
    w: 0,
    h: 0
  });
});

window.addEventListener("pointermove", event => {
  if (!drawing || event.pointerId !== drawing.pointerId) return;

  const p = position(event);

  if (drawing.mode === "move") {
    const obj = objects.find(o => o.id === drawing.id);
    if (!obj) return;

    obj.x = Math.max(0, Math.min(
      SIZE - obj.w,
      drawing.originalX + p.x - drawing.start.x
    ));

    obj.y = Math.max(0, Math.min(
      SIZE - obj.h,
      drawing.originalY + p.y - drawing.start.y
    ));

    render();
    return;
  }

  const x = Math.min(drawing.start.x, p.x);
  const y = Math.min(drawing.start.y, p.y);
  const w = Math.abs(p.x - drawing.start.x);
  const h = Math.abs(p.y - drawing.start.y);

  renderPreview({
    type: drawing.type,
    x, y, w, h
  });
});

window.addEventListener("pointerup", event => {
  if (!drawing || event.pointerId !== drawing.pointerId) return;

  const p = position(event);

  if (drawing.mode === "draw") {
    const x = Math.min(drawing.start.x, p.x);
    const y = Math.min(drawing.start.y, p.y);
    const w = Math.abs(p.x - drawing.start.x);
    const h = Math.abs(p.y - drawing.start.y);

    if (w > 0.5 || h > 0.5) {
      const obj = {
        id: nextId++,
        type: drawing.type,
        x, y, w, h
      };

      objects.push(obj);
      selectedId = obj.id;
    }
  }

  drawing = null;
  previewLayer.innerHTML = "";
  render();
});

window.addEventListener("pointercancel", () => {
  drawing = null;
  previewLayer.innerHTML = "";
  render();
});

// Suppression
document.addEventListener("keydown", event => {
  if (event.key === "Delete" || event.key === "Backspace") {
    const active = document.activeElement;
    if (active && ["INPUT", "TEXTAREA"].includes(active.tagName)) return;

    objects = objects.filter(o => o.id !== selectedId);
    selectedId = null;
    render();
  }
});

// Zoom
function updateZoom() {
  grid.style.setProperty("--zoom", zoom / 100);
  grid.style.transform = `scale(${zoom / 100})`;
  document.getElementById("zoomValue").textContent = zoom + " %";
}

document.getElementById("zoomIn").onclick = () => {
  zoom = Math.min(200, zoom + 10);
  updateZoom();
};

document.getElementById("zoomOut").onclick = () => {
  zoom = Math.max(50, zoom - 10);
  updateZoom();
};

document.getElementById("resetZoom").onclick = () => {
  zoom = 100;
  updateZoom();
};

// Vue 2D / 3D
function changeView(view) {
  const is2d = view === "2d";

  panel2d.classList.toggle("hidden", !is2d);
  panel3d.classList.toggle("hidden", is2d);

  view2d.classList.toggle("active", is2d);
  view3d.classList.toggle("active", !is2d);
}

view2d.onclick = () => changeView("2d");
view3d.onclick = () => changeView("3d");

// Sauvegarde et chargement
function saveProject() {
  const project = {
    version: 1,
    name: "Mon nouveau zoo",
    objects,
    nextId
  };

  localStorage.setItem(
    "planetZooDesigner",
    JSON.stringify(project)
  );

  info.textContent = "Projet sauvegardé sur cet appareil.";
}

function loadProject() {
  try {
    const saved = localStorage.getItem("planetZooDesigner");
    if (!saved) return;

    const project = JSON.parse(saved);

    if (project.version !== 1 || !Array.isArray(project.objects)) {
      return;
    }

    objects = project.objects;
    nextId = project.nextId || 1;
    selectedId = null;
  } catch (error) {
    console.error("Erreur de chargement du projet :", error);
  }
}

document.getElementById("saveBtn").onclick = saveProject;

loadProject();
render();
updateZoom();

console.log("Planet Zoo 2 Park Designer - éditeur 2D prêt !");
