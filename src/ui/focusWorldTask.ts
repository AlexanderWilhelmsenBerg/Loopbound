export function focusWorldTask(row: HTMLElement | null) {
  if (!row) return;
  row.focus({ preventScroll: true });
  row.scrollIntoView({ block: "center" });
}
