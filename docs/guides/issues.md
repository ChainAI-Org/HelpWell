# Issues

What breaks on your site, what customers ask for and what the team means to do,
in one tracker that keeps GitHub in step.

[Back to the README](../../README.md)

## Issues

The widget already runs on your pages, so it can see what goes wrong there.
JavaScript errors and unhandled promise rejections on pages with the widget
become issues, with no extra script and no session recording. Bugs
and feature requests also come from conversations, and anything else the team
adds by hand.

<img src="../readme/issues.webp" alt="The Issues list: captured errors grouped into one issue each, with how many people they reached, beside bugs, a feature request and a task" width="100%">

### One issue per problem

The same error seen again joins its issue instead of making a new one. The
fingerprint is the message with numbers, ids and quoted values taken out, plus
the first frame of the stack that is your own code, so `Cannot read 'rows' of
undefined` on report 41 and on report 97 is one issue. Each issue counts how
often it happened and how many different people it reached, and the list is
sorted by people affected, so the thing hurting the most customers is on top.

### Only clear bugs show

An error one person hit once is often their browser, an extension or a flaky
network, not your code. So a caught error stays out of Issues until it is
clearly a bug: two different people hit it, or it comes up in a conversation.
Until then it is counted quietly, and the moment it crosses the line it shows
in the list (and goes to GitHub, if that is automatic), with a line saying why:
"Your code threw this error for 2 people." An error from a script on another
site never shows on its own. Coding agents see the same list through `list_issues`.

Some errors are dropped before they are stored at all: script errors from
other origins, `ResizeObserver` noise, errors thrown by browser extensions and
in-app webviews (`chrome-extension://`, `__gCrWeb`, `window.ethereum` and the
like), sources that are not a web address, the widget's own errors, and
anything sent by a robot.

Only the message, the stack, the page path (without its query) and the browser
are kept. The widget sends at most
ten errors a page, a short moment after they happen or as the page goes away,
and the API takes 30 a minute from one visitor.

A fixed issue that comes back reopens and is marked **Came back**. One you
ignore stays ignored, and repeats of it join it quietly. Both can be turned off
in **Issues → Settings** (the gear at the right of the title row).

### Working an issue

Click a row and the issue opens in a panel beside the list: status, assignee,
due date and estimate, the description, the error with its stack, every recent
occurrence, the conversations it came from, its sub-issues, comments and
History. The top of the panel keeps two actions in reach, **Copy for coding
agent** and **Add sub-issue**; a caught error also shows **Ignore issue**.
GitHub, the roadmap and **Merge duplicates** are in the **More** menu. Drag the
panel's left edge to make it wider or narrower; the width is kept for next
time.

The title row holds the rest: **List** or **Board**, search, one **Filter**
menu (status, type, assignee, the page an error happened on, and the sort),
**New issue**, and the gear for settings. Each filter in use shows as a chip
under it, and the chip's × drops it.

<img src="../readme/issues-panel.webp" alt="An issue's panel: status, assignee, due date and estimate, Copy for coding agent and Add sub-issue, a description with links to other issues, and two sub-issues with progress" width="100%">

- **Issue IDs.** Issues are numbered with your own prefix: `ACME-1`, `ACME-2`.
  Set it in **Issues → Settings**.
- **Links.** Type `#` in a description and pick an issue; `#ACME-12` becomes a
  link that shows its title and status.
- **Sub-issues.** Select two or more issues and **Combine into sub-issues**:
  they go under one new issue, which is what you work. Or use **Add
  sub-issue** in the panel to write a new one or pick an issue that exists.
  One level deep. The panel shows how many are done, and in the list a parent
  opens to show its sub-issues under it.
- **Your order.** Drag a row up or down to put it where you want it, and the
  list switches to **Your order**, which it remembers. Drop a row onto the
  middle of another to make it that issue's sub-issue, or drag sub-issues to
  reorder them. On a phone, use the Add buttons instead.
- **Copy for coding agent.** Copies an instruction for your coding agent: read
  the issue through the MCP server, fix it and its sub-issues, open a pull
  request that fixes the GitHub issue, move it to the column after Working
  (**Testing** on a new board) and leave a comment saying what changed. An
  open issue that sits before the Working column moves into it as you copy.
- **Comments and History.** Write a comment under the issue; `#ACME-12` in it
  links that issue, and you can comment as one of your people. History lists
  the comments and every change (moved, assigned, renamed, combined, merged,
  sent to GitHub) newest first, with who made it: a person, GitHub, HelpWell
  or the coding agent.
- **Ignore issue.** Closes an issue without a fix, in bulk too. The Ignored
  column is added the first time you ignore something.
- **Merge duplicates.** Merging moves the occurrences, people and
  conversations into one issue, and the merged key still opens it.
- **Delete issue.** The last item in **More** deletes an issue for good, with
  its comments and history. Its sub-issues stay as their own issues unless you
  tick **Also delete its sub-issues**; its roadmap card and GitHub issue stay,
  no longer linked; and its key is never given to another issue. The bulk bar
  has **Delete** too. To keep a caught error from coming back, ignore it instead.
- **From a conversation.** A conversation's side panel has **Create issue**,
  filled in from what the customer said, and a field to add it to an issue
  that exists by its ID.
- **The board.** Switch to **Board** to drag cards between statuses. It fills
  the window, each column is tinted by its status color, and each column
  scrolls on its own. The round check on a card completes it (it moves to the
  **Completed** column, at the top) and, checked again, reopens it. Whoever
  can change settings shapes the columns right there: click a name to rename
  it, click its dot to pick one of twelve colors, drag a column by its header
  to move it, and use its three-dot menu to move it, delete it (its issues
  move to the first status of the same kind), or **Mark as Completed** or
  **Mark as Working**. Each mark belongs to one column at a time.
  **Add column** adds one at the end of the open columns. A new issue lands
  in its column (or row) instead of opening.

<img src="../readme/issues-board.webp" alt="The Issues board: cards in To review, Planned, In progress (Working), Testing and Closed (Completed) columns" width="100%">

### Statuses and the roadmap

A new install starts with To review, Planned, In progress (the Working
column), Testing and Closed (the Completed column). The statuses are yours to
rename, recolour, reorder, add to and remove. Each is open or closed, can move
a linked card on an **internal** roadmap to a stage, and names the matching
status on a GitHub project. Public roadmaps never show issues.

### People

HelpWell has no accounts of its own, so issues are assigned to people: a name
and a GitHub username. Once GitHub is connected, the username is picked from
the repository's assignable users instead of typed. An issue sent to GitHub is
assigned to that person there, and an assignee set on GitHub comes back as
them.

### GitHub

In **Issues → Settings → GitHub**:

1. Set the repository, `owner/name`.
2. Set `GITHUB_TOKEN` in your environment: a fine-grained token with Issues
   read and write on that repository, and Projects read and write on the
   organization if you use a project. It never goes in Settings.
3. Choose whether an issue goes to GitHub when someone presses **Create
   GitHub issue** in its panel, or every new issue as it arrives.
4. Optionally paste a GitHub project's address and press **Connect project**:
   new GitHub issues go on it, and an issue's status moves its card.
5. To sync back, add a webhook to the repository (and to the organization, for
   a project) with the payload URL the settings page shows, content type
   `application/json`, and the value of `GITHUB_WEBHOOK_SECRET` as the secret.
   Tick Issues (and Projects v2 items).

Closing, reopening or reassigning the GitHub issue, or moving its card, then
changes the issue here. GitHub is best effort: a change here never fails
because GitHub did.

### From your coding agent

The MCP server has `list_issues`, `read_issue`, `create_issue`,
`update_issue` and `comment_issue`, so an agent can pick the issue that reaches
the most people, read its stack and the team's comments, fix it, move it to
**Testing**, and say what it changed. It can also add an issue as a sub-issue
(`parent`) or with a due date and estimate, `combine_issues` several under a new
one, `merge_issues` duplicates, `delete_issue`, and put an issue on an internal roadmap
(`list_issue_roadmaps`, `add_issue_to_roadmap`). Its changes show as the coding
agent in History. Contacts are never included.

### From a terminal

`helpwell issues` does the same from the command line, on the same database as
the app. Name issues by key, statuses and people as the board shows them, and
add `--json` for scripts and agents:

```bash
helpwell issues                                   # the open issues
helpwell issues show ACME-12
helpwell issues create --title "Usage billing" --kind feature \
  --description "Spec: https://…" --status Planned --roadmap "Q1 plan"
helpwell issues create --title "Monthly cap" --parent ACME-12
helpwell issues update ACME-13 --status "In progress" --assignee adapark
helpwell issues comment ACME-13 --body "Opened a pull request."
helpwell issues combine ACME-3 ACME-7 --title "Checkout fixes"
helpwell issues merge ACME-3 ACME-9           # ACME-9 folds into ACME-3
helpwell issues delete ACME-14 [--with-sub-issues]
helpwell issues roadmaps
helpwell issues roadmap ACME-12 --roadmap "Q1 plan"
```

Changes show under your git user name in History.

### Turning it off

Turn **Capture errors from the widget** off in **Issues → Settings**, or pass
`issues: false` to `createHelpWellHandler` for an install that tracks issues
somewhere else: no issue route answers, and the widget reports nothing.
