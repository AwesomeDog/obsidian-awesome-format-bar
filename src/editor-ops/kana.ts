/** U+FF61–FF9F in order, paired with the fullwidth kana and punctuation. */
const HALF_KANA =
  "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝﾞﾟ";
const FULL_KANA =
  "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン゛゜";

/** Word composes ｶﾞ into ガ; NFC does not, since U+309B/FF9E are spacing marks. */
const VOICED = "カキクケコサシスセソタチツテトハヒフヘホウ";
const VOICED_TO = "ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ";
const SEMI_VOICED = "ハヒフヘホ";
const SEMI_TO = "パピプペポ";

const HALF_MARKS = /[\uFF61-\uFF9F]/g;
const FULL_MARKS =
  /[\u3001\u3002\u300C\u300D\u30A1-\u30F6\u30FB\u30FC\u309B\u309C]/g;
const HIRAGANA = /[\u3041-\u3096]/g;
const KATAKANA = /[\u30A1-\u30F6]/g;
const KANA_OFFSET = 0x60;

function at(pair: string, index: number, fallback: string): string {
  return pair[index] ?? fallback;
}

function halfToFull(char: string): string {
  const index = HALF_KANA.indexOf(char);
  return index < 0 ? char : at(FULL_KANA, index, char);
}

function fullToHalf(char: string): string {
  const index = FULL_KANA.indexOf(char);
  return index < 0 ? char : at(HALF_KANA, index, char);
}

export function toFullwidthKana(text: string): string {
  return text
    .replace(HALF_MARKS, halfToFull)
    .replace(/([\u30A1-\u30F6])\u309B/g, (whole, base: string) => {
      const index = VOICED.indexOf(base);
      return index < 0 ? whole : at(VOICED_TO, index, whole);
    })
    .replace(/([\u30A1-\u30F6])\u309C/g, (whole, base: string) => {
      const index = SEMI_VOICED.indexOf(base);
      return index < 0 ? whole : at(SEMI_TO, index, whole);
    });
}

export function toHalfwidthKana(text: string): string {
  return text
    .replace(/[\u30A1-\u30F6]/g, (char) => {
      const voiced = VOICED_TO.indexOf(char);
      if (voiced >= 0) return at(VOICED, voiced, char) + "\u309B";
      const semi = SEMI_TO.indexOf(char);
      if (semi >= 0) return at(SEMI_VOICED, semi, char) + "\u309C";
      return char;
    })
    .replace(FULL_MARKS, fullToHalf);
}

export function toHiragana(text: string): string {
  return toFullwidthKana(text).replace(KATAKANA, (char) =>
    String.fromCharCode(char.charCodeAt(0) - KANA_OFFSET),
  );
}

export function toKatakana(text: string): string {
  return toFullwidthKana(text).replace(HIRAGANA, (char) =>
    String.fromCharCode(char.charCodeAt(0) + KANA_OFFSET),
  );
}
