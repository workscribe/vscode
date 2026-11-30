// What one line of the CLI's story is: the one rule the Workscribe tab and the status bar tooltip share, so they read a
// summary the same way. Pure — no `vscode`.
//
// The CLI tells a day as `## project`, a `### branch` line per branch, and under it a part for each coding-agent session
// or for you: a label line (`Claude Code (7e40d9):`, `You:`) and its `- ` bullets. A summary the agent skill saved has
// only a `## ` heading and bullets; a story from an older CLI groups branches with `On <branch>:` lines, which are plain
// text here. Only the labels the CLI makes count as labels, since skill summaries are free text: "Next steps:" is text.

export type StoryLine =
  | { kind: 'heading'; text: string }
  | { kind: 'branch'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'label'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'blank'; text: '' }

// "You", an agent that sent no name the CLI knows ("An agent"), or an agent's name and the start of its own session id
// ("Claude Code (7e40d9)", "Antigravity (a41c09)"): one word-free group in brackets, never a sentence
const PART_LABEL = /^(?:You|An agent|[^():]+ \([^()\s]{4,}\))$/

/** Which kind of line this is, and its text without the marker (a label without its colon). */
export function classifyStoryLine(rawLine: string): StoryLine {
  const line = rawLine.trim()
  if (line === '') return { kind: 'blank', text: '' }
  if (line.startsWith('- ')) return { kind: 'bullet', text: line.slice(2) }
  if (line.startsWith('### ')) return { kind: 'branch', text: line.slice(4) }
  if (line.startsWith('## ')) return { kind: 'heading', text: line.slice(3) }
  const label = line.endsWith(':') ? line.slice(0, -1) : null
  if (label !== null && PART_LABEL.test(label)) return { kind: 'label', text: label }
  return { kind: 'text', text: line }
}
