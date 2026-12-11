import {
  EditorSuggest,
  type App,
  type Editor,
  type EditorChange,
  type EditorPosition,
  type EditorSuggestContext,
  type EditorSuggestTriggerInfo,
  type TFile,
} from "obsidian";
import { ORIGIN } from "./commands/apply";
import {
  closingFenceAt,
  languageSuggestions,
  languageTrigger,
  type LanguageChoice,
} from "./model/languages";

export class CodeLanguageSuggest extends EditorSuggest<LanguageChoice> {
  constructor(app: App) {
    super(app);
    this.limit = 20;
  }

  override onTrigger(
    cursor: EditorPosition,
    editor: Editor,
    _file: TFile | null,
  ): EditorSuggestTriggerInfo | null {
    return languageTrigger(cursor.line, cursor.ch, (line) =>
      editor.getLine(line),
    );
  }

  override getSuggestions(context: EditorSuggestContext): LanguageChoice[] {
    return languageSuggestions(context.query);
  }

  override renderSuggestion(choice: LanguageChoice, el: HTMLElement): void {
    el.setText(choice.name);
  }

  override selectSuggestion(
    choice: LanguageChoice,
    _evt: MouseEvent | KeyboardEvent,
  ): void {
    const context = this.context;
    if (!context) return;
    const { editor, start, end } = context;
    const line = editor.getLine(end.line);
    const fence = /^( {0,3})(`{3,}|~{3,})/.exec(line)?.[2] ?? "```";
    const changes: EditorChange[] = [{ from: start, to: end, text: choice.id }];
    const closed = closingFenceAt(
      end.line + 1,
      editor.lastLine(),
      fence,
      (at) => editor.getLine(at),
    );
    if (!closed) {
      const at = { line: end.line, ch: line.length };
      changes.push({ from: at, to: at, text: `\n\n${fence}` });
    }
    const caret: EditorPosition = { line: end.line + 1, ch: 0 };
    editor.transaction(
      {
        changes,
        ...(closed ? {} : { selections: [{ from: caret, to: caret }] }),
      },
      ORIGIN,
    );
  }
}
