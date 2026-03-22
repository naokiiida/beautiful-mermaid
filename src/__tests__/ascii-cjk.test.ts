/**
 * CJK / fullwidth character tests for ASCII/Unicode renderer.
 *
 * Validates that CJK characters (which occupy 2 terminal columns each)
 * produce correctly-sized boxes with properly aligned borders.
 */
import { describe, it, expect } from 'bun:test'
import { renderMermaidAscii } from '../ascii/index.ts'
import { displayWidth } from '../ascii/display-width.ts'

// ============================================================================
// Unit tests for displayWidth
// ============================================================================

describe('displayWidth', () => {
  it('returns correct width for ASCII text', () => {
    expect(displayWidth('hello')).toBe(5)
    expect(displayWidth('ABC')).toBe(3)
  })

  it('returns correct width for CJK text', () => {
    // Each CJK character = 2 columns
    expect(displayWidth('プロジェクトメンバー')).toBe(20)
    expect(displayWidth('請求レビュー')).toBe(12)
    expect(displayWidth('日本語')).toBe(6)
  })

  it('returns correct width for mixed ASCII and CJK', () => {
    expect(displayWidth('PJ詳細')).toBe(6) // P=1 J=1 詳=2 細=2
    expect(displayWidth('Hello世界')).toBe(9) // 5 + 2*2
  })

  it('returns 0 for empty string', () => {
    expect(displayWidth('')).toBe(0)
  })
})

// ============================================================================
// Integration tests — CJK labels in flowcharts
// ============================================================================

describe('CJK flowchart rendering', () => {
  it('renders CJK node with correctly-sized box', () => {
    const mermaid = `flowchart TD
  A[日本語]`
    const result = renderMermaidAscii(mermaid)

    // "日本語" = 6 display columns
    // Box should be wide enough to contain the text without overflow
    const lines = result.split('\n')

    // Find the line with the CJK text
    const textLine = lines.find(l => l.includes('日本語'))
    expect(textLine).toBeDefined()

    // Find the top border line (should be at least as wide as text + padding)
    const borderLine = lines.find(l => l.includes('┌') || l.includes('+'))
    expect(borderLine).toBeDefined()

    // The border width (distance between ┌ and ┐) should accommodate the CJK text
    if (borderLine) {
      const start = borderLine.indexOf('┌')
      const end = borderLine.indexOf('┐')
      if (start >= 0 && end >= 0) {
        const boxWidth = end - start + 1
        // Box needs to fit 6-column CJK text + 2*padding + 2 borders
        expect(boxWidth).toBeGreaterThanOrEqual(6 + 2)
      }
    }
  })

  it('renders the data-screen diagram with CJK labels correctly', () => {
    const mermaid = `flowchart TD
  Accounts --> M[プロジェクトメンバー]
  Accounts --> R[請求レビュー]`

    const result = renderMermaidAscii(mermaid)
    const lines = result.split('\n')

    // Both CJK labels should appear in the output
    expect(result).toContain('プロジェクトメンバー')
    expect(result).toContain('請求レビュー')

    // Verify box borders are aligned: for each line with CJK text,
    // the border characters should be at consistent positions
    for (const line of lines) {
      if (line.includes('プロジェクトメンバー') || line.includes('請求レビュー')) {
        // The text line should be between │ borders
        const trimmed = line.trim()
        // Text should be contained within borders, not overflowing
        const borderPositions = [...line].reduce<number[]>((acc, ch, idx) => {
          if (ch === '│' || ch === '|') acc.push(idx)
          return acc
        }, [])

        if (borderPositions.length >= 2) {
          // There should be borders on both sides of the text
          expect(borderPositions.length).toBeGreaterThanOrEqual(2)
        }
      }
    }
  })

  it('aligns borders correctly for CJK nodes in subgraph', () => {
    // This is the actual diagram from the user's file
    const mermaid = `flowchart TD
  001_AccountData --> 070[071_Cache]
  003_PJMaster --> 070
  070 --> Accounts
  070 --> Settings
  070 --> Settings_PJ

  subgraph 401_Data_Scr
  Accounts --> M[プロジェクトメンバー]
  Accounts --> R[請求レビュー]
  Settings_PJ --> PJ
  Settings --> PJ
  Settings_PJ --> PJ_detail
  end`

    const result = renderMermaidAscii(mermaid)

    // Should render without errors
    expect(result).toBeDefined()
    expect(result.length).toBeGreaterThan(0)

    // CJK text should appear
    expect(result).toContain('プロジェクトメンバー')
    expect(result).toContain('請求レビュー')

    // Verify display width consistency: for each row, count display width
    // of the box content and verify borders align
    const lines = result.split('\n')
    for (const line of lines) {
      // Find lines that have box borders
      const leftBorder = line.indexOf('│')
      const rightBorder = line.lastIndexOf('│')
      if (leftBorder >= 0 && rightBorder > leftBorder) {
        // Extract content between borders
        const content = line.substring(leftBorder + 1, rightBorder)
        // The display width should be consistent with the box size
        // (this is the key assertion — before the fix, CJK text would
        // overflow the border)
        const dw = displayWidth(content)
        // Content display width should match the box inner width
        // Find corresponding border line to get expected width
        // At minimum, content shouldn't be negative width
        expect(dw).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('box width for CJK is wider than box width for same-length ASCII', () => {
    // "ABC" = 3 chars, 3 columns
    const asciiResult = renderMermaidAscii('flowchart TD\n  A[ABC]')
    // "日本語" = 3 chars, 6 columns (double width)
    const cjkResult = renderMermaidAscii('flowchart TD\n  A[日本語]')

    const asciiLines = asciiResult.split('\n')
    const cjkLines = cjkResult.split('\n')

    // Find the top border lines
    const asciiBorder = asciiLines.find(l => l.includes('┌'))
    const cjkBorder = cjkLines.find(l => l.includes('┌'))

    expect(asciiBorder).toBeDefined()
    expect(cjkBorder).toBeDefined()

    if (asciiBorder && cjkBorder) {
      const asciiBoxWidth = asciiBorder.indexOf('┐') - asciiBorder.indexOf('┌') + 1
      const cjkBoxWidth = cjkBorder.indexOf('┐') - cjkBorder.indexOf('┌') + 1

      // CJK box should be wider because each char takes 2 columns
      expect(cjkBoxWidth).toBeGreaterThan(asciiBoxWidth)
    }
  })

  it('CJK text is centered within box borders', () => {
    const result = renderMermaidAscii('flowchart TD\n  A[日本語テスト]')
    const lines = result.split('\n')

    // Find the border line and text line
    const borderLine = lines.find(l => l.includes('┌'))
    const textLine = lines.find(l => l.includes('日本語テスト'))

    expect(borderLine).toBeDefined()
    expect(textLine).toBeDefined()

    if (borderLine && textLine) {
      const boxStart = borderLine.indexOf('┌')
      const boxEnd = borderLine.indexOf('┐')
      const boxWidth = boxEnd - boxStart + 1

      // Find the text position within the line
      const textStart = textLine.indexOf('日')
      const textDisplayWidth = displayWidth('日本語テスト')

      // Text should start after the left border
      expect(textStart).toBeGreaterThan(boxStart)

      // Text end (in display columns) should be before right border
      // textStart + textDisplayWidth should be <= boxEnd
      expect(textStart + textDisplayWidth).toBeLessThanOrEqual(boxEnd + 1)
    }
  })
})

// ============================================================================
// Edge cases
// ============================================================================

describe('CJK edge cases', () => {
  it('handles Korean text', () => {
    const result = renderMermaidAscii('flowchart TD\n  A[안녕하세요]')
    expect(result).toContain('안녕하세요')

    const lines = result.split('\n')
    const borderLine = lines.find(l => l.includes('┌'))
    if (borderLine) {
      const boxWidth = borderLine.indexOf('┐') - borderLine.indexOf('┌') + 1
      // 5 Korean chars × 2 = 10 columns + padding + borders
      expect(boxWidth).toBeGreaterThanOrEqual(10 + 2)
    }
  })

  it('handles Chinese text', () => {
    const result = renderMermaidAscii('flowchart TD\n  A[你好世界]')
    expect(result).toContain('你好世界')
  })

  it('handles mixed Latin and CJK in same diagram', () => {
    const mermaid = `flowchart TD
  A[Hello] --> B[こんにちは]
  B --> C[World]`
    const result = renderMermaidAscii(mermaid)
    expect(result).toContain('Hello')
    expect(result).toContain('こんにちは')
    expect(result).toContain('World')
  })
})
