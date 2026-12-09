window.joineryReadout = function joineryReadout(state, selection = {}, message, blocked = false) {
  const $ = (selector) => document.querySelector(selector);
  const pieces = Array.isArray(state?.pieces) ? state.pieces : [];
  const byId = new Map(pieces.map((piece) => [piece.id, piece]));
  const selectedId = selection?.piece ?? null;
  const selectedPiece = selectedId == null ? null : byId.get(selectedId);
  const complete = state?.status === "complete";
  const playing = state?.status === "playing" && !complete;
  const interactive = playing;
  const taken = pieces.filter((piece) => piece.status === "taken").length;

  const axisValue = selection?.axis == null ? "" : String(selection.axis);
  const signValue = selection?.sign == null ? "" : String(selection.sign);
  const axisLabel = { x: "X", y: "Y", z: "Z" }[axisValue.toLowerCase()] ?? axisValue;
  const signLabel = ["1", "+", "+1", "positive", "正"].includes(signValue.toLowerCase())
    ? "正向"
    : ["-1", "-", "negative", "负"].includes(signValue.toLowerCase())
      ? "负向"
      : signValue;
  const direction = axisLabel && signLabel ? `当前方向：${axisLabel} 轴 ${signLabel}` : "未选择方向";

  const app = $("#app");
  if (app) {
    app.dataset.state = complete ? "complete" : blocked ? "blocked" : "ready";
    app.dataset.blocked = String(!!blocked);
  }

  const setText = (selector, value) => {
    const node = $(selector);
    if (node) node.textContent = String(value);
  };
  setText("#steps", state?.move_count ?? 0);
  setText("#selected", selectedId == null ? "—" : selectedId);
  setText("#removedCount", taken);
  setText("#status", message || (complete ? "通关" : direction));

  document.querySelectorAll("button[data-piece]").forEach((button) => {
    const id = button.dataset.piece;
    const piece = byId.get(id);
    const isTaken = piece?.status === "taken";
    const label = button.dataset.label || button.textContent.trim() || id;
    button.dataset.label = label;
    button.dataset.status = isTaken ? "taken" : "locked";
    button.dataset.state = isTaken ? "removed" : "";
    button.textContent = isTaken ? `${label} ✓` : label;
    button.setAttribute("aria-label", `木件 ${id}${isTaken ? "，已取出" : ""}`);
    button.disabled = !interactive || isTaken;
    button.setAttribute("aria-pressed", String(selectedId === id));
  });

  document.querySelectorAll("button[data-axis]").forEach((button) => {
    button.disabled = !interactive;
    button.setAttribute("aria-pressed", String(button.dataset.axis === axisValue));
  });
  document.querySelectorAll("button[data-sign]").forEach((button) => {
    button.disabled = !interactive;
    button.setAttribute("aria-pressed", String(button.dataset.sign === signValue));
  });

  const canAct = interactive && selectedPiece?.status === "locked";
  const undo = $("#undo");
  const push = $("#push");
  const extract = $("#extract");
  const probe = $("#probe");
  if (undo) undo.disabled = !(state?.move_count > 0);
  if (push) push.disabled = !canAct;
  if (extract) extract.disabled = !canAct;
  if (probe) probe.disabled = !interactive;
};
