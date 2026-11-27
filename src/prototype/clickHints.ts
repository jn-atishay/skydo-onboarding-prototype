// Click hints: tapping a blank part of a product screen briefly outlines everything on
// it that can be tapped, so a presenter or trainee can see where to go next.
//
// The outlines are drawn on a layer above the page rather than on the product's own
// elements, so none of the product's styles are touched. They fade out on their own.

const SCOPE = ".proto-screen-wrap";
// The prototype's own buttons on the screen (numbers, (i)) are not product actions.
const IGNORE = ".proto-corner, .proto-num-card";

const INTERACTIVE = [
  "a[href]",
  "button",
  "input:not([type=hidden])",
  "select",
  "textarea",
  "label[for]",
  "summary",
  "[role=button]",
  "[role=link]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=switch]",
  "[role=tab]",
  "[role=option]",
  "[role=combobox]",
  "[contenteditable=true]",
].join(",");

const SHOW_MS = 1100;

function isDisabled(el: Element) {
  return el.matches(":disabled, [aria-disabled=true]") || !!el.closest("fieldset:disabled");
}

/** Is the tap on something that already does something? */
function isInteractive(target: Element) {
  if (target.closest(INTERACTIVE)) return true;
  // The product draws many buttons as plain boxes with a pointer cursor.
  return getComputedStyle(target).cursor === "pointer";
}

/** The visible, enabled things on the screen that can be tapped, outermost only. */
function tappables(scope: Element): DOMRect[] {
  const frame = scope.getBoundingClientRect();
  const found: Element[] = [];
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>("*"))) {
    if (el.closest(IGNORE) || isDisabled(el)) continue;
    const pointer = getComputedStyle(el).cursor === "pointer";
    if (!el.matches(INTERACTIVE) && !pointer) continue;
    // Cursor is inherited, so a pointer box's children are pointers too: keep the box.
    const parent = el.parentElement;
    if (parent && parent !== scope && getComputedStyle(parent).cursor === "pointer" && !el.matches(INTERACTIVE)) continue;
    if (found.some((f) => f.contains(el))) continue;
    found.push(el);
  }
  const rects: DOMRect[] = [];
  for (const el of found) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (r.bottom < frame.top || r.top > frame.bottom || r.right < frame.left || r.left > frame.right) continue;
    const style = getComputedStyle(el);
    if (style.visibility === "hidden" || Number(style.opacity) === 0) continue;
    rects.push(r);
  }
  return rects;
}

let layer: HTMLDivElement | null = null;
let timer = 0;

function show(rects: DOMRect[], frame: DOMRect) {
  layer?.remove();
  window.clearTimeout(timer);
  layer = document.createElement("div");
  layer.className = "proto-hint-layer";
  // Clip to the screen frame so a half-scrolled button is not outlined outside it.
  Object.assign(layer.style, {
    left: `${frame.left}px`,
    top: `${frame.top}px`,
    width: `${frame.width}px`,
    height: `${frame.height}px`,
  });
  for (const r of rects) {
    const box = document.createElement("div");
    box.className = "proto-hint-box";
    Object.assign(box.style, {
      left: `${r.left - frame.left - 3}px`,
      top: `${r.top - frame.top - 3}px`,
      width: `${r.width + 6}px`,
      height: `${r.height + 6}px`,
    });
    layer.appendChild(box);
  }
  document.body.appendChild(layer);
  const current = layer;
  timer = window.setTimeout(() => current.remove(), SHOW_MS);
}

export function installClickHints() {
  document.addEventListener(
    "pointerdown",
    (e) => {
      const target = e.target as Element | null;
      if (!target || !(target instanceof Element)) return;
      const scope = target.closest(SCOPE);
      if (!scope || target.closest(IGNORE) || isInteractive(target)) return;
      const rects = tappables(scope);
      if (rects.length) show(rects, scope.getBoundingClientRect());
    },
    true
  );
  // Scrolling moves the page under the outlines, so drop them.
  document.addEventListener("scroll", () => layer?.remove(), true);
}
