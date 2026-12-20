import type {
  App,
  Command,
  Editor,
  MarkdownFileInfo,
  MarkdownView,
} from "obsidian";
import type { CommandSpec } from "../model/types";

/** 1.15.1 keeps active state on the command object, outside the public API. */
type ActiveCommand = Command & {
  editorIsActive?: (editor: Editor, ctx: MarkdownFileInfo) => boolean;
};

interface CommandRegistry {
  findCommand(id: string): ActiveCommand | undefined;
  executeCommandById(id: string): boolean;
  commands?: Record<string, Command>;
}

type AppWithCommandRegistry = App & { commands: CommandRegistry };

const ACTIVE_FORMAT_IDS = [
  "editor:toggle-bold",
  "editor:toggle-italics",
  "editor:toggle-strikethrough",
  "editor:toggle-highlight",
  "editor:toggle-code",
] as const;

interface HotkeyManager {
  printHotkeyForCommand(id: string): string;
}

type AppWithHotkeyManager = App & { hotkeyManager?: HotkeyManager };

/** The bound key: the user's binding wins, Obsidian resolves the factory default. */
export function registeredHotkey(app: App, id: string): string {
  return (
    (app as AppWithHotkeyManager).hotkeyManager?.printHotkeyForCommand(id) ?? ""
  );
}

function commandRegistry(app: App): CommandRegistry | null {
  const registry = (app as AppWithCommandRegistry).commands;
  return typeof registry?.executeCommandById === "function" ? registry : null;
}

/** Resolved once per refresh: highlight has no syntax-tree cache of its own. */
export function activeFormatCommands(
  app: App,
  editor: Editor,
  ctx: MarkdownFileInfo,
): ReadonlySet<string> {
  const active = new Set<string>();
  const registry = commandRegistry(app);
  if (!registry) return active;
  for (const id of ACTIVE_FORMAT_IDS) {
    const fn = registry.findCommand(id)?.editorIsActive;
    // Before 1.15.1 the field is absent; a changed internal shape must not throw.
    if (typeof fn !== "function") continue;
    try {
      if (fn(editor, ctx)) active.add(id);
    } catch {
      // The field is undocumented and may change between releases.
    }
  }
  return active;
}

/** A mode that stays on keeps its button pressed, like Word's ¶. */
export interface ToggleSnapshot {
  readonly source: boolean;
  readonly preview: boolean;
  readonly pinned: boolean;
  readonly leftSidebar: boolean;
  readonly rightSidebar: boolean;
  readonly lineNumbers: boolean;
  readonly readableLineLength: boolean;
  readonly spellcheck: boolean;
}

/** getConfig reads Obsidian's own app.json; it sits outside the public API. */
type AppWithVaultConfig = App & {
  vault: { getConfig(key: string): unknown };
};

function configFlag(app: App, key: string, fallback: boolean): boolean {
  const vault = (app as AppWithVaultConfig).vault;
  if (typeof vault?.getConfig !== "function") return fallback;
  try {
    const value = vault.getConfig(key);
    return typeof value === "boolean" ? value : fallback;
  } catch {
    return fallback;
  }
}

export function readToggleSnapshot(
  app: App,
  note: MarkdownView | undefined,
): ToggleSnapshot {
  const workspace = app.workspace;
  const leaf = note?.leaf ?? workspace.getMostRecentLeaf();
  const viewState = leaf?.getViewState();
  const state = viewState?.state ?? {};
  return {
    source: state.source === true,
    preview: state.mode === "preview",
    pinned: viewState?.pinned === true,
    leftSidebar: !workspace.leftSplit.collapsed,
    rightSidebar: !workspace.rightSplit.collapsed,
    lineNumbers: configFlag(app, "showLineNumber", false),
    readableLineLength: configFlag(app, "readableLineLength", true),
    spellcheck: configFlag(app, "spellcheck", true),
  };
}

/** Keyed by command id, so a pinned button lights up too. */
const LATCHED: Readonly<Record<string, (state: ToggleSnapshot) => boolean>> = {
  "editor:toggle-source": (s) => s.source,
  "markdown:toggle-preview": (s) => s.preview,
  "workspace:toggle-pin": (s) => s.pinned,
  "app:toggle-left-sidebar": (s) => s.leftSidebar,
  "app:toggle-right-sidebar": (s) => s.rightSidebar,
  "editor:toggle-line-numbers": (s) => s.lineNumbers,
  "editor:toggle-readable-line-length": (s) => s.readableLineLength,
  "editor:toggle-spellcheck": (s) => s.spellcheck,
};

export function latchedCommands(state: ToggleSnapshot): ReadonlySet<string> {
  const lit = new Set<string>();
  for (const [id, on] of Object.entries(LATCHED)) if (on(state)) lit.add(id);
  return lit;
}

/** `listCommands()` cannot stand in: it drops commands while no editor has focus. */
export function registeredCommandAvailable(app: App, id: string): boolean {
  const registry = commandRegistry(app);
  return registry !== null && registry.findCommand(id) !== undefined;
}

export function registeredCommandEnabled(app: App, id: string): boolean {
  const command = commandRegistry(app)?.findCommand(id);
  if (!command) return false;
  return command.checkCallback ? command.checkCallback(true) === true : true;
}

export function registeredCommands(app: App): Command[] {
  const registry = commandRegistry(app);
  return registry?.commands ? Object.values(registry.commands) : [];
}

export function registeredCommandName(
  app: App,
  id: string,
): string | undefined {
  return commandRegistry(app)?.findCommand(id)?.name;
}

export function executeRegisteredCommand(app: App, id: string): void {
  const registry = commandRegistry(app);
  if (!registry) throw new Error(`Registered command unavailable: ${id}`);
  if (!registry.executeCommandById(id))
    throw new Error(`Registered command unavailable: ${id}`);
}

export function missingForwardedCommands(
  app: App,
  specs: readonly CommandSpec[],
): string[] {
  return specs
    .map((spec) => spec.registeredCommandId)
    .filter((id): id is string => typeof id === "string")
    .filter((id) => !registeredCommandAvailable(app, id));
}
