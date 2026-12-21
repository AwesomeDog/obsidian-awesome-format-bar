/** Pure snap decisions and the Electron drag for the folded window tab row. */

export const DRAG_THRESHOLD = 4;
export const SNAP_EDGE = 8;
export const SNAP_CORNER = 64;

export interface Bounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type SnapZone =
  | "maximize"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface DragStart {
  readonly x?: number;
  readonly y: number;
  readonly ratio?: number;
  readonly width?: number;
  readonly screenX: number;
  readonly screenY: number;
}

export function isDrag(
  dx: number,
  dy: number,
  threshold = DRAG_THRESHOLD,
): boolean {
  return Math.abs(dx) > threshold || Math.abs(dy) > threshold;
}

export function snapZone(
  screenX: number,
  screenY: number,
  bounds: Bounds,
  edge = SNAP_EDGE,
  corner = SNAP_CORNER,
): SnapZone | null {
  const left = screenX <= bounds.x + edge;
  const right = screenX >= bounds.x + bounds.width - 1 - edge;
  const top = screenY <= bounds.y + edge;
  const inside =
    screenX >= bounds.x - edge &&
    screenX <= bounds.x + bounds.width + edge &&
    screenY >= bounds.y - edge &&
    screenY <= bounds.y + bounds.height + edge;
  if (!inside) return null;
  if (left || right) {
    const side = left ? "left" : "right";
    if (screenY <= bounds.y + corner)
      return side === "left" ? "top-left" : "top-right";
    if (screenY >= bounds.y + bounds.height - 1 - corner)
      return side === "left" ? "bottom-left" : "bottom-right";
    return side;
  }
  return top ? "maximize" : null;
}

export function snapBounds(zone: SnapZone | null, area: Bounds): Bounds | null {
  if (!zone || zone === "maximize") return null;
  const halfW = Math.round(area.width / 2);
  const halfH = Math.round(area.height / 2);
  const leftSide = zone.endsWith("left");
  const x = leftSide ? area.x : area.x + halfW;
  const width = leftSide ? halfW : area.width - halfW;
  if (zone === "left" || zone === "right")
    return { x, y: area.y, width, height: area.height };
  const topRow = zone.startsWith("top");
  return {
    x,
    y: topRow ? area.y : area.y + halfH,
    width,
    height: topRow ? halfH : area.height - halfH,
  };
}

export function windowPosition(
  start: DragStart,
  screenX: number,
  screenY: number,
): { x: number; y: number } {
  const dx = screenX - start.screenX;
  const dy = screenY - start.screenY;
  if (start.ratio === undefined || start.width === undefined)
    return { x: Math.round((start.x ?? 0) + dx), y: Math.round(start.y + dy) };
  return {
    x: Math.round(screenX - start.ratio * start.width),
    y: Math.round(start.y + dy),
  };
}

export function sameBounds(
  a: Bounds | null | undefined,
  b: Bounds | null | undefined,
  slack = 2,
): boolean {
  if (!a || !b) return false;
  return (["x", "y", "width", "height"] as const).every(
    (key) => Math.abs(a[key] - b[key]) <= slack,
  );
}

interface ElectronWindow {
  getBounds(): Bounds;
  getPosition(): [number, number];
  getSize(): [number, number];
  setPosition(x: number, y: number): void;
  setSize(width: number, height: number): void;
  setBounds(bounds: Bounds): void;
  isMaximized(): boolean;
  isFullScreen(): boolean;
  maximize(): void;
  unmaximize(): void;
  blur(): void;
  focus(): void;
  moveTop(): void;
}

interface ElectronScreen {
  getDisplayNearestPoint(point: { x: number; y: number }): {
    bounds: Bounds;
    workArea: Bounds;
  };
  getCursorScreenPoint(): { x: number; y: number };
}

interface PreviewWindow {
  isDestroyed(): boolean;
  setIgnoreMouseEvents(ignore: boolean): void;
  loadURL(url: string): void;
  setBounds(bounds: Bounds): void;
  showInactive(): void;
  hide(): void;
  destroy(): void;
}

interface ElectronRemote {
  getCurrentWindow(): ElectronWindow;
  readonly screen: ElectronScreen;
  BrowserWindow: new (options: Record<string, unknown>) => PreviewWindow;
}

/** Obsidian exposes @electron/remote here; the require path covers older builds. */
function electronRemote(win: Window): ElectronRemote | null {
  try {
    const host = win as Window & {
      electron?: { remote?: ElectronRemote };
      require?: (id: string) => unknown;
    };
    const remote =
      host.electron?.remote ??
      (host.require?.("electron") as { remote?: ElectronRemote } | undefined)
        ?.remote ??
      (host.require?.("@electron/remote") as ElectronRemote | undefined);
    return remote && typeof remote.getCurrentWindow === "function"
      ? remote
      : null;
  } catch {
    return null;
  }
}

/** Obsidian internals vary by release; one failed call ends the drag quietly. */
function safe<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

const PREVIEW_TITLE = "awesome-format-bar-snap-preview";
const PREVIEW_INSET = 6;
const PREVIEW_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>${PREVIEW_TITLE}</title><style>
html, body { margin: 0; height: 100%; background: transparent; overflow: hidden; }
.box { position: absolute; inset: ${PREVIEW_INSET}px; border-radius: 8px;
  background: rgba(150, 150, 150, 0.28); border: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.18), 0 8px 24px rgba(0, 0, 0, 0.25); }
</style></head><body><div class="box"></div></body></html>`;

class SnapPreview {
  private win: PreviewWindow | null = null;
  private shown: Bounds | null = null;

  constructor(
    private readonly BrowserWindow: ElectronRemote["BrowserWindow"],
  ) {}

  show(bounds: Bounds, under: ElectronWindow): void {
    if (sameBounds(this.shown, bounds, 0)) return;
    if (!this.win || this.win.isDestroyed()) {
      this.win = new this.BrowserWindow({
        show: false,
        frame: false,
        transparent: true,
        backgroundColor: "#00000000",
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        focusable: false,
        skipTaskbar: true,
        hasShadow: false,
        thickFrame: false,
        title: PREVIEW_TITLE,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });
      this.win.setIgnoreMouseEvents(true);
      this.win.loadURL(
        `data:text/html;charset=utf-8,${encodeURIComponent(PREVIEW_HTML)}`,
      );
    }
    this.win.setBounds(bounds);
    if (!this.shown) {
      this.win.showInactive();
      safe(() => under.moveTop());
    }
    this.shown = { ...bounds };
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = null;
    if (this.win && !this.win.isDestroyed()) this.win.hide();
  }

  destroy(): void {
    this.shown = null;
    if (this.win && !this.win.isDestroyed()) this.win.destroy();
    this.win = null;
  }
}

interface StripPress {
  readonly id: number;
  readonly screenX: number;
  readonly screenY: number;
  readonly clientY: number;
  moving: {
    readonly appWin: ElectronWindow;
    readonly remote: ElectronRemote;
    readonly start: DragStart;
  } | null;
  cancelled: boolean;
  detached: boolean;
  frame: number;
  poll: number;
  last: { x: number; y: number };
}

export class StripDrag {
  private press: StripPress | null = null;
  private preview: SnapPreview | null = null;
  private snapped: {
    bounds: Bounds;
    restore: { width: number; height: number };
  } | null = null;

  constructor(
    private readonly el: HTMLElement,
    private readonly folded: () => boolean,
    private readonly onOpen: () => void,
  ) {
    el.addEventListener("pointerdown", this.onDown);
  }

  destroy(): void {
    this.endPress();
    this.el.removeEventListener("pointerdown", this.onDown);
    this.preview?.destroy();
    this.preview = null;
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !this.folded()) return;
    this.endPress();
    this.press = {
      id: event.pointerId,
      screenX: event.screenX,
      screenY: event.screenY,
      clientY: event.clientY,
      moving: null,
      cancelled: false,
      detached: false,
      frame: 0,
      poll: 0,
      last: { x: event.screenX, y: event.screenY },
    };
    try {
      this.el.setPointerCapture(event.pointerId);
    } catch {
      /* pointer already gone */
    }
    this.el.addEventListener("pointermove", this.onMove);
    this.el.addEventListener("pointerup", this.onUp);
    this.el.addEventListener("pointercancel", this.onUp);
    this.el.addEventListener("lostpointercapture", this.onUp);
  };

  private readonly onMove = (event: PointerEvent): void => {
    const p = this.press;
    if (!p || p.cancelled || event.pointerId !== p.id) return;
    try {
      if (!p.moving) {
        if (!isDrag(event.screenX - p.screenX, event.screenY - p.screenY))
          return;
        if (!this.begin(p, event)) return;
      }
      if (p.detached) {
        if (!(event.buttons & 1)) this.finish(p, event.screenX, event.screenY);
        return;
      }
      p.last = { x: event.screenX, y: event.screenY };
      if (p.frame) return;
      const win = this.el.ownerDocument.defaultView ?? window;
      p.frame = win.requestAnimationFrame(() => {
        p.frame = 0;
        if (this.press === p && p.moving) safe(() => this.move(p));
      });
    } catch {
      this.endPress();
    }
  };

  private begin(p: StripPress, event: PointerEvent): boolean {
    const win = this.el.ownerDocument.defaultView ?? window;
    const remote = electronRemote(win);
    const appWin = remote ? safe(() => remote.getCurrentWindow()) : null;
    if (
      !remote ||
      !appWin ||
      !this.el.ownerDocument.body.hasClass("is-hidden-frameless") ||
      safe(() => appWin.isFullScreen())
    ) {
      p.cancelled = true;
      return false;
    }
    const ratio = Math.min(
      1,
      Math.max(0, event.clientX / Math.max(1, win.innerWidth)),
    );
    const snapped = this.snapped;
    this.snapped = null;
    const base = {
      y: p.screenY - p.clientY,
      screenX: p.screenX,
      screenY: p.screenY,
    };
    if (safe(() => appWin.isMaximized())) {
      safe(() => appWin.unmaximize());
      if (safe(() => appWin.isMaximized())) {
        // Windows holds the mouse while a button is down, so unmaximize needs a blur.
        safe(() => appWin.blur());
        safe(() => appWin.unmaximize());
        safe(() => appWin.focus());
        if (safe(() => appWin.isMaximized())) {
          p.cancelled = true;
          return false;
        }
        p.detached = true;
      }
      const size = safe(() => appWin.getSize());
      p.moving = {
        appWin,
        remote,
        start: { ...base, ratio, width: size?.[0] ?? win.innerWidth },
      };
      if (p.detached) {
        p.last = { x: event.screenX, y: event.screenY };
        safe(() => this.move(p));
        this.followCursor(p);
        return false;
      }
    } else if (
      snapped &&
      sameBounds(
        safe(() => appWin.getBounds()),
        snapped.bounds,
      )
    ) {
      appWin.setSize(snapped.restore.width, snapped.restore.height);
      p.moving = {
        appWin,
        remote,
        start: { ...base, ratio, width: snapped.restore.width },
      };
    } else {
      const pos = safe(() => appWin.getPosition());
      if (!pos) {
        p.cancelled = true;
        return false;
      }
      p.moving = {
        appWin,
        remote,
        start: { ...base, x: pos[0], y: pos[1] },
      };
    }
    return true;
  }

  private move(p: StripPress): void {
    const moving = p.moving;
    if (!moving) return;
    const to = windowPosition(moving.start, p.last.x, p.last.y);
    moving.appWin.setPosition(to.x, to.y);
    const target = this.snapTarget(moving.remote, p.last.x, p.last.y);
    if (target) {
      if (!this.preview && moving.remote.BrowserWindow)
        this.preview = new SnapPreview(moving.remote.BrowserWindow);
      safe(() => this.preview?.show(target.bounds, moving.appWin));
    } else this.preview?.hide();
  }

  /** Every desktop gets the same zones: the OS never sees this drag, so it cannot tile on its own. */
  private snapTarget(
    remote: ElectronRemote,
    screenX: number,
    screenY: number,
  ): { zone: SnapZone; bounds: Bounds } | null {
    const screen = remote.screen;
    if (!screen || typeof screen.getDisplayNearestPoint !== "function")
      return null;
    const at = { x: Math.round(screenX), y: Math.round(screenY) };
    const display = safe(() => screen.getDisplayNearestPoint(at));
    if (!display) return null;
    const zone = snapZone(at.x, at.y, display.bounds);
    if (!zone) return null;
    const bounds =
      zone === "maximize"
        ? display.workArea
        : snapBounds(zone, display.workArea);
    return bounds ? { zone, bounds } : null;
  }

  /** A restored window may lose the pointer; the cursor is polled until the next up. */
  private followCursor(p: StripPress): void {
    const doc = this.el.ownerDocument;
    const win = doc.defaultView ?? window;
    const screen = p.moving?.remote.screen;
    doc.addEventListener("pointermove", this.onMove, true);
    doc.addEventListener("pointerup", this.onUp, true);
    const tick = (): void => {
      p.poll = 0;
      if (this.press !== p) return;
      const point = screen ? safe(() => screen.getCursorScreenPoint()) : null;
      if (point && (point.x !== p.last.x || point.y !== p.last.y)) {
        p.last = { x: point.x, y: point.y };
        safe(() => this.move(p));
      }
      p.poll = win.requestAnimationFrame(tick);
    };
    p.poll = win.requestAnimationFrame(tick);
  }

  private readonly onUp = (event: PointerEvent): void => {
    const p = this.press;
    if (!p || event.pointerId !== p.id) return;
    if (p.detached && event.type !== "pointerup") return;
    if (event.type === "pointerup" && p.moving && !p.cancelled) {
      this.finish(p, event.screenX, event.screenY);
      return;
    }
    const click = event.type === "pointerup" && !p.moving && !p.cancelled;
    this.endPress();
    if (click && this.folded()) this.onOpen();
  };

  private finish(p: StripPress, screenX: number, screenY: number): void {
    const moving = p.moving;
    if (!moving) {
      this.endPress();
      return;
    }
    const target = this.snapTarget(moving.remote, screenX, screenY);
    p.last = { x: screenX, y: screenY };
    safe(() => this.move(p));
    this.endPress();
    if (!target) return;
    const size = safe(() => moving.appWin.getSize());
    if (target.zone === "maximize") {
      safe(() => moving.appWin.maximize());
      return;
    }
    safe(() => moving.appWin.setBounds(target.bounds));
    if (size)
      this.snapped = {
        bounds: safe(() => moving.appWin.getBounds()) ?? target.bounds,
        restore: { width: size[0], height: size[1] },
      };
  }

  private endPress(): void {
    const p = this.press;
    if (!p) return;
    this.press = null;
    const win = this.el.ownerDocument.defaultView ?? window;
    if (p.frame) win.cancelAnimationFrame(p.frame);
    if (p.poll) win.cancelAnimationFrame(p.poll);
    this.preview?.hide();
    const doc = this.el.ownerDocument;
    doc.removeEventListener("pointermove", this.onMove, true);
    doc.removeEventListener("pointerup", this.onUp, true);
    this.el.removeEventListener("pointermove", this.onMove);
    this.el.removeEventListener("pointerup", this.onUp);
    this.el.removeEventListener("pointercancel", this.onUp);
    this.el.removeEventListener("lostpointercapture", this.onUp);
    try {
      if (this.el.hasPointerCapture(p.id)) this.el.releasePointerCapture(p.id);
    } catch {
      /* pointer already gone */
    }
  }
}
