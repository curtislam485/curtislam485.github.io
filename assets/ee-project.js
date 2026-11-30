const projectLayout = document.querySelector("[data-project-layout]");
const dockToggle = projectLayout.querySelector("[data-dock-toggle]");

dockToggle.hidden = false;
dockToggle.addEventListener("click", () => {
  const docked = dockToggle.getAttribute("aria-pressed") !== "true";
  dockToggle.setAttribute("aria-pressed", String(docked));
  projectLayout.toggleAttribute("data-docked", docked);
});
