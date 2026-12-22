import type { Extension } from "@codemirror/state";
import {
  ItemView,
  MarkdownView,
  Notice,
  Platform,
  Plugin,
  addIcon,
  getLanguage,
  type App,
  type Editor,
  type Events,
  type MarkdownFileInfo,
  type Menu,
} from "obsidian";
import { commit, hasSelection, selectionRanges } from "./commands/apply";
import { addCommandsToMenu } from "./editor-menu";
import {
  exitFullscreen,
  isFocusModeOn,
  isZenModeOn,
} from "./commands/dispatch";
import {
  canRun,
  executeSpec,
  resolveContext,
  runConditions,
} from "./commands/execute";
import {
  activeFormatCommands,
  latchedCommands,
  missingForwardedCommands,
  readToggleSnapshot,
  registeredCommandName,
  registeredHotkey,
} from "./commands/registered";
import type { Range } from "./editor-ops/plan";
import {
  captureFormat,
  paintFormat,
  type InlineFormat,
} from "./editor-ops/painter";
import {
  insertCellBreak,
  planTableEnter,
  planTableTab,
  type TableFormat,
} from "./editor-ops/table";
import { setLanguage, t } from "./i18n/i18n";
import { COMMANDS, commandById } from "./model/command-table";
import { loadLocalFonts } from "./model/fonts";
import {
  DEFAULT_SETTINGS,
  editorMenuEnabled,
  enabledToolbarPositions,
  normalizeSettings,
} from "./model/preferences";
import {
  flattenPinnedGroups,
  movePinnedGroup,
  movePinnedToGroup,
  movePinnedWithinGroup,
  pinnedGroups,
  pinnedSpecs,
  renamePinnedGroup,
} from "./model/pinned";
import type {
  CommandSpec,
  PinnedCommand,
  Settings,
  ToolbarPosition,
} from "./model/types";
import { openPinnedManager, pickIcon, pickPinnedCommand } from "./pin";
import { sortTableOnHeaderClick } from "./reading-table";
import {
  isRecording,
  pollRecording,
  recordingClock,
  toggleRecording,
} from "./recording";
import { FormatBarSettingTab } from "./settings";
import { CodeLanguageSuggest } from "./suggest";
import type { ToolbarHost, ToolbarState } from "./toolbar/host";
import { missingIcons } from "./toolbar/icons";
import { closeFloating } from "./toolbar/floating";
import { SINGLE_LINE_CLASS } from "./toolbar/surface";
import { topbarMount, ViewToolbar } from "./toolbar/view";
import {
  isTypewriterModeEnabled,
  toggleTypewriterMode,
  TYPEWRITER,
} from "./typewriter";
import { SHOW_WHITESPACE } from "./whitespace";

const PLACEHOLDER_SVG =
  '<circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="8"/><path d="M50 32v24" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="68" r="4" fill="currentColor"/>';

/** On <body>: the Reading view sort arrow is drawn by CSS. */
const SORTABLE_CLASS = "awesome-format-bar-sortable";
const AUTO_COLLAPSE_CLASS = "awesome-format-bar-autocollapse";

/** On <body>: the Format Painter is armed, so the editor shows a crosshair. */
const PAINTER_CLASS = "awesome-format-bar-painter";

/** Word latches its painter on a double click; this is that window. */
const DOUBLE_CLICK_MS = 400;

/** The recorder keeps its state to itself, so the bar has to ask. */
const RECORDING_POLL_MS = 1000;

/** Two suggesters on one fence stack two popovers; the others came first. */
const CONFLICTING_SUGGESTERS = new Set([
  "code-fence-completer",
  "code-language-completer",
  "tips",
]);

/** A keyboard selection ends on a keyup, so navigation keys paint too. */
const NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);

interface Painter {
  readonly format: InlineFormat;
  source: string;
  continuous: boolean;
  readonly armedAt: number;
}

function keyOf(ranges: readonly Range[]): string {
  return ranges.map((range) => `${range.from}:${range.to}`).join(",");
}

const STROKE = 'fill="none" stroke="currentColor" stroke-width="8"';
const TABLE_BOX = `<rect ${STROKE} x="13" y="13" width="74" height="74" rx="8"/>`;

const TABLE_ROW_DELETE = [
  TABLE_BOX,
  `<path ${STROKE} d="M13 50H87" stroke-linecap="round"/>`,
  `<path ${STROKE} d="M30 68H70" stroke-linecap="round"/>`,
].join("");

const TABLE_COLUMN_DELETE = [
  TABLE_BOX,
  `<path ${STROKE} d="M50 13V87" stroke-linecap="round"/>`,
  `<path ${STROKE} d="M68 30V70" stroke-linecap="round"/>`,
].join("");

export default class AwesomeFormatBarPlugin extends Plugin {
  settings: Settings = structuredClone(DEFAULT_SETTINGS);

  private readonly toolbars = new Map<ItemView, ViewToolbar>();

  /** One ribbon per Electron window on desktop; pop-outs have their own document. */
  private readonly windowRibbons = new Map<
    Document,
    { el: HTMLElement; toolbar: ViewToolbar }
  >();

  /** Pop-out windows bind their own; `window-close` unbinds theirs. */
  private readonly boundDocuments = new Map<Document, () => void>();

  /** Mutable on purpose: Obsidian re-reads this array on `updateOptions()`. */
  private readonly editorExtensions: Extension[] = [];

  private painter: Painter | null = null;

  private painterOff: Array<() => void> = [];

  override async onload(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());
    await this.saveData(this.settings);
    // Before anything reads a name: it renames the command table in place.
    setLanguage(getLanguage());
    addIcon("format-bar-placeholder", PLACEHOLDER_SVG);
    addIcon("table-row-delete", TABLE_ROW_DELETE);
    addIcon("table-column-delete", TABLE_COLUMN_DELETE);
    this.registerCommands();
    this.registerLanguageSuggest();
    // Started early: the drop-down wants the machine's fonts cached.
    loadLocalFonts();
    this.addSettingTab(new FormatBarSettingTab(this.app, this));
    this.applyEditorExtensions();
    this.registerEditorExtension(this.editorExtensions);

    const reload = (): void => {
      void this.refreshToolbars();
    };
    this.registerEvent(this.app.workspace.on("active-leaf-change", reload));
    this.registerEvent(this.app.workspace.on("layout-change", reload));
    this.registerEvent(
      this.app.workspace.on("css-change", () => this.queueRefresh()),
    );
    this.registerEvent(this.app.workspace.on("file-open", reload));
    this.registerEvent(this.app.workspace.on("window-open", reload));
    this.registerEvent(
      this.app.workspace.on("editor-change", () => this.queueRefresh()),
    );
    // Undocumented; a Canvas card edits in an iframe the document never hears.
    this.registerEvent(
      (this.app.workspace as Events).on("editor-selection-change", () =>
        this.queueRefresh(),
      ),
    );
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, info) =>
        this.addEditorMenu(menu, editor, info),
      ),
    );
    this.registerEvent(
      this.app.workspace.on("file-open", () => this.disarmPainter()),
    );
    this.registerEvent(
      this.app.workspace.on("window-close", (_workspaceWindow, win) => {
        this.unbindDocument(win.document);
        // Those listeners painted in the window that just went away.
        if (this.painter) this.listenForPaint();
      }),
    );
    this.bindDocument(document);
    // The recorder is not ours, so the only way to follow it is to ask.
    this.registerInterval(
      window.setInterval(() => {
        if (pollRecording(this.app)) this.queueRefresh();
      }, RECORDING_POLL_MS),
    );
    this.register(() => closeFloating());
    this.register(() => exitFullscreen());

    this.app.workspace.onLayoutReady(() => {
      this.reportStartupGaps();
      void this.refreshToolbars();
    });
  }

  override onunload(): void {
    this.disarmPainter();
    for (const doc of this.boundDocuments.keys()) {
      doc.body.removeClass(SORTABLE_CLASS);
      doc.body.removeClass(AUTO_COLLAPSE_CLASS);
    }
    for (const off of this.boundDocuments.values()) off();
    this.boundDocuments.clear();
    for (const toolbar of this.toolbars.values()) toolbar.destroy();
    this.toolbars.clear();
    for (const { toolbar } of this.windowRibbons.values()) toolbar.destroy();
    for (const doc of this.windowRibbons.keys())
      doc.body.removeAttribute("data-awesome-format-bar-has-topbar");
    this.windowRibbons.clear();
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.markSortable();
    this.markAutoCollapse();
    this.markSingleLineRibbon();
    await this.refreshToolbars();
  }

  private markBodyClass(cls: string, on: boolean): void {
    for (const doc of this.boundDocuments.keys()) doc.body.toggleClass(cls, on);
  }

  private markSortable(): void {
    this.markBodyClass(SORTABLE_CLASS, this.settings.sortTableOnHeaderClick);
  }

  private markAutoCollapse(): void {
    this.markBodyClass(AUTO_COLLAPSE_CLASS, this.settings.autoCollapseRibbon);
  }

  private markSingleLineRibbon(): void {
    this.markBodyClass(SINGLE_LINE_CLASS, this.settings.singleLineRibbon);
  }

  private applyEditorExtensions(): void {
    this.editorExtensions.length = 0;
    if (this.settings.showWhitespace)
      this.editorExtensions.push(SHOW_WHITESPACE);
    if (isTypewriterModeEnabled()) this.editorExtensions.push(TYPEWRITER);
  }

  refreshToolbars(): Promise<void> {
    return this.rebuild();
  }

  private registerLanguageSuggest(): void {
    const plugins = (
      this.app as App & { plugins?: { enabledPlugins?: Iterable<string> } }
    ).plugins?.enabledPlugins;
    if (plugins && [...plugins].some((id) => CONFLICTING_SUGGESTERS.has(id)))
      return;
    this.registerEditorSuggest(new CodeLanguageSuggest(this.app));
  }

  private async enterSourceMode(): Promise<void> {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (view?.getState()["source"] === true) return;
    await this.execute(commandById("toggle-live-preview-source"));
  }

  private async rebuild(): Promise<void> {
    const active = this.app.workspace.getActiveViewOfType(MarkdownView)?.leaf;
    if (active?.isDeferred) await active.loadIfDeferred();

    const views = new Set<ItemView>();
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.isDeferred) return;
      const view = leaf.view;
      if (!(view instanceof ItemView)) return;
      const isNote = view instanceof MarkdownView;
      if (!isNote && view.getViewType() !== "canvas") return;
      this.bindDocument(view.contentEl.ownerDocument);
      if (!isNote || view.getMode() === "source") views.add(view);
    });

    for (const [view, toolbar] of this.toolbars) {
      if (views.has(view) && view.contentEl.isConnected) continue;
      toolbar.destroy();
      this.toolbars.delete(view);
    }
    for (const view of views) {
      const existing = this.toolbars.get(view);
      if (existing) existing.sync();
      else
        this.toolbars.set(
          view,
          new ViewToolbar(this.createHost(view, view.contentEl)),
        );
    }
    this.syncWindowRibbon(views);
    for (const { toolbar } of this.windowRibbons.values())
      toolbar.queueRefresh();
  }

  private syncWindowRibbon(views: ReadonlySet<ItemView>): void {
    const wants =
      Platform.isDesktopApp &&
      enabledToolbarPositions(this.settings, Platform.isMobile).includes("top");
    const mounts = new Map<Document, ReturnType<typeof topbarMount>>();
    // A closed pop-out keeps its document alive with defaultView === null.
    if (wants)
      for (const doc of this.boundDocuments.keys())
        mounts.set(doc, doc.defaultView ? topbarMount(doc) : null);
    for (const [doc, bar] of this.windowRibbons) {
      if (mounts.get(doc) && bar.el.isConnected) continue;
      bar.toolbar.destroy();
      doc.body.removeAttribute("data-awesome-format-bar-has-topbar");
      this.windowRibbons.delete(doc);
    }
    for (const [doc, mount] of mounts) {
      if (!mount || this.windowRibbons.has(doc)) continue;
      const el = mount.parent.createDiv({ cls: "awesome-format-bar-topbar" });
      mount.parent.insertBefore(el, mount.before);
      this.windowRibbons.set(doc, {
        el,
        toolbar: new ViewToolbar(this.createHost(null, el), el),
      });
    }
    const editing = new Set<Document>();
    for (const view of views)
      if (view instanceof MarkdownView)
        editing.add(view.contentEl.ownerDocument);
    // A pop-out has its own document; the frameless clearance rules ride on this attribute.
    for (const [doc, { el }] of this.windowRibbons) {
      const shown = editing.has(doc);
      if (shown) el.show();
      else el.hide();
      if (shown)
        doc.body.setAttribute("data-awesome-format-bar-has-topbar", "");
      else doc.body.removeAttribute("data-awesome-format-bar-has-topbar");
    }
  }

  private queueRefresh(): void {
    for (const toolbar of this.toolbars.values()) toolbar.queueRefresh();
    for (const { toolbar } of this.windowRibbons.values())
      toolbar.queueRefresh();
  }

  private bindDocument(doc: Document): void {
    if (this.boundDocuments.has(doc)) return;
    const controller = new AbortController();
    const { signal } = controller;
    this.boundDocuments.set(doc, () => controller.abort());
    const refresh = (): void => this.queueRefresh();
    this.registerDomEvent(doc, "selectionchange", refresh, { signal });
    // Scroll does not bubble, so it needs the capture phase.
    doc.addEventListener("scroll", refresh, { capture: true, signal });
    // Zen ends on Esc, and nothing else reports that.
    doc.addEventListener("fullscreenchange", refresh, { signal });

    // Capture before the editor so handled navigation does not run its default.
    const onKeyDown = (evt: KeyboardEvent): void => this.onTableKeydown(evt);
    doc.addEventListener("keydown", onKeyDown, { capture: true, signal });

    const onClick = (evt: MouseEvent): void => {
      if (this.settings.sortTableOnHeaderClick) sortTableOnHeaderClick(evt);
    };
    this.registerDomEvent(doc, "click", onClick, { signal });
    this.markSortable();
    this.markAutoCollapse();
    this.markSingleLineRibbon();
    this.markPainter();
    if (this.painter) this.listenForPaint();

    const win = doc.defaultView;
    if (win) this.registerDomEvent(win, "resize", refresh, { signal });
  }

  private unbindDocument(doc: Document): void {
    const off = this.boundDocuments.get(doc);
    if (!off) return;
    off();
    this.boundDocuments.delete(doc);
  }

  /** The view an event came from, not the active one: pop-outs hold editors too. */
  private viewOf(target: EventTarget | null): MarkdownView | null {
    if (!(target instanceof Element)) return null;
    let found: MarkdownView | null = null;
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (found || leaf.isDeferred) return;
      if (!(leaf.view instanceof MarkdownView)) return;
      // `contains` reads across windows: a pop-out has a document of its own.
      if (leaf.view.contentEl.contains(target)) found = leaf.view;
    });
    return found;
  }

  private onTableKeydown(evt: KeyboardEvent): void {
    if (evt.isComposing) return;
    const isEnter = evt.key === "Enter";
    const isTab = evt.key === "Tab";
    if (!isEnter && !isTab) return;
    if (evt.ctrlKey || evt.metaKey || evt.altKey) return;
    if (!this.settings.tableKeyNavigation) return;

    const target = evt.target;
    if (!(target instanceof Element)) return;
    // Skips Obsidian's own table cell editor, which has its own Enter keymap.
    if (!target.closest(".cm-editor")) return;
    if (target.closest(".cm-table-widget")) return;

    const view = this.viewOf(evt.target);
    if (!view || view.getMode() !== "source") return;
    const editor = view.editor;
    // A selection would be replaced; Enter does that, Shift+Enter breaks the row.
    if (isEnter && !evt.shiftKey && hasSelection(editor)) return;

    const doc = editor.getValue();
    const offset = editor.posToOffset(editor.getCursor());
    const plan = isEnter
      ? evt.shiftKey
        ? insertCellBreak(doc, selectionRanges(editor))
        : planTableEnter(doc, offset, this.tableFormat())
      : planTableTab(doc, offset, this.tableFormat(), evt.shiftKey);
    if (!plan) return;
    evt.preventDefault();
    commit(editor, plan);
  }

  private tableFormat(): TableFormat {
    return { padWidth: this.settings.padCellWidthWithSpaces };
  }

  private createHost(
    view: ItemView | null,
    containerEl: HTMLElement,
  ): ToolbarHost {
    const settings = (): Settings => this.settings;
    const windowRibbon = view === null;
    const activeNote = (): MarkdownView | undefined =>
      windowRibbon
        ? (this.app.workspace.getActiveViewOfType(MarkdownView) ?? undefined)
        : view instanceof MarkdownView
          ? view
          : undefined;
    // A Canvas card has no view: its editor is the active one while this is.
    const target = (): MarkdownFileInfo | null => {
      const note = activeNote();
      if (note) return note.getMode() === "source" ? note : null;
      if (windowRibbon) return null;
      const active = this.app.workspace.getActiveViewOfType(ItemView) === view;
      return active ? this.app.workspace.activeEditor : null;
    };
    return {
      containerEl,
      execute: (spec: CommandSpec, optionValue?: string): void => {
        void this.execute(spec, activeNote(), optionValue);
        this.windowRibbons
          .get(containerEl.ownerDocument)
          ?.toolbar.afterCommand();
      },
      get autoCollapse(): boolean {
        return settings().autoCollapseRibbon && Platform.isDesktopApp;
      },
      focusEditor: (): void => {
        target()?.editor?.focus();
      },
      charUsage: (): Readonly<Record<string, number>> =>
        this.settings.charUsage,
      recordCharUsage: (char: string): void => {
        const usage = this.settings.charUsage;
        usage[char] = (usage[char] ?? 0) + 1;
        // No refresh: this runs on every character the panel inserts.
        void this.saveData(this.settings);
      },
      hotkeyFor: (spec: CommandSpec): string => {
        // Touch devices have no keys to press.
        if (!Platform.isDesktopApp) return "";
        // Forwarded buttons run the core command, so that is the key to show.
        if (spec.registeredCommandId)
          return registeredHotkey(this.app, spec.registeredCommandId);
        // A drop-down container is not a palette command: it cannot be bound.
        if (spec.commandPalette === false) return "";
        return registeredHotkey(this.app, `${this.manifest.id}:${spec.id}`);
      },
      labelFor: (spec: CommandSpec): string =>
        // The one button whose name carries state: how long it has been running.
        spec.id === "record-audio" && isRecording(this.app)
          ? t("Stop Recording · {time}", { time: recordingClock() })
          : spec.name,
      get positions(): readonly ToolbarPosition[] {
        if (windowRibbon) return ["top"];
        let all = enabledToolbarPositions(settings(), Platform.isMobile);
        // Desktop Top belongs to the window, so every view skips it there.
        if (Platform.isDesktopApp)
          all = all.filter((position) => position !== "top");
        // Top and Fixed would frame the whole board, not the card being edited.
        return view instanceof MarkdownView
          ? all
          : all.filter((position) => position === "following");
      },
      pinnedSpecs: (): CommandSpec[] => this.pinnedSpecs(),
      pinnedCommands: (): readonly PinnedCommand[] => this.settings.pinned,
      editPinned: (): void => this.openPinnedManager(),
      state: (): ToolbarState => {
        // Conditions come from the owning view, or the active one for the window bar.
        const info = target();
        const editor = info?.editor ?? null;
        const conditions = runConditions(this.app, editor);
        const focusedEl = containerEl.ownerDocument.activeElement;
        // Mirrors Obsidian's title/properties gate; CSS survives pop-out realms.
        const inTitleOrProperties =
          focusedEl !== null &&
          focusedEl.closest(
            ".metadata-container, .inline-title, .view-header-title",
          ) !== null;
        const active =
          info && editor && !inTitleOrProperties
            ? activeFormatCommands(this.app, editor, info)
            : new Set<string>();
        const note = activeNote();
        const latched = latchedCommands(readToggleSnapshot(this.app, note));
        return {
          inTable: conditions.inTable,
          isEnabled: (spec: CommandSpec): boolean => canRun(spec, conditions),
          // Zen lit the view it fullscreened, so only that bar lights.
          isLatched: (spec: CommandSpec): boolean =>
            (spec.id === "format-painter" && this.painter !== null) ||
            (spec.id === "show-whitespace" && this.settings.showWhitespace) ||
            (spec.id === "typewriter-mode" && isTypewriterModeEnabled()) ||
            (spec.id === "zen-mode" &&
              note !== undefined &&
              isZenModeOn(note)) ||
            (spec.id === "focus-mode" && isFocusModeOn(this.app)) ||
            // A recording runs app-wide, so every bar lights, not just this one.
            (spec.id === "record-audio" && isRecording(this.app)) ||
            (spec.registeredCommandId !== undefined &&
              (active.has(spec.registeredCommandId) ||
                latched.has(spec.registeredCommandId))),
        };
      },
    };
  }

  private addEditorMenu(
    menu: Menu,
    editor: Editor,
    info: MarkdownView | MarkdownFileInfo,
  ): void {
    if (!editorMenuEnabled(this.settings, Platform.isMobile)) return;
    // A Canvas card or a hover editor is editable; a note in Reading view is not.
    const view = info instanceof MarkdownView ? info : undefined;
    const editable = !view || view.getMode() === "source";
    addCommandsToMenu(menu, {
      app: this.app,
      editor: editable ? editor : null,
      execute: (spec, optionValue): void => {
        void this.execute(spec, view, optionValue);
      },
      pinned: this.settings.pinned,
      title: this.manifest.name,
    });
  }

  private registerCommands(): void {
    for (const spec of COMMANDS as readonly CommandSpec[]) {
      if (spec.commandPalette === false) continue;
      const run = (): void => {
        void this.execute(spec);
      };
      // No `editorCallback`: in Reading view it would hide the way back out.
      this.addCommand(
        spec.kind === "view"
          ? { callback: run, id: spec.id, name: spec.name }
          : { editorCallback: run, id: spec.id, name: spec.name },
      );
    }
  }

  private async setShowWhitespace(show: boolean): Promise<void> {
    this.settings.showWhitespace = show;
    this.applyEditorExtensions();
    await this.saveData(this.settings);
    this.app.workspace.updateOptions();
    // The button latches, so every bar has to hear about it.
    this.queueRefresh();
  }

  private pinnedSpecs(): CommandSpec[] {
    return pinnedSpecs(this.settings.pinned, (commandId) =>
      registeredCommandName(this.app, commandId),
    );
  }

  async pinCommand(): Promise<void> {
    const pinnedIds = new Set(
      this.settings.pinned.map((entry) => entry.commandId),
    );
    const picked = await pickPinnedCommand(this.app, pinnedIds);
    if (picked) await this.setPinned([...this.settings.pinned, picked]);
  }

  async pickPinnedIcon(commandId: string): Promise<void> {
    const index = this.settings.pinned.findIndex(
      (entry) => entry.commandId === commandId,
    );
    const entry = this.settings.pinned[index];
    if (!entry) return;
    const icon = await pickIcon(this.app, entry.name);
    if (icon === null) return;
    await this.setPinned(
      this.settings.pinned.map((candidate, at) =>
        at === index ? { ...candidate, icon } : candidate,
      ),
    );
  }

  async removePinned(commandId: string): Promise<void> {
    await this.setPinned(
      this.settings.pinned.filter((entry) => entry.commandId !== commandId),
    );
  }

  async movePinnedToGroup(commandId: string, group: string): Promise<void> {
    await this.setPinned(
      movePinnedToGroup(this.settings.pinned, commandId, group),
    );
  }

  async renamePinnedGroup(from: string, to: string): Promise<void> {
    await this.setPinned(renamePinnedGroup(this.settings.pinned, from, to));
  }

  async movePinnedGroup(from: number, to: number): Promise<void> {
    await this.setPinned(movePinnedGroup(this.settings.pinned, from, to));
  }

  async movePinnedCommand(
    group: string,
    from: number,
    to: number,
  ): Promise<void> {
    await this.setPinned(
      movePinnedWithinGroup(this.settings.pinned, group, from, to),
    );
  }

  openPinnedManager(): void {
    const modal = openPinnedManager(this.app, {
      entries: (): readonly PinnedCommand[] => this.settings.pinned,
      add: (): Promise<void> => this.pinCommand(),
      changeIcon: (commandId): Promise<void> => this.pickPinnedIcon(commandId),
      remove: (commandId): Promise<void> => this.removePinned(commandId),
      moveToGroup: (commandId, group): Promise<void> =>
        this.movePinnedToGroup(commandId, group),
      renameGroup: (from, to): Promise<void> =>
        this.renamePinnedGroup(from, to),
      moveGroup: (from, to): Promise<void> => this.movePinnedGroup(from, to),
      moveCommand: (group, from, to): Promise<void> =>
        this.movePinnedCommand(group, from, to),
    });
    this.register(() => modal.close());
  }

  /** The Ribbon builds its groups once, so saving is not enough. */
  private async setPinned(next: readonly PinnedCommand[]): Promise<void> {
    this.settings.pinned = flattenPinnedGroups(pinnedGroups(next));
    await this.saveData(this.settings);
    for (const toolbar of this.toolbars.values()) toolbar.rerender();
    for (const { toolbar } of this.windowRibbons.values()) toolbar.rerender();
  }

  private async execute(
    spec: CommandSpec,
    view?: MarkdownView,
    optionValue?: string,
  ): Promise<void> {
    const format = this.tableFormat();
    // Its own state, not an editor write: no context to resolve.
    if (spec.id === "show-whitespace") {
      await this.setShowWhitespace(!this.settings.showWhitespace);
      return;
    }
    if (spec.id === "typewriter-mode") {
      toggleTypewriterMode();
      // Only on the way in: leaving should not yank the view back.
      if (isTypewriterModeEnabled()) await this.enterSourceMode();
      this.applyEditorExtensions();
      this.app.workspace.updateOptions();
      this.queueRefresh();
      return;
    }
    if (spec.id === "format-painter") {
      this.runPainter(view);
      return;
    }
    // One button for both halves of the recorder's start/stop pair.
    if (spec.id === "record-audio") {
      toggleRecording(this.app);
      this.queueRefresh();
      return;
    }
    // View commands must run in Reading view without focusing the editor.
    if (spec.kind === "view") {
      const target =
        view ?? this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!target) return;
      await executeSpec(spec, {
        app: this.app,
        editor: target.editor,
        format,
        view: target,
      });
      this.queueRefresh();
      return;
    }
    const context =
      view && view.getMode() === "source"
        ? {
            app: this.app,
            editor: view.editor,
            format,
            view,
            ...(optionValue === undefined ? {} : { optionValue }),
          }
        : resolveContext(this.app, format, optionValue);
    if (!context) return;
    if (!canRun(spec, runConditions(this.app, context.editor))) return;

    context.editor.focus();
    await executeSpec(spec, context);
    this.queueRefresh();
  }

  // ---- Format Painter ---------------------------------------------------

  /** One command, two roles: it picks the format up, then puts it down. */
  private runPainter(view?: MarkdownView): void {
    // Needs a mouse to paint with: the button is greyed out off the desktop.
    if (!Platform.isDesktopApp) return;
    const target = view ?? this.app.workspace.getActiveViewOfType(MarkdownView);
    const editor = target?.getMode() === "source" ? target.editor : null;
    const ranges = editor ? selectionRanges(editor) : [];
    const key = keyOf(ranges);
    const selected = ranges.some((range) => range.from !== range.to);
    const painter = this.painter;

    if (!painter) {
      if (!editor || !selected) {
        new Notice(t("Select the text whose formatting you want to copy."));
        return;
      }
      this.armPainter(editor, ranges);
      return;
    }

    // A second press on the source inside the double-click window: keep on.
    if (
      selected &&
      key === painter.source &&
      !painter.continuous &&
      Date.now() - painter.armedAt <= DOUBLE_CLICK_MS
    ) {
      painter.continuous = true;
      new Notice(t("Format painter stays on. Press Esc when you are done."));
      this.queueRefresh();
      return;
    }

    if (editor && selected && key !== painter.source)
      this.paint(editor, ranges, painter);
    if (painter.continuous && selected) return;
    this.disarmPainter();
  }

  private armPainter(editor: Editor, ranges: readonly Range[]): void {
    const source = ranges.find((range) => range.from !== range.to);
    if (!source) return;
    this.painter = {
      format: captureFormat(editor.getValue(), source),
      source: keyOf(ranges),
      continuous: false,
      armedAt: Date.now(),
    };
    this.listenForPaint();
    this.markPainter();
    // The next selection is the target, and it has to be made in the editor.
    editor.focus();
    this.queueRefresh();
  }

  private disarmPainter(): void {
    if (!this.painter) return;
    this.painter = null;
    this.stopListeningForPaint();
    this.markPainter();
    this.queueRefresh();
  }

  private markPainter(): void {
    this.markBodyClass(PAINTER_CLASS, this.painter !== null);
  }

  private paint(
    editor: Editor,
    ranges: readonly Range[],
    painter: Painter,
  ): void {
    commit(editor, paintFormat(editor.getValue(), ranges, painter.format));
    // Selections survive the write; remembering them keeps a stray mouseup idle.
    painter.source = keyOf(selectionRanges(editor));
  }

  private paintSelection(target: EventTarget | null): void {
    const painter = this.painter;
    if (!painter) return;
    const view = this.viewOf(target);
    if (!view || view.getMode() !== "source") return;
    const editor = view.editor;
    const ranges = selectionRanges(editor);
    // The mouseup ending the source drag lands on the source selection.
    if (keyOf(ranges) === painter.source) return;
    if (!ranges.some((range) => range.from !== range.to)) return;
    this.paint(editor, ranges, painter);
    if (!painter.continuous) this.disarmPainter();
  }

  private listenForPaint(): void {
    this.stopListeningForPaint();
    const onMouseUp = (evt: MouseEvent): void =>
      this.paintSelection(evt.target);
    const onKeyUp = (evt: KeyboardEvent): void => {
      if (NAVIGATION_KEYS.has(evt.key)) this.paintSelection(evt.target);
    };
    const onKeyDown = (evt: KeyboardEvent): void => {
      if (evt.key === "Escape") this.disarmPainter();
    };
    for (const doc of this.boundDocuments.keys()) {
      doc.addEventListener("mouseup", onMouseUp);
      doc.addEventListener("keyup", onKeyUp);
      // Capture: Esc is ours before the editor gets a look at it.
      doc.addEventListener("keydown", onKeyDown, true);
      this.painterOff.push(() => {
        doc.removeEventListener("mouseup", onMouseUp);
        doc.removeEventListener("keyup", onKeyUp);
        doc.removeEventListener("keydown", onKeyDown, true);
      });
    }
  }

  private stopListeningForPaint(): void {
    for (const off of this.painterOff) off();
    this.painterOff = [];
  }

  private reportStartupGaps(): void {
    const icons = missingIcons();
    if (icons.length)
      console.warn("[awesome-format-bar] missing icons:", icons.join(", "));
    const commands = missingForwardedCommands(this.app, COMMANDS);
    if (commands.length)
      console.warn(
        "[awesome-format-bar] missing forwarded commands:",
        commands.join(", "),
      );
  }
}
