import { setTooltip } from "obsidian";
import { t } from "../i18n/i18n";
import { commandById } from "../model/command-table";
import {
  BUILT_IN_COMMAND_TABS,
  COMPACT_GROUPS,
  PINNED_TAB,
  RIBBON_TABS,
  type RibbonGroup,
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
/** Collapse lives on `<body>` so every Ribbon shares it, and dies with the app. */
const RIBBON_COLLAPSED = "awesome-format-bar-ribbon-collapsed";

export class ToolbarSurface {
  readonly el: HTMLElement;
  private readonly buttons = new Map<HTMLButtonElement, CommandSpec>();
  private readonly host: ToolbarHost;
  private readonly position: ToolbarPosition;
  private readonly observer: ResizeObserver | null = null;
  private readonly boardObserver: MutationObserver | null = null;
  private activeTab: TabId = "home";
  private wasInTable = false;
  private autoSwitched = false;
  private tabBeforeTable: TabId = "home";
  private mainEl: HTMLElement | null = null;
  private overflowEl: HTMLButtonElement | null = null;
  private overflowed: CommandSpec[] = [];
  private measuredWidth = -1;

  constructor(host: ToolbarHost, position: ToolbarPosition) {
    this.host = host;
    this.position = position;
    const ribbon = position === "top";
    this.el = host.containerEl.createDiv({
      attr: { role: "toolbar" },
      cls: [
        "awesome-format-bar",
        `awesome-format-bar--${position}`,
        ribbon ? "awesome-format-bar--ribbon" : "awesome-format-bar--compact",
      ].join(" "),
      prepend: ribbon,
    });
    if (ribbon) this.renderRibbon();
    else this.renderCompact();
    if (position === "following") this.el.hide();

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
  }

  destroy(): void {
    this.observer?.disconnect();
    this.boardObserver?.disconnect();
    this.el.remove();
  }

  rerender(): void {
    this.buttons.clear();
    this.measuredWidth = -1;
    this.el.empty();
    if (this.position === "top") this.renderRibbon();
    else this.renderCompact();
    if (this.position === "following") this.el.hide();
  }

  private renderRibbon(): void {
    const tabs = this.el.createDiv({
      attr: { role: "tablist" },
      cls: "tab-row",
    });
    const panel = this.el.createDiv({
      attr: { role: "tabpanel" },
      cls: "tab-panel",
    });

    for (const tab of RIBBON_TABS) {
      const active = tab.id === this.activeTab;
      createTabButton(tabs, {
        active,
        cls: "tab",
        onClick: () => this.pickTab(tab.id),
        onKeydown: (event) => this.onTabKeydown(event, tab.id),
        text: tab.name,
      });
    }
    this.renderSearchToggle(tabs);
    this.renderCollapseToggle(tabs);
    this.renderGroups(panel);
  }

  private renderCollapseToggle(tabs: HTMLElement): void {
    const caret = createIconButton(tabs, {
      cls: "ribbon-collapse",
      icon: "chevron-up",
      label: this.collapsed ? t("Show commands") : t("Hide commands"),
      onClick: () => this.setCollapsed(!this.collapsed),
    });
    caret.addEventListener("pointerdown", (event) => event.preventDefault());
    this.syncCaret();
  }

  private renderSearchToggle(tabs: HTMLElement): void {
    const button = createIconButton(tabs, {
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
  ): void {
    const groupEl = panel.createDiv({ cls: "group" });
    const row = groupEl.createDiv({ cls: "group-buttons" });
    for (const spec of specs)
      this.buttons.set(createButton(row, spec, this.host), spec);
    groupEl.createDiv({ cls: "group-name", text: label });
  }

  private renderGroups(panel: HTMLElement): void {
    panel.empty();
    if (this.activeTab === PINNED_TAB.id) {
      this.renderPinned(panel);
      return;
    }
    const tab =
      BUILT_IN_COMMAND_TABS.find(
        (candidate) => candidate.id === this.activeTab,
      ) ?? BUILT_IN_COMMAND_TABS[0];
    for (const group of tab.groups as readonly RibbonGroup[])
      this.renderGroup(panel, group.name, group.commands.map(commandById));
    this.refresh();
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
    this.refresh();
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
      button.toggleClass("is-active", state.isLatched(spec));
    }
    if (this.position !== "top") this.layoutCompact();
    if (this.position === "following") this.positionFollowing();
  }

  private positionFollowing(): void {
    const doc = this.el.ownerDocument;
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
