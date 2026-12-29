const view2d = document.getElementById("view2d");
const view3d = document.getElementById("view3d");

const panel2d = document.getElementById("view2dPanel");
const panel3d = document.getElementById("view3dPanel");

const grid = document.getElementById("gridCanvas");

let zoom = 100;
let selectedTool = "select";

function changeView(view) {
  const is2d = view === "2d";

  panel2d.classList.toggle("hidden", !is2d);
  panel3d.classList.toggle("hidden", is2d);

  view2d.classList.toggle("active", is2d);
  view3d.classList.toggle("active", !is2d);
}

view2d.addEventListener("click", () => changeView("2d"));
view3d.addEventListener("click", () => changeView("3d"));

function updateZoom() {
  grid.style.setProperty("--zoom", zoom / 100);
  grid.style.transform = `scale(${zoom / 100})`;

  document.getElementById("zoomValue").textContent =
    zoom + " %";
}

document.getElementById("zoomIn").addEventListener("click", () => {
  zoom = Math.min(200, zoom + 10);
  updateZoom();
});

document.getElementById("zoomOut").addEventListener("click", () => {
  zoom = Math.max(50, zoom - 10);
  updateZoom();
});

document.getElementById("resetZoom").addEventListener("click", () => {
  zoom = 100;
  updateZoom();
});

document.querySelectorAll(".tool").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tool").forEach(tool => {
      tool.classList.remove("active");
    });

    button.classList.add("active");
    selectedTool = button.dataset.tool;
  });
});

document.getElementById("saveBtn").addEventListener("click", () => {
  const project = {
    name: "Mon nouveau zoo",
    zoom: zoom,
    selectedTool: selectedTool
  };

  localStorage.setItem(
    "planetZooDesigner",
    JSON.stringify(project)
  );

  alert("Paramètres du projet sauvegardés !");
});

updateZoom();

console.log("Planet Zoo 2 Park Designer chargé !");
