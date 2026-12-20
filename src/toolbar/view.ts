import type { TabId } from "../model/layout";
import type { ToolbarPosition } from "../model/types";
import type { ToolbarHost } from "./host";
import { ToolbarSurface } from "./surface";

/** Obsidian has no public slot above the workspace; fail soft if its layout changes. */
export function topbarMount(
  doc: Document,
): { parent: HTMLElement; before: HTMLElement } | null {
  const parent = doc.body.querySelector<HTMLElement>(".app-container");
  const before = parent?.querySelector<HTMLElement>(
    ":scope > .horizontal-main-container",
  );
  return parent && before ? { parent, before } : null;
}

export class ViewToolbar {
  private readonly surfaces = new Map<ToolbarPosition, ToolbarSurface>();
  private readonly host: ToolbarHost;
  private readonly parentEl: HTMLElement | null;
  private windowTab: TabId = "home";
  private frame = 0;

  constructor(host: ToolbarHost, parent?: HTMLElement) {
    this.host = host;
    this.parentEl = parent ?? null;
    if (!parent) this.host.containerEl.addClass("awesome-format-bar-host");
    this.sync();
  }

  sync(): void {
    const wanted = new Set(this.host.positions);
    if (!this.parentEl)
      this.host.containerEl.toggleClass(
        "awesome-format-bar-host--has-ribbon",
        wanted.has("top"),
      );
    for (const [position, surface] of this.surfaces) {
      if (wanted.has(position)) continue;
      surface.destroy();
      this.surfaces.delete(position);
    }
    for (const position of this.host.positions) {
      if (!this.surfaces.has(position))
        this.surfaces.set(
          position,
          new ToolbarSurface(
            this.host,
            position,
            this.parentEl ?? undefined,
            this.parentEl
              ? {
                  get: () => this.windowTab,
                  set: (id) => {
                    this.windowTab = id;
                  },
                }
              : undefined,
          ),
        );
    }
    this.queueRefresh();
  }

  rerender(): void {
    for (const surface of this.surfaces.values()) surface.rerender();
  }

  afterCommand(): void {
    for (const surface of this.surfaces.values()) surface.afterCommand();
  }

  queueRefresh(): void {
    const win = this.host.containerEl.ownerDocument.defaultView ?? window;
    if (this.frame) win.cancelAnimationFrame(this.frame);
    this.frame = win.requestAnimationFrame(() => {
      this.frame = 0;
      for (const surface of this.surfaces.values()) surface.refresh();
    });
  }

  destroy(): void {
    const win = this.host.containerEl.ownerDocument.defaultView ?? window;
    if (this.frame) win.cancelAnimationFrame(this.frame);
    for (const surface of this.surfaces.values()) surface.destroy();
    this.surfaces.clear();
    if (this.parentEl) this.parentEl.remove();
    else {
      this.host.containerEl.removeClass("awesome-format-bar-host--has-ribbon");
      this.host.containerEl.removeClass("awesome-format-bar-host");
    }
  }
}
