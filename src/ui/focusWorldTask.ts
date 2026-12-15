export function focusWorldTask(row: HTMLElement | null) {
  if (!row) return;
  const group = row.closest<HTMLDetailsElement>("details.task-group");
  if (group) group.open = true;
  row.focus({ preventScroll: true });
  row.scrollIntoView({ block: "center" });
}
