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
  const modeStatus = document.querySelector("[data-view-status]");
  let pendingButton;

  function setModeStatus(message = "") {
    modeStatus.textContent = message;
    modeStatus.hidden = !message;
  }

  function selectMode(button) {
    const mode = button.dataset.boardMode;
    const showAssembly = mode === "assembly";
    const viewer = workbench.contentWindow.pcbWorkbench;
    pendingButton = undefined;
    if (!showAssembly && !viewer) {
      pendingButton = button;
      setModeStatus(`Loading ${button.textContent}…`);
      return;
    }
    if (!showAssembly && !viewer.showMode(mode)) {
      setModeStatus(`${button.textContent} is unavailable.`);
      return;
    }
    assembly.hidden = !showAssembly;
    workbench.hidden = showAssembly;
    setModeStatus();
    for (const candidate of buttons) {
      candidate.setAttribute("aria-pressed", String(candidate === button));
    }
  }

  function updateAvailableModes() {
    const viewer = workbench.contentWindow.pcbWorkbench;
    if (!viewer) return;
    for (const button of buttons) {
      const mode = button.dataset.boardMode;
      button.hidden = mode !== "assembly" && !viewer.availableModes.includes(mode);
    }
    if (pendingButton) selectMode(pendingButton);
  }

  window.addEventListener("message", event => {
    if (event.origin === location.origin && event.source === workbench.contentWindow &&
        event.data?.type === "pcb-workbench-ready") {
      updateAvailableModes();
    }
  });
  updateAvailableModes();

  modePicker.addEventListener("click", event => {
    const button = event.target.closest("[data-board-mode]");
    if (button) selectMode(button);
  });
}
