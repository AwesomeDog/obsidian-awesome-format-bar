import { setTooltip } from "obsidian";
import { t } from "../i18n/i18n";
import { commandById } from "../model/command-table";
import {
  BUILT_IN_COMMAND_TABS,
  COMPACT_GROUPS,
  PINNED_TAB,
  RIBBON_LARGE_COMMANDS,
  ribbonRowOrder,
  RIBBON_TABS,
  type RibbonGroup,
  type RibbonIconColor,
  type RibbonPriority,
  type TabId,
} from "../model/layout";
import { pinnedGroupLabel, pinnedGroups } from "../model/pinned";
import { matchesCommand } from "../model/popups";
import type { CommandSpec, ToolbarPosition } from "../model/types";
import {
  createButton,
  createIconButton,
  createTabButton,
  runCommand,
} from "./button";
import { fitRibbon, fitTabs, RIBBON_LEVELS } from "./fit";
import { isFloatingOpen } from "./floating";
import { createSearchBox } from "./search-box";
import { StripDrag } from "./snap";
import type { ToolbarHost } from "./host";
import { resolveIcon } from "./icons";
import {
  openPopover,
  openSearchPopover,
  type PopoverItem,
  type PopoverSection,
} from "./popover";

const FOLLOWING_GAP = 8;
/** Mirrors the `--size-4-4` inline margin both Compact bars get in styles.css. */
const SIDE_MARGIN = 16;
const PINNED_EMPTY = "No pinned commands yet.";

interface TabState {
  readonly get: () => TabId;
  readonly set: (id: TabId) => void;
}
/** Collapse lives on `<body>` so every Ribbon shares it, and dies with the app. */
const RIBBON_COLLAPSED = "awesome-format-bar-ribbon-collapsed";
export const SINGLE_LINE_CLASS = "awesome-format-bar-single-line-ribbon";

export class ToolbarSurface {
  readonly el: HTMLElement;
  private readonly buttons = new Map<HTMLButtonElement, CommandSpec>();
  private readonly host: ToolbarHost;
  private readonly position: ToolbarPosition;
  private readonly windowRibbon: boolean;
  private readonly observer: ResizeObserver | null = null;
  private readonly boardObserver: MutationObserver | null = null;
  private readonly followingEvents = new AbortController();
  private selecting = false;
  private readonly tabState: TabState | null;
  private ownTab: TabId = "home";
  private wasInTable = false;
  private autoSwitched = false;
  private tabBeforeTable: TabId = "home";
  private mainEl: HTMLElement | null = null;
  private overflowEl: HTMLButtonElement | null = null;
  private overflowed: CommandSpec[] = [];
  private measuredWidth = -1;
  private ribbonGroups: {
    el: HTMLElement;
    specs: readonly CommandSpec[];
    priority: RibbonPriority;
  }[] = [];
  private ribbonPanel: HTMLElement | null = null;
  private ribbonMoreEl: HTMLButtonElement | null = null;
  private tabMoreEl: HTMLButtonElement | null = null;
  private tabOverflow: TabId[] = [];
  private ribbonObserver: ResizeObserver | null = null;
  private ribbonFrame = 0;
  private ribbonWidth = -1;
  private styleTimer = 0;
  private collapseTimer = 0;
  private outsideDown = false;
  private stripDrag: StripDrag | null = null;

  /** Menus, dialogs, notices and our own layers belong to what the ribbon is doing. */
  private readonly onOutsideDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    this.outsideDown =
      this.autoCollapses() &&
      !!target &&
      !this.el.contains(target) &&
      !target.closest?.(
        ".awesome-format-bar--menu, .menu, .modal-container, .notice-container, .tooltip",
      );
  };

  private readonly onOutsideUp = (): void => {
    if (!this.outsideDown) return;
    this.outsideDown = false;
    // Fold after the click is over, so the page never moves under the pointer.
    const win = this.el.ownerDocument.defaultView;
    if (win) win.clearTimeout(this.collapseTimer);
    this.collapseTimer =
      win?.setTimeout(() => {
        if (this.autoCollapses() && !isFloatingOpen()) this.setCollapsed(true);
      }, 0) ?? 0;
  };

  constructor(
    host: ToolbarHost,
    position: ToolbarPosition,
    parent?: HTMLElement,
    tabState?: TabState,
  ) {
    this.host = host;
    this.position = position;
    this.windowRibbon = position === "top" && parent !== undefined;
    this.tabState = tabState ?? null;
    const ribbon = position === "top";
    this.el = (parent ?? host.containerEl).createDiv({
      attr: { role: "toolbar" },
      cls: [
        "awesome-format-bar",
        `awesome-format-bar--${position}`,
        ribbon ? "awesome-format-bar--ribbon" : "awesome-format-bar--compact",
      ].join(" "),
      prepend: ribbon && !parent,
    });
    if (ribbon) this.renderRibbon();
    else this.renderCompact();
    if (position === "following") {
      this.el.hide();
      const doc = this.el.ownerDocument;
      const { signal } = this.followingEvents;
      // A selection ends on pointerup; showing mid-drag would chase the mouse.
      const onPointer = (event: PointerEvent | FocusEvent): void => {
        this.selecting = event.type === "pointerdown";
        if (event.type === "pointerup") this.positionFollowing();
      };
      doc.addEventListener("pointerdown", onPointer, {
        capture: true,
        signal,
      });
      doc.addEventListener("pointerup", onPointer, { capture: true, signal });
      doc.addEventListener("pointercancel", onPointer, {
        capture: true,
        signal,
      });
      doc.defaultView?.addEventListener("blur", onPointer, { signal });
    }

    // Canvas pans and zooms by restyling its board, frame by frame, with no event.
    const board = host.containerEl.querySelector(".canvas");
    if (position === "following" && board) {
      this.boardObserver = new MutationObserver(() => this.positionFollowing());
      this.boardObserver.observe(board, { attributeFilter: ["style"] });
    }

    if (!ribbon) {
      // The view is watched too, or widening it never unfolds.
      this.observer = new ResizeObserver(() => this.layoutCompact(true));
      this.observer.observe(this.el);
      this.observer.observe(host.containerEl);
    }
    if (this.windowRibbon) {
      const doc = this.el.ownerDocument;
      doc.addEventListener("pointerdown", this.onOutsideDown, true);
      doc.addEventListener("pointerup", this.onOutsideUp, true);
    }
  }

  /** The window bar's tab survives a rerender; a view bar owns its own. */
  private get activeTab(): TabId {
    return this.tabState ? this.tabState.get() : this.ownTab;
  }

  private set activeTab(id: TabId) {
    if (this.tabState) this.tabState.set(id);
    else this.ownTab = id;
  }

  destroy(): void {
    this.stripDrag?.destroy();
    this.stripDrag = null;
    this.observer?.disconnect();
    this.boardObserver?.disconnect();
    this.ribbonObserver?.disconnect();
    this.followingEvents.abort();
    const win = this.el.ownerDocument.defaultView ?? window;
    win.clearInterval(this.styleTimer);
    win.clearTimeout(this.collapseTimer);
    if (this.ribbonFrame) win.cancelAnimationFrame(this.ribbonFrame);
    if (this.windowRibbon) {
      const doc = this.el.ownerDocument;
      doc.removeEventListener("pointerdown", this.onOutsideDown, true);
      doc.removeEventListener("pointerup", this.onOutsideUp, true);
    }
    this.el.remove();
  }

  rerender(): void {
    this.stripDrag?.destroy();
    this.stripDrag = null;
    this.buttons.clear();
    this.measuredWidth = -1;
    this.ribbonObserver?.disconnect();
    this.ribbonObserver = null;
    this.ribbonMoreEl = null;
    this.tabMoreEl = null;
    this.tabOverflow = [];
    this.ribbonGroups = [];
    this.ribbonWidth = -1;
    this.el.empty();
    if (this.position === "top") this.renderRibbon();
    else this.renderCompact();
    if (this.position === "following") this.el.hide();
  }

  private renderRibbon(): void {
    const tabs = this.el.createDiv({ cls: "tab-row" });
    let tabList = tabs;
    let end = tabs;
    if (this.windowRibbon) {
      this.renderQuickAccess(tabs);
      tabList = tabs.createDiv({
        attr: { role: "tablist" },
        cls: "ribbon-tabs",
      });
      this.stripDrag = new StripDrag(
        tabs.createDiv({ cls: "ribbon-tab-spacer" }),
        () => this.host.autoCollapse && this.collapsed,
        () => this.setCollapsed(false),
      );
      end = tabs.createDiv({ cls: "ribbon-tab-end" });
    } else tabs.setAttr("role", "tablist");
    const panel = this.el.createDiv({
      attr: { role: "tabpanel" },
      cls: "tab-panel",
    });

    for (const tab of RIBBON_TABS) {
      const active = tab.id === this.activeTab;
      const button = createTabButton(tabList, {
        active,
        cls: "tab",
        onClick: () => this.pickTab(tab.id),
        onKeydown: (event) => this.onTabKeydown(event, tab.id),
        text: tab.name,
      });
      button.addEventListener("dblclick", () => this.setCollapsed(true));
    }
    if (this.windowRibbon) {
      const more = createIconButton(tabList, {
        cls: "tab-more",
        icon: "chevron-down",
        label: t("More tabs"),
        onClick: () => this.openTabOverflow(),
      });
      more.addEventListener("pointerdown", (event) => event.preventDefault());
      this.tabMoreEl = more;
    }
    this.renderSearchToggle(end);
    this.renderCollapseToggle(end);
    this.renderGroups(panel);
  }

  private renderQuickAccess(tabs: HTMLElement): void {
    const qat = tabs.createDiv({ cls: "ribbon-qat" });
    for (const id of ["undo", "redo"] as const) {
      const spec = commandById(id);
      this.buttons.set(createButton(qat, spec, this.host), spec);
    }
  }

  private renderCollapseToggle(end: HTMLElement): void {
    const caret = createIconButton(end, {
      cls: "ribbon-collapse",
      icon: "chevron-up",
      label: this.collapsed ? t("Show commands") : t("Hide commands"),
      onClick: () => this.setCollapsed(!this.collapsed),
    });
    caret.addEventListener("pointerdown", (event) => event.preventDefault());
    this.syncCaret();
  }

  private renderSearchToggle(end: HTMLElement): void {
    if (this.windowRibbon) {
      const box = createSearchBox(end, {
        label: t("Search…"),
        onChange: () => {},
        placeholder: t("Search…"),
      });
      box.el.readOnly = true;
      box.el.addEventListener("pointerdown", (event) => event.preventDefault());
      box.el.addEventListener("click", () =>
        openSearchPopover(
          box.el,
          (query) => this.commandSections(box.el, query),
          () => this.host.focusEditor(),
        ),
      );
      return;
    }
    const button = createIconButton(end, {
      cls: "ribbon-search",
      icon: "search",
      label: t("Search…"),
      onClick: () =>
        openSearchPopover(
          button,
          (query) => this.commandSections(button, query),
          () => this.host.focusEditor(),
        ),
    });
    button.addEventListener("pointerdown", (event) => event.preventDefault());
  }

  private get collapsed(): boolean {
    return this.el.ownerDocument.body.hasClass(RIBBON_COLLAPSED);
  }

  private autoCollapses(): boolean {
    return this.windowRibbon && this.host.autoCollapse && !this.collapsed;
  }

  private get singleLine(): boolean {
    return (
      this.windowRibbon &&
      this.el.ownerDocument.body.hasClass(SINGLE_LINE_CLASS)
    );
  }

  afterCommand(): void {
    if (this.autoCollapses() && !isFloatingOpen()) this.setCollapsed(true);
  }

  private setCollapsed(collapsed: boolean): void {
    this.el.ownerDocument.body.toggleClass(RIBBON_COLLAPSED, collapsed);
    this.syncCaret();
  }

  private syncCaret(): void {
    const caret = this.el.querySelector<HTMLElement>(".ribbon-collapse");
    if (!caret) return;
    const label = this.collapsed ? t("Show commands") : t("Hide commands");
    caret.setAttribute("aria-expanded", String(!this.collapsed));
    caret.setAttribute("aria-label", label);
    setTooltip(caret, label);
  }

  private renderGroup(
    panel: HTMLElement,
    label: string,
    specs: readonly CommandSpec[],
    color?: RibbonIconColor,
    priority: RibbonPriority = "normal",
    iconOnly = false,
  ): void {
    const groupEl = panel.createDiv({
      attr: { "data-level": "0" },
      cls: "group",
    });
    const row = groupEl.createDiv({ cls: "group-buttons" });
    if (this.windowRibbon) this.renderColumns(row, specs, color, iconOnly);
    else
      for (const spec of specs)
        this.buttons.set(createButton(row, spec, this.host), spec);
    if (this.windowRibbon) {
      const more = groupEl.createEl("button", {
        attr: { "aria-label": label, type: "button" },
        cls: "format-button group-more is-large",
      });
      const icon = more.createSpan({ cls: "button-icon" });
      icon.setAttr("data-color", color ?? "accent");
      resolveIcon(icon, "chevron-down");
      more.createSpan({ cls: "button-label", text: label });
      setTooltip(more, label);
      more.addEventListener("pointerdown", (event) => event.preventDefault());
      more.addEventListener("click", () =>
        openPopover(
          more,
          [
            {
              items: specs
                .filter((spec) => this.host.state().isEnabled(spec))
                .map((spec) => ({
                  icon: spec.icon,
                  label: spec.name,
                  onChoose: () => runCommand(more, spec, this.host),
                })),
              title: label,
            },
          ],
          () => this.host.focusEditor(),
        ),
      );
    }
    groupEl.createDiv({ cls: "group-name", text: label });
    if (this.windowRibbon)
      this.ribbonGroups.push({ el: groupEl, specs, priority });
  }

  /** Word stacks three small buttons per column; a large button owns its column. */
  private renderColumns(
    row: HTMLElement,
    specs: readonly CommandSpec[],
    color?: RibbonIconColor,
    iconOnly = false,
  ): void {
    let column: HTMLElement | null = null;
    let stacked = 0;
    for (const spec of specs) {
      const large = (RIBBON_LARGE_COMMANDS as readonly string[]).includes(
        spec.id,
      );
      if (!large && column && stacked < 3) {
        const button = createButton(column, spec, this.host, {
          color,
          label: true,
        });
        if (iconOnly) button.addClass("is-icon-only");
        this.buttons.set(button, spec);
        stacked += 1;
        continue;
      }
      column = row.createDiv({ cls: "group-column" });
      stacked = 0;
      const button = createButton(column, spec, this.host, {
        color: large ? "accent" : color,
        label: !large,
        large,
      });
      if (iconOnly && !large) button.addClass("is-icon-only");
      this.buttons.set(button, spec);
      if (large) column = null;
      else stacked = 1;
    }
  }

  private openTabOverflow(): void {
    const more = this.tabMoreEl;
    if (!more) return;
    openPopover(
      more,
      [
        {
          items: this.tabOverflow.map((id) => ({
            label: RIBBON_TABS.find((tab) => tab.id === id)?.name ?? id,
            onChoose: () => this.pickTab(id),
          })),
          title: t("More tabs"),
        },
      ],
      () => this.host.focusEditor(),
    );
  }

  private renderGroups(panel: HTMLElement): void {
    panel.empty();
    this.ribbonGroups = [];
    this.ribbonMoreEl = null;
    this.ribbonPanel = panel;
    if (this.activeTab === PINNED_TAB.id) this.renderPinned(panel);
    else {
      const tab =
        BUILT_IN_COMMAND_TABS.find(
          (candidate) => candidate.id === this.activeTab,
        ) ?? BUILT_IN_COMMAND_TABS[0];
      for (const group of tab.groups as readonly RibbonGroup[]) {
        // The window QAT already carries Undo/Redo.
        const commands = this.windowRibbon
          ? group.commands.filter((id) => id !== "undo" && id !== "redo")
          : group.commands;
        this.renderGroup(
          panel,
          group.name,
          (this.singleLine ? ribbonRowOrder(commands) : commands).map(
            commandById,
          ),
          group.color,
          group.priority,
          group.iconOnly,
        );
      }
    }
    this.refresh();
    if (this.windowRibbon) this.initRibbonLayout(panel);
  }

  private initRibbonLayout(panel: HTMLElement): void {
    this.ribbonObserver?.disconnect();
    const more = panel.createEl("button", {
      attr: { "aria-label": t("More commands"), type: "button" },
      cls: "format-button ribbon-more",
    });
    resolveIcon(more, "more-horizontal");
    setTooltip(more, t("More commands"));
    more.addEventListener("pointerdown", (event) => event.preventDefault());
    more.addEventListener("click", () =>
      openPopover(more, this.commandSections(more, ""), () =>
        this.host.focusEditor(),
      ),
    );
    this.ribbonMoreEl = more;
    this.ribbonObserver = new ResizeObserver(() => {
      const win = this.el.ownerDocument.defaultView ?? window;
      if (this.ribbonFrame) return;
      this.ribbonFrame = win.requestAnimationFrame(() => {
        this.ribbonFrame = 0;
        this.layoutRibbon(true);
      });
    });
    this.ribbonObserver.observe(this.el);
    this.layoutRibbon(true);
    this.awaitRibbonStyles();
  }

  private layoutRibbon(force = false): void {
    const more = this.ribbonMoreEl;
    const panel = this.ribbonPanel;
    const groups = this.ribbonGroups;
    if (!more || !panel || groups.length === 0) return;
    const width = panel.clientWidth;
    if (!force && width === this.ribbonWidth) return;
    this.ribbonWidth = width;
    for (const { el } of groups) el.removeClass("is-hidden");
    more.removeClass("is-visible");
    const hit = more.offsetWidth || 26;
    const widths = groups.map(({ el }) => {
      const at: number[] = [];
      for (let level = 0; level < RIBBON_LEVELS; level++) {
        el.setAttr("data-level", String(level));
        at.push(el.offsetWidth);
      }
      el.setAttr("data-level", "0");
      return at;
    });
    const fit = fitRibbon(
      widths,
      width,
      hit + 8,
      0,
      groups.map(({ priority }) => priority),
    );
    groups.forEach(({ el }, index) =>
      el.setAttr("data-level", String(fit.levels[index] ?? 0)),
    );
    for (const index of fit.hidden) groups[index]?.el.addClass("is-hidden");
    if (fit.hidden.length) more.addClass("is-visible");
    this.layoutTabs();
  }

  /** Narrow windows keep the active tab and move the rest into one drop-down. */
  private layoutTabs(): void {
    const list = this.el.querySelector<HTMLElement>(".ribbon-tabs");
    const more = this.tabMoreEl;
    if (!list || !more) return;
    const tabs = Array.from(list.querySelectorAll<HTMLElement>(".tab"));
    for (const tab of tabs) tab.removeClass("is-hidden");
    more.removeClass("is-visible");
    const active = RIBBON_TABS.findIndex((tab) => tab.id === this.activeTab);
    const fit = fitTabs(
      tabs.map((tab) => tab.offsetWidth),
      list.clientWidth,
      active,
      26,
    );
    const hidden = new Set(fit.overflow);
    tabs.forEach((tab, index) =>
      tab.toggleClass("is-hidden", hidden.has(index)),
    );
    this.tabOverflow = fit.overflow
      .map((index) => RIBBON_TABS[index]?.id)
      .filter((id): id is TabId => Boolean(id));
    if (fit.overflow.length) more.addClass("is-visible");
  }

  /** The stylesheet can arrive after the bar; widths measured too early are wrong. */
  private awaitRibbonStyles(): void {
    const win = this.el.ownerDocument.defaultView ?? window;
    win.clearInterval(this.styleTimer);
    const styled = (): boolean => {
      const probe = this.el.createDiv({ cls: "ribbon-tabs" });
      const display = win.getComputedStyle(probe).display;
      probe.remove();
      return display === "flex";
    };
    if (styled()) return;
    let tries = 0;
    this.styleTimer = win.setInterval(() => {
      if (!this.el.isConnected || ++tries > 200) {
        win.clearInterval(this.styleTimer);
        return;
      }
      if (!styled()) return;
      win.clearInterval(this.styleTimer);
      this.layoutRibbon(true);
    }, 50);
  }

  /** Rebuilt on every open: a pinned command may have gone since. */
  private pinnedGroups(): readonly {
    label: string;
    specs: readonly CommandSpec[];
  }[] {
    const byCommand = new Map(
      this.host.pinnedSpecs().map((spec) => [spec.registeredCommandId, spec]),
    );
    return pinnedGroups(this.host.pinnedCommands()).map((group) => ({
      label: pinnedGroupLabel(group.name),
      specs: group.commands
        .map((entry) => byCommand.get(entry.commandId))
        .filter((spec): spec is CommandSpec => Boolean(spec)),
    }));
  }

  private renderPinned(panel: HTMLElement): void {
    const actions = panel.createDiv({ cls: "pinned-actions" });
    createIconButton(actions, {
      icon: "pencil",
      label: t("Manage Pinned"),
      onClick: () => this.host.editPinned(),
    });

    const groups = this.pinnedGroups();
    if (groups.length === 0) {
      const groupEl = panel.createDiv({ cls: "group" });
      groupEl.createDiv({ cls: "group-empty", text: t(PINNED_EMPTY) });
    }
    for (const { label, specs } of groups)
      this.renderGroup(panel, label, specs);
  }

  /** Word activates its Table tab on entering a table; a manual pick wins. */
  private followTable(inTable: boolean): boolean {
    if (this.position !== "top" || inTable === this.wasInTable) return false;
    this.wasInTable = inTable;
    if (!inTable) {
      if (!this.autoSwitched) return false;
      this.autoSwitched = false;
      this.selectTab(this.tabBeforeTable);
      return true;
    }
    if (this.activeTab === "table") return false;
    this.tabBeforeTable = this.activeTab;
    this.autoSwitched = true;
    this.selectTab("table");
    return true;
  }

  private pickTab(id: TabId): void {
    if (this.collapsed) this.setCollapsed(false);
    this.autoSwitched = false;
    this.selectTab(id);
  }

  private selectTab(id: TabId): void {
    if (id === this.activeTab) return;
    this.activeTab = id;
    this.buttons.clear();
    const tabs = this.el.querySelectorAll<HTMLElement>(".tab");
    RIBBON_TABS.forEach((tab, index) => {
      const tabEl = tabs.item(index);
      const active = tab.id === id;
      tabEl?.toggleClass("is-active", active);
      tabEl?.setAttribute("aria-selected", String(active));
      tabEl?.setAttribute("tabindex", active ? "0" : "-1");
    });
    const panel = this.el.querySelector<HTMLElement>(".tab-panel");
    if (panel) this.renderGroups(panel);
    this.layoutTabs();
  }

  private onTabKeydown(event: KeyboardEvent, id: TabId): void {
    const index = RIBBON_TABS.findIndex((tab) => tab.id === id);
    const target =
      event.key === "ArrowRight"
        ? (index + 1) % RIBBON_TABS.length
        : event.key === "ArrowLeft"
          ? (index - 1 + RIBBON_TABS.length) % RIBBON_TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? RIBBON_TABS.length - 1
              : -1;
    if (target < 0) return;
    event.preventDefault();
    const tab = RIBBON_TABS[target];
    if (!tab) return;
    this.pickTab(tab.id);
    this.el.querySelectorAll<HTMLElement>(".tab").item(target)?.focus();
  }

  private renderCompact(): void {
    const main = this.el.createDiv({ cls: "button-row" });
    this.mainEl = main;
    COMPACT_GROUPS.forEach((group, index) => {
      if (index > 0) main.createDiv({ cls: "separator" });
      for (const id of group) {
        const spec = commandById(id);
        this.buttons.set(createButton(main, spec, this.host), spec);
      }
    });

    const overflow = this.el.createEl("button", {
      attr: { "aria-label": t("More commands"), type: "button" },
      cls: "format-button",
    });
    resolveIcon(overflow, "more-horizontal");
    setTooltip(overflow, t("More commands"), { placement: "top" });
    overflow.addEventListener("pointerdown", (event) => event.preventDefault());
    overflow.addEventListener("click", () => this.openOverflow(overflow));
    this.overflowEl = overflow;
    this.refresh();
  }

  private availableWidth(): number {
    const container = this.host.containerEl;
    const style = container.ownerDocument.defaultView
      ? getComputedStyle(container)
      : null;
    const pad = style
      ? (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0)
      : 0;
    return Math.max(0, container.clientWidth - pad - 2 * SIDE_MARGIN);
  }

  /** Reflow only when the width moved; `refresh()` fires on every keystroke. */
  private layoutCompact(force = false): void {
    const main = this.mainEl;
    const overflow = this.overflowEl;
    if (!main || !overflow) return;

    const width = this.availableWidth();
    if (!force && width === this.measuredWidth) return;
    this.measuredWidth = width;

    for (const [button] of this.buttons) button.removeClass("is-hidden");
    overflow.removeClass("is-hidden");

    const budget = width - overflow.offsetWidth - 12;
    const children = Array.from(main.children) as HTMLElement[];
    let used = 0;
    this.overflowed = [];

    for (const child of children) {
      used += child.offsetWidth;
      if (child.hasClass("separator") || used <= budget) continue;
      child.addClass("is-hidden");
      const spec = this.buttons.get(child as HTMLButtonElement);
      if (spec) this.overflowed.push(spec);
    }

    let seenVisible = false;
    let pending: HTMLElement | null = null;
    for (const child of children) {
      if (child.hasClass("separator")) {
        child.addClass("is-hidden");
        pending = seenVisible ? child : null;
        continue;
      }
      if (child.hasClass("is-hidden")) continue;
      pending?.removeClass("is-hidden");
      pending = null;
      seenVisible = true;
    }
  }

  /** Ribbon search and the overflow menu read the same grouped command list. */
  private commandSections(
    anchor: HTMLElement,
    query: string,
    hidden: readonly CommandSpec[] = [],
  ): readonly PopoverSection[] {
    const sections: PopoverSection[] = [];
    const state = this.host.state();
    const hiddenIds = new Set(hidden.map((spec) => spec.id));
    const toItem = (spec: CommandSpec): PopoverItem => ({
      icon: spec.icon,
      label: spec.name,
      onChoose: () => runCommand(anchor, spec, this.host),
    });
    const visible = (specs: readonly CommandSpec[]): PopoverItem[] =>
      specs
        .filter((spec) => state.isEnabled(spec) && matchesCommand(spec, query))
        .map(toItem);
    const add = (title: string, items: readonly PopoverItem[]): void => {
      if (items.length) sections.push({ items, title });
    };

    if (hidden.length) add(t("Hidden by width"), visible(hidden));
    for (const tab of BUILT_IN_COMMAND_TABS) {
      for (const group of tab.groups as readonly RibbonGroup[]) {
        add(
          t("{tab} · {group}", { tab: tab.name, group: group.name }),
          visible(
            group.commands
              .filter((id) => !hiddenIds.has(id))
              .map((id) => commandById(id)),
          ),
        );
      }
    }
    for (const { label, specs } of this.pinnedGroups()) {
      add(
        t("{tab} · {group}", { tab: PINNED_TAB.name, group: label }),
        specs
          .filter((spec) => matchesCommand(spec, query))
          .map((spec) => ({
            ...toItem(spec),
            disabled: !state.isEnabled(spec),
          })),
      );
    }
    return sections;
  }

  private openOverflow(anchor: HTMLButtonElement): void {
    openPopover(anchor, this.commandSections(anchor, "", this.overflowed), () =>
      this.host.focusEditor(),
    );
  }

  refresh(): void {
    const state = this.host.state();
    // Switching re-renders the panel, which refreshes; the rest is stale work.
    if (this.followTable(state.inTable)) return;
    for (const [button, spec] of this.buttons) {
      const enabled = state.isEnabled(spec);
      button.disabled = !enabled;
      button.setAttribute("aria-disabled", String(!enabled));
      const latched = state.isLatched(spec);
      button.toggleClass("is-active", latched);
      if (latched) button.setAttr("aria-pressed", "true");
      else button.removeAttribute("aria-pressed");
    }
    if (this.position !== "top") this.layoutCompact();
    if (this.position === "following") this.positionFollowing();
  }

  private positionFollowing(): void {
    const doc = this.el.ownerDocument;
    if (this.selecting) {
      this.el.hide();
      return;
    }
    // A Canvas card edits in an iframe, so the selection is the frame's own.
    const focused = doc.activeElement;
    const frame = focused?.instanceOf(HTMLIFrameElement) ? focused : null;
    // Null for a cross-origin frame, such as a web page card.
    const selection = (frame ? frame.contentDocument : doc)?.getSelection();
    const range =
      selection && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const container = this.host.containerEl;
    if (!range || !container.contains(frame ?? range.commonAncestorContainer)) {
      this.el.hide();
      return;
    }

    this.el.show();
    const box = container.getBoundingClientRect();
    const originX = box.left + container.clientLeft;
    const originY = box.top + container.clientTop;
    const target = frame
      ? frameRect(frame, range.getBoundingClientRect())
      : range.getBoundingClientRect();
    const size = this.el.getBoundingClientRect();
    const above = target.top - originY - size.height - FOLLOWING_GAP;
    const below = target.bottom - originY + FOLLOWING_GAP;
    const top = above >= 0 ? above : below;
    if (top + size.height > container.clientHeight) {
      this.el.hide();
      return;
    }
    const centered = target.left + target.width / 2 - size.width / 2 - originX;
    const limit = Math.max(
      SIDE_MARGIN,
      container.clientWidth - size.width - SIDE_MARGIN,
    );
    this.el.style.top = `${top}px`;
    this.el.style.left = `${Math.min(Math.max(SIDE_MARGIN, centered), limit)}px`;
  }
}

/** Lifts a rect out of an iframe; Canvas zoom scales the frame, not its inside. */
function frameRect(frame: HTMLIFrameElement, inner: DOMRect): DOMRect {
  const outer = frame.getBoundingClientRect();
  const scale = frame.offsetWidth ? outer.width / frame.offsetWidth : 1;
  return new DOMRect(
    outer.left + inner.left * scale,
    outer.top + inner.top * scale,
    inner.width * scale,
    inner.height * scale,
  );
}
