---
id: "feat-release-notes-modal-2026-12-12"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-12-13T01:06:34.363Z"
modified: "2026-12-13T02:55:52.000Z"
completedAt: "2026-12-13T02:55:52.000Z"
labels: []
order: "a0"
---
# Feat: Release Notes Modal

**Release Notes Modal / Changelog Modal:** Used when the popup displays structured lists grouped by version numbers (e.g., `v1.2.0`, `v1.1.5`) using Semantic Versioning (`MAJOR.MINOR.PATCH`).

When opening the app I'd like show a short timed announcement that there have been changes and the user should go check them out under the settings button.  Under the settings button I'd like a link to a page that shows a Release notes/change log with newest on top that includes the date and version along with a list of changes with each change having a bolded title and short paragraph of that change. 

So two steps \
\* the quick notification to check out the new changes listed on the Release notes, and\
\* the link and page itself containing the notes

?? How would the title and description be curated?  Would it best to take it from these kanban notes or can it be curated from a commit/push. Where is the best way to get that info?

## Review notes

- Notes are bundled for offline use and available from each game's Settings without leaving the score page.
- A five-second announcement appears once per released version per browser, including on first install.
- The upcoming release entry is a draft for review; its version, date, and content must be confirmed before release.
- “Write release notes” is a separate request. Before deployment, check the notes against the release and discuss any missing, stale, unclear, draft, or unverifiable notes.