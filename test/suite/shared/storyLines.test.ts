import * as assert from 'node:assert'
import { classifyStoryLine } from '../../../src/shared/storyLines'

suite('classifyStoryLine', () => {
  test('reads a `## ` line as the heading, with its text', () => {
    assert.deepStrictEqual(classifyStoryLine('## api (main) — 1h'), { kind: 'heading', text: 'api (main) — 1h' })
  })

  test('reads a `### ` line as a branch', () => {
    assert.deepStrictEqual(classifyStoryLine('### feat/auth'), { kind: 'branch', text: 'feat/auth' })
  })

  test('reads a `- ` line as a bullet, without its marker', () => {
    assert.deepStrictEqual(classifyStoryLine('- Committed: fix (385100a)'), {
      kind: 'bullet',
      text: 'Committed: fix (385100a)',
    })
  })

  test('reads the labels the CLI makes as part labels, without the colon', () => {
    for (const label of ['Claude Code (7e40d9)', 'Antigravity (a41c09aa)', 'You', 'An agent']) {
      assert.deepStrictEqual(classifyStoryLine(`${label}:`), { kind: 'label', text: label }, label)
    }
  })

  test('leaves any other line ending in a colon as text: a skill summary is free text', () => {
    for (const line of ['Next steps:', 'Blocked on:', 'Note (see below):', 'Foo :', '::', 'Claude Code ():']) {
      assert.strictEqual(classifyStoryLine(line).kind, 'text', line)
    }
  })

  test('leaves an older story\'s "On <branch>:" line as text, as it always was', () => {
    assert.deepStrictEqual(classifyStoryLine('On main:'), { kind: 'text', text: 'On main:' })
  })

  test('keeps a bullet that ends in a colon a bullet', () => {
    assert.deepStrictEqual(classifyStoryLine('- Added dependencies:'), { kind: 'bullet', text: 'Added dependencies:' })
  })

  test('leaves `#tag`, `# Title`, `#### x` and a lone colon as text', () => {
    for (const line of ['#tag', '# Title', '#### x', ':']) {
      assert.strictEqual(classifyStoryLine(line).kind, 'text', line)
    }
  })

  test('leaves a `###` or `##` with no text as text', () => {
    assert.strictEqual(classifyStoryLine('###').kind, 'text')
    assert.strictEqual(classifyStoryLine('## ').kind, 'text')
  })

  test('ignores the spaces and a carriage return around a line, and says blank for nothing', () => {
    assert.deepStrictEqual(classifyStoryLine('### feat/x\r'), { kind: 'branch', text: 'feat/x' })
    assert.deepStrictEqual(classifyStoryLine('   ### feat/x  '), { kind: 'branch', text: 'feat/x' })
    assert.deepStrictEqual(classifyStoryLine('   '), { kind: 'blank', text: '' })
  })
})
