const projectLayout = document.querySelector("[data-project-layout]");
const dockToggle = projectLayout?.querySelector("[data-dock-toggle]");

if (dockToggle) {
  dockToggle.hidden = false;
  dockToggle.addEventListener("click", () => {
    const docked = projectLayout.toggleAttribute("data-docked");
    dockToggle.setAttribute("aria-pressed", String(docked));
  });
}
