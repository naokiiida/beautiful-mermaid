// ============================================================================
// Terminal display width — East Asian Width-aware string measurement
//
// In terminals, CJK characters and some emoji occupy 2 columns while Latin
// characters occupy 1. This module provides accurate column-width calculation
// for ASCII/Unicode box rendering.
// ============================================================================

/**
 * Sentinel character placed in canvas cells that are "occupied" by the
 * second column of a fullwidth (CJK/emoji) character.
 * Must be filtered out during canvas-to-string conversion.
 */
export const FULLWIDTH_PAD = '\x00'

/**
 * Check if a code point is fullwidth (occupies 2 terminal columns).
 * Covers CJK Unified Ideographs, Hiragana, Katakana, Hangul, fullwidth forms, etc.
 */
function isFullwidthCodePoint(code: number): boolean {
  return (
    (code >= 0x1100 && code <= 0x115f) || // Hangul Jamo
    (code >= 0x2e80 && code <= 0x2eff) || // CJK Radicals Supplement
    (code >= 0x2f00 && code <= 0x2fdf) || // Kangxi Radicals
    (code >= 0x3000 && code <= 0x303f) || // CJK Symbols and Punctuation
    (code >= 0x3040 && code <= 0x309f) || // Hiragana
    (code >= 0x30a0 && code <= 0x30ff) || // Katakana
    (code >= 0x3100 && code <= 0x312f) || // Bopomofo
    (code >= 0x3130 && code <= 0x318f) || // Hangul Compatibility Jamo
    (code >= 0x3190 && code <= 0x31ff) || // Kanbun + extensions
    (code >= 0x3200 && code <= 0x33ff) || // Enclosed CJK + Compatibility
    (code >= 0x3400 && code <= 0x4dbf) || // CJK Extension A
    (code >= 0x4e00 && code <= 0x9fff) || // CJK Unified Ideographs
    (code >= 0xac00 && code <= 0xd7af) || // Hangul Syllables
    (code >= 0xf900 && code <= 0xfaff) || // CJK Compatibility Ideographs
    (code >= 0xff00 && code <= 0xff60) || // Fullwidth ASCII
    (code >= 0xffe0 && code <= 0xffe6) || // Fullwidth symbols
    code >= 0x20000 // CJK Extension B and beyond
  )
}

/** Regex for emoji detection — same as text-metrics.ts */
const EMOJI_REGEX = /\p{Emoji_Presentation}|\p{Extended_Pictographic}/u

/**
 * Get the terminal display width of a single character.
 * Returns 2 for fullwidth (CJK, emoji), 0 for combining marks, 1 otherwise.
 */
export function charDisplayWidth(char: string): number {
  const code = char.codePointAt(0)
  if (code === undefined) return 0

  // Combining marks are zero-width
  if (
    (code >= 0x0300 && code <= 0x036f) ||
    (code >= 0x1ab0 && code <= 0x1aff) ||
    (code >= 0x1dc0 && code <= 0x1dff) ||
    (code >= 0x20d0 && code <= 0x20ff) ||
    (code >= 0xfe20 && code <= 0xfe2f)
  ) {
    return 0
  }

  if (isFullwidthCodePoint(code) || EMOJI_REGEX.test(char)) return 2

  return 1
}

/**
 * Calculate the terminal display width of a string.
 * Accounts for fullwidth CJK/emoji characters (2 columns each).
 */
export function displayWidth(text: string): number {
  let width = 0
  for (const char of text) {
    width += charDisplayWidth(char)
  }
  return width
}

/**
 * Check if a character is fullwidth (occupies 2 terminal columns).
 */
export function isFullwidth(char: string): boolean {
  return charDisplayWidth(char) === 2
}

/**
 * Clip a string to fit within a maximum display width.
 * Handles fullwidth (CJK/emoji) characters correctly — never splits a
 * fullwidth character in half. If a fullwidth character would exceed the
 * limit, it is omitted entirely.
 */
export function clipToDisplayWidth(text: string, maxWidth: number): string {
  if (maxWidth <= 0) return ''
  let width = 0
  let result = ''
  for (const char of text) {
    const w = charDisplayWidth(char)
    if (width + w > maxWidth) break
    result += char
    width += w
  }
  return result
}
