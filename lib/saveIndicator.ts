export type SaveStatus = "saved" | "saving" | "offline";

export function setSaveStatus(status: SaveStatus) {
  window.dispatchEvent(new CustomEvent("save-status", { detail: status }));
}
