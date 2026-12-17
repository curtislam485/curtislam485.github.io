const projectLayout = document.querySelector("[data-project-layout]");
const dockToggle = projectLayout?.querySelector("[data-dock-toggle]");

if (dockToggle) {
  dockToggle.hidden = false;
  dockToggle.addEventListener("click", () => {
    const docked = projectLayout.toggleAttribute("data-docked");
    dockToggle.setAttribute("aria-pressed", String(docked));
  });
}

const assembly = document.querySelector("#assembly-view");
const workbench = document.querySelector("#board-frame");
const modePicker = document.querySelector("[data-board-modes]");

if (assembly && workbench && modePicker) {
  const buttons = [...modePicker.querySelectorAll("[data-board-mode]")];

  function updateAvailableModes() {
    const modes = workbench.contentWindow.pcbWorkbench?.availableModes ?? [];
    for (const button of buttons) {
      const mode = button.dataset.boardMode;
      button.hidden = mode !== "assembly" && !modes.includes(mode);
    }
  }

  window.addEventListener("message", event => {
    if (event.origin === location.origin && event.source === workbench.contentWindow &&
        event.data?.type === "pcb-workbench-ready") {
      updateAvailableModes();
    }
  });
  updateAvailableModes();

  modePicker.addEventListener("click", event => {
    const mode = event.target.closest("[data-board-mode]")?.dataset.boardMode;
    if (!mode) return;
    const showAssembly = mode === "assembly";
    if (!showAssembly && !workbench.contentWindow.pcbWorkbench?.showMode(mode)) return;
    assembly.hidden = !showAssembly;
    workbench.hidden = showAssembly;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.boardMode === mode));
    }
  });
}
