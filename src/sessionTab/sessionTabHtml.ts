// The Workscribe tab's HTML. Pure: the state in, a full page out.
//
// Summaries are written by the agent skill or by hand, so everything from the CLI is escaped, and the only markup is
// what renderSummary builds from a known shape (## and ### headings, the part labels the CLI makes, - bullets, `code`). The page runs no scripts; its
// links are command links VS Code allows by name (see sessionTab.ts).
import path from 'node:path'
import {
  type AlongsideThread,
  agentSummaryOf,
  type FileChangedBy,
  type FileChanges,
  fileChangesOf,
  type SessionContext,
  threadOf,
} from '../cli/context'
import { BINARY_PATH_SETTING, MANAGE_TRUST_COMMAND, OPEN_SETTINGS_COMMAND } from '../constants'
import { formatSessionDuration, formatSessionSpan } from '../shared/sessionTime'
import { classifyStoryLine } from '../shared/storyLines'
import type { CliState } from './sessionTabController'

/** What the tab shows: why it can't ask the CLI yet (any CLI state but ready), or what it found. */
export type TabState =
  | Exclude<CliState, { kind: 'ready' }>
  | { kind: 'no-file' }
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'failed' }
  | { kind: 'session'; session: SessionContext; filePath: string }

const OPEN_BINARY_PATH_SETTING = `command:${OPEN_SETTINGS_COMMAND}?${encodeURIComponent(JSON.stringify([BINARY_PATH_SETTING]))}`
const MANAGE_WORKSPACE_TRUST = `command:${MANAGE_TRUST_COMMAND}`

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** Escapes a line, then turns `code` spans into <code>. */
function renderInlineMarkup(text: string): string {
  return escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>')
}

/**
 * A summary as HTML: `## ` headings, `### ` branch lines as sub-headings, a part label (`Claude Code (7e40d9):`, `You:`) as
 * a bold line, `- ` bullets (grouped into lists), any other line as a paragraph.
 */
export function renderSummary(summary: string): string {
  const html: string[] = []
  let listOpen = false
  const closeList = () => {
    if (listOpen) html.push('</ul>')
    listOpen = false
  }
  for (const rawLine of summary.split('\n')) {
    const line = classifyStoryLine(rawLine)
    if (line.kind === 'bullet') {
      if (!listOpen) html.push('<ul>')
      listOpen = true
      html.push(`<li>${renderInlineMarkup(line.text)}</li>`)
      continue
    }
    closeList()
    if (line.kind === 'heading') html.push(`<h3>${renderInlineMarkup(line.text)}</h3>`)
    else if (line.kind === 'branch') html.push(`<h4>${renderInlineMarkup(line.text)}</h4>`)
    else if (line.kind === 'label') html.push(`<p class="part"><strong>${renderInlineMarkup(line.text)}</strong></p>`)
    else if (line.kind === 'text') html.push(`<p>${renderInlineMarkup(line.text)}</p>`)
  }
  closeList()
  return html.join('\n')
}

function renderMessage(text: string, link?: { href: string; label: string }): string {
  const action = link ? ` <a href="${link.href}">${escapeHtml(link.label)}</a>` : ''
  return `<p class="message">${renderInlineMarkup(text)}${action}</p>`
}

/** The file as the session saw it: the CLI's repo-relative path (2.1+), else just its name. */
function describeFile(session: SessionContext, filePath: string): string {
  return session.file?.relativePath ?? path.basename(filePath)
}

/** One project worked in the same stretch: its name, when, how long it was active and its events. */
function renderAlongsideThread(other: AlongsideThread): string {
  const facts = [
    formatSessionSpan(other.startedAt, other.endedAt),
    `${formatSessionDuration(other.activeMinutes)} active`,
    `${other.eventCount} event${other.eventCount === 1 ? '' : 's'}`,
  ]
  return `<li><strong>${escapeHtml(other.repoName || 'Outside a repo')}</strong> · ${facts.map(escapeHtml).join(' · ')}</li>`
}

/** The other projects worked in the same stretch as this file's (CLI 3.0+); nothing from an older CLI. */
function renderAlongside(alongside: AlongsideThread[]): string[] {
  if (alongside.length === 0) return []
  return [
    '<section class="alongside">',
    '<h3>Worked alongside</h3>',
    '<ul>',
    ...alongside.map(renderAlongsideThread),
    '</ul>',
    '</section>',
  ]
}

function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

/** One source's changes to the file: who, how many, and how many lines when the CLI knew. */
function renderChangedBy(who: FileChangedBy): string {
  const name = who.agent ?? 'You'
  const lines =
    who.linesAdded === null || who.linesRemoved === null ? null : `+${who.linesAdded} \u2212${who.linesRemoved}`
  const facts = [countOf(who.count, who.agent === null ? 'save' : 'edit'), lines].filter(
    (fact): fact is string => fact !== null,
  )
  return `<li><strong>${escapeHtml(name)}</strong> · ${facts.map(escapeHtml).join(' · ')}</li>`
}

/** Who changed the file (CLI 3.3+) and what each agent session said it did; nothing from an older CLI. */
function renderChanges(changes: FileChanges | null): string[] {
  if (!changes) return []
  const recaps = changes.agentSessions.flatMap((agentSession) =>
    agentSession.recap
      ? [
          '<div class="recap">',
          `<p class="recap-title"><strong>${escapeHtml(agentSession.agent ?? 'An agent')}</strong> · ${escapeHtml(formatSessionSpan(agentSession.startedAt, agentSession.endedAt ?? agentSession.startedAt))}</p>`,
          `<p class="recap-text">${escapeHtml(agentSession.recap)}</p>`,
          '</div>',
        ]
      : [],
  )
  return [
    ...(changes.changedBy.length === 0
      ? []
      : [
          '<section class="changes">',
          '<h3>Who changed this file</h3>',
          '<ul>',
          ...changes.changedBy.map(renderChangedBy),
          '</ul>',
          '</section>',
        ]),
    ...(recaps.length === 0
      ? []
      : ['<section class="recaps">', '<h3>What the agent said</h3>', ...recaps, '</section>']),
  ]
}

/** The template's summary as a section; nothing without one. */
function renderTemplateSummary(summary: string | null): string[] {
  return summary ? [`<section class="summary">${renderSummary(summary)}</section>`] : []
}

const AGENT_SUMMARY_LABEL = 'Written by your coding agent'

/** The summary the agent skill saved, apart from the template's and labelled as the agent's; nothing without one. */
function renderAgentSummary(agentSummary: string | null): string[] {
  if (agentSummary === null) return []
  return [
    '<section class="agent-summary">',
    `<p class="agent-summary-label">${AGENT_SUMMARY_LABEL}</p>`,
    renderSummary(agentSummary),
    '</section>',
  ]
}

function renderSessionBody(session: SessionContext, filePath: string): string {
  const thread = threadOf(session)
  const facts = [
    formatSessionSpan(session.startedAt, session.endedAt),
    formatSessionDuration(session.durationMinutes),
    thread ? `${formatSessionDuration(thread.activeMinutes)} active` : null,
    session.branch ? `on ${session.branch}` : null,
    `${session.eventCount} event${session.eventCount === 1 ? '' : 's'}`,
  ].filter((fact): fact is string => fact !== null)
  const summaries = [...renderTemplateSummary(session.summary), ...renderAgentSummary(agentSummaryOf(session))]
  return [
    '<header>',
    `<h2>${escapeHtml(session.repoName ?? 'This session')}</h2>`,
    `<p class="facts">${facts.map(escapeHtml).join(' · ')}</p>`,
    `<p class="subtitle">Last worked on with <code>${escapeHtml(describeFile(session, filePath))}</code></p>`,
    '</header>',
    ...(summaries.length > 0 ? summaries : [renderMessage('No summary yet.')]),
    ...renderChanges(session.file ? fileChangesOf(session.file) : null),
    ...renderAlongside(thread?.alongside ?? []),
  ].join('\n')
}

function renderBody(state: TabState): string {
  switch (state.kind) {
    case 'resolving':
      return renderMessage('Looking for the Workscribe CLI…')
    case 'restricted':
      return renderMessage(
        'Workscribe is off in Restricted Mode. Trust this workspace to capture your work and see its sessions.',
        {
          href: MANAGE_WORKSPACE_TRUST,
          label: 'Manage workspace trust',
        },
      )
    case 'no-cli':
      return renderMessage(
        'Workscribe CLI not found. Install it with `npm install -g @workscribe/cli`, or set its path.',
        {
          href: OPEN_BINARY_PATH_SETTING,
          label: 'Set the path',
        },
      )
    case 'no-file':
      return renderMessage('Open a file to see the session you last worked on it in.')
    case 'loading':
      return renderMessage('Loading…')
    case 'none':
      return renderMessage(
        'No saved activity for this file yet. Workscribe records a file when you save it in VS Code.',
      )
    case 'failed':
      return renderMessage("Workscribe didn't answer just now. It tries again when you switch files or save.")
    case 'session':
      return renderSessionBody(state.session, state.filePath)
  }
}

// Theme colours and fonts are set here rather than left to VS Code's injected defaults, which the nonce-only CSP
// may block. Classes only: the CSP also blocks inline style="" attributes.
const STYLES = `
body { color: var(--vscode-foreground); background: var(--vscode-panel-background, transparent);
  font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); padding: 0 12px 12px; line-height: 1.5; }
h2 { font-size: 1.15em; margin: 12px 0 2px; }
h3 { font-size: 1em; margin: 12px 0 4px; }
h4 { font-size: 1em; margin: 10px 0 2px; color: var(--vscode-descriptionForeground); }
.part { margin: 6px 0 0; }
.agent-summary { margin-top: 16px; }
.agent-summary-label { margin: 0 0 4px; color: var(--vscode-descriptionForeground); font-weight: 600; }
.facts, .subtitle, .message { color: var(--vscode-descriptionForeground); margin: 2px 0; }
.message { margin-top: 12px; }
ul { margin: 4px 0; padding-left: 20px; }
.recap { margin: 6px 0; }
.recap-title { margin: 0; color: var(--vscode-descriptionForeground); }
.recap-text { margin: 2px 0 0; white-space: pre-wrap; }
code { font-family: var(--vscode-editor-font-family); background: var(--vscode-textCodeBlock-background); padding: 0 3px; border-radius: 3px; }
a { color: var(--vscode-textLink-foreground); }
a:hover { color: var(--vscode-textLink-activeForeground); }
`

/** The whole page for a state. `nonce` must be fresh per page: it's the only thing the CSP lets style the page. */
export function sessionTabHtml(state: TabState, options: { nonce: string }): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${options.nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style nonce="${options.nonce}">${STYLES}</style>
</head>
<body>
${renderBody(state)}
</body>
</html>`
}
