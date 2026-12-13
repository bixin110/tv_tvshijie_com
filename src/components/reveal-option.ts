// Scroll only the option list, keeping the page and dialog position fixed.
export function revealOption(list: HTMLElement | null, option: Element | null, center = false) {
  if (!list || !option) return;

  const bounds = list.getBoundingClientRect();
  const row = option.getBoundingClientRect();
  const top = row.top - bounds.top - list.clientTop;
  const bottom = top + row.height;

  if (center) {
    list.scrollTop += top - (list.clientHeight - row.height) / 2;
  } else if (top < 0) {
    list.scrollTop += top;
  } else if (bottom > list.clientHeight) {
    list.scrollTop += bottom - list.clientHeight;
  }
}
