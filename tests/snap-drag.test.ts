// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { StripDrag } from "../src/toolbar/snap";

/** Obsidian adds hasClass to HTMLElement at runtime; a DOM environment does not. */
/** Obsidian adds these to HTMLElement at runtime; a DOM environment does not. */
function make(this: HTMLElement, tag: string): HTMLElement {
  return this.appendChild(
    this.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", tag),
  );
}

Object.assign(HTMLElement.prototype, {
  createDiv(this: HTMLElement) {
    return make.call(this, "div");
  },
  hasClass(this: HTMLElement, cls: string) {
    return this.classList.contains(cls);
  },
});

function pointer(
  el: HTMLElement,
  type: string,
  x: number,
  y: number,
  buttons = 1,
): void {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, {
    button: 0,
    buttons,
    clientX: x,
    clientY: y,
    pointerId: 1,
    screenX: x,
    screenY: y,
  });
  el.dispatchEvent(event);
}

function setup(folded = true): {
  el: HTMLElement;
  onOpen: ReturnType<typeof vi.fn>;
  drag: StripDrag;
} {
  const el = document.body.createDiv();
  const onOpen = vi.fn();
  const drag = new StripDrag(el, () => folded, onOpen);
  return { el, onOpen, drag };
}

describe("StripDrag", () => {
  it("opens the ribbon on a press that stays put", () => {
    const { el, onOpen, drag } = setup();
    pointer(el, "pointerdown", 100, 20);
    pointer(el, "pointerup", 100, 20, 0);
    expect(onOpen).toHaveBeenCalledOnce();
    drag.destroy();
    el.remove();
  });

  it("keeps the ribbon folded for a press that becomes a drag", () => {
    const { el, onOpen, drag } = setup();
    pointer(el, "pointerdown", 100, 20);
    pointer(el, "pointermove", 140, 20);
    pointer(el, "pointerup", 140, 20, 0);
    expect(onOpen).not.toHaveBeenCalled();
    drag.destroy();
    el.remove();
  });

  it("ignores the strip while the ribbon is open", () => {
    const { el, onOpen, drag } = setup(false);
    pointer(el, "pointerdown", 100, 20);
    pointer(el, "pointerup", 100, 20, 0);
    expect(onOpen).not.toHaveBeenCalled();
    drag.destroy();
    el.remove();
  });

  it("stops listening after destroy", () => {
    const { el, onOpen, drag } = setup();
    drag.destroy();
    pointer(el, "pointerdown", 100, 20);
    pointer(el, "pointerup", 100, 20, 0);
    expect(onOpen).not.toHaveBeenCalled();
    el.remove();
  });
});
