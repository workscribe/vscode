# Changelog

## Unreleased

- **The agent's summary in the tab:** with a Workscribe CLI after 4.0.0, which keeps the summary the agent skill saved
  apart from Workscribe's own (`agentSummary` in `context --json`), the Workscribe tab shows it in its own section, *Written by your
  coding agent*, after the summary. The status bar tooltip still shows Workscribe's summary. A thread with no saved
  summary looks as before.

## 0.5.1

- **A heading's languages and kind are no longer read as branches:** with a CLI that puts them in a project's heading
  (`## workscribe/cli (TypeScript, CLI)`), the status bar tooltip still names the branch when it matches one of them.
  Only a skill heading that lists branches and ends with a duration (`## api (main, dev) — 1h`) is read as a branch list.

## 0.5.0

- **The branch and who did the work:** with a Workscribe CLI after 3.6.0, which tells a session by branch and then by
  who did the work, the Workscribe tab shows each branch as a heading and each agent session or you (*Claude Code
  (7e40d9)*, *You*) as a label above its bullets, and the status bar tooltip names the branch and who did the first
  work it shows. A story from an older CLI looks as it did in 0.4.0. A summary saved by the agent skill does too, except
  that in the tab a `### ` line in it is now a sub-heading.

## 0.4.0

- **Line counts on saves:** with Workscribe CLI 3.3.0 or later, each save also tells the CLI how many lines it
  added and removed, worked out against the last version of the file the extension sent. Files over about 1 MB or
  20,000 lines, and binary files, are sent without counts. A CLI before 3.3.0 is asked first and gets saves exactly
  as before, since it would reject the counts.
- **Who changed the file, and what the agent said:** with CLI 3.3.0 or later, the status bar tooltip says who changed
  the file and by how many lines (you, and each coding agent), and shows what each agent session said it did, when
  you keep recaps with `capture.agentMessages`. The Workscribe tab adds a **Who changed this file** list and each
  recap in full. With an older CLI, both look as they did in 0.3.0.

## 0.3.0

- **The file's own project, and what you worked on alongside it:** with Workscribe CLI 3.0 and later, once its
  data is upgraded, the tooltip and the Workscribe tab describe the file's own project's work, not whichever session
  held its last save. The tooltip names the other projects worked in the same stretch. The tab adds how long the
  project was active, and lists each project alongside it with its time span and active time. With an older CLI,
  both look as they did in 0.2.0.

## 0.2.0

- **Last worked on, clearer:** the status bar item reads **WS · 25 days ago** when you open a file you last worked
  on more than a day ago, and screen readers hear "Workscribe: you last worked on this file 25 days ago". Click it
  to open that session in the Workscribe tab.
- **A tooltip about the file:** when it last changed, how many changes were recorded, its branch, the commits that
  touched it, and the start of the session's summary, with a link to open the session. You can move into it
  without it closing.
- **A one-time hint** the first time the item appears, with **Open session** and **Got it**.
- **Always up to date:** the item asks the `workscribe` CLI again whenever you switch to a file or save it, instead
  of remembering its first answer for the whole window.
- **The Workscribe tab:** a panel next to Problems, Output and Terminal showing the whole session the active file
  was last worked in: repo, time span, branch, events and the full summary. It says why when there's nothing to
  show (Restricted Mode, no CLI, no activity for the file yet).
- **A Workscribe Output channel:** one line for each event the extension sends to the CLI.
- **Capture fix:** a save is recorded against the file's own folder, so files in nested repos land in the right
  project.

## 0.1.1

- The Marketplace listing: a polished README, with the contribution guide moved to `CONTRIBUTING.md`.

## 0.1.0

- First release: captures file saves, debug sessions and tasks into Workscribe, and a status bar item that shows
  when you last worked on a file you haven't touched for a day.
