# @super-review/desktop

## 0.6.0

### Minor Changes

- [`4e2b7e6`](https://github.com/ieedan/super-review/commit/4e2b7e696f6805c5ee00c5c016774d196771286f) Thanks [@ieedan](https://github.com/ieedan)! - Super Review is now free to use. There is no sign-in, trial, or license: the app opens straight to your repositories.

## 0.5.19

### Patch Changes

- [`c7cc4ca`](https://github.com/ieedan/super-review/commit/c7cc4ca32805234b27f80c659a3a59413f00bc0a) Thanks [@ieedan](https://github.com/ieedan)! - Searching the branch picker's Pull Requests tab by title now finds pull requests that aren't loaded in the list yet.

## 0.5.18

### Patch Changes

- [`69049e5`](https://github.com/ieedan/super-review/commit/69049e5cb664703a24c8af22f41fd5f4ad174730) Thanks [@ieedan](https://github.com/ieedan)! - feat: add Rex as a terminal option for "Open in terminal"

  On macOS, Rex is detected when it is installed and can be chosen in Settings as the terminal that "Open in terminal" launches.

## 0.5.17

### Patch Changes

- Updated dependencies [[`3a411f8`](https://github.com/ieedan/super-review/commit/3a411f802ebc502f847829bb8fa13621c7ebe9ca)]:
  - @super-review/core@0.5.6
  - @super-review/ui@0.7.7

## 0.5.16

### Patch Changes

- [`3f016fc`](https://github.com/ieedan/super-review/commit/3f016fcdf3318ee2573df80dd0d18364727499e7) - feat: copy paths from the file context menu when multiple files are selected

  Right-clicking a multi-file selection now offers "Copy File Paths" and "Copy Relative File Paths", which copy one path per line.

## 0.5.15

### Patch Changes

- [`4f88d48`](https://github.com/ieedan/super-review/commit/4f88d48e873c118997b5c985a2dc7870c8d32951) - fix: the Branch tab no longer lists files that are not part of the PR, and a rejected review comment now explains why

  The PR's base branch was pinned once per session and never refreshed, so once the base moved the Branch diff was computed against an old snapshot and could include files GitHub does not count in the PR. The pin is now re-fetched (at most once a minute) and the diff reloads when the base changes. GitHub also reports an unpushed or unknown commit on the bare `commit_id` field, which was not recognized, so the raw API error leaked through. It now shows the "push your branch" message instead.

## 0.5.14

### Patch Changes

- [`ad466cc`](https://github.com/ieedan/super-review/commit/ad466cccbf5c97d0ffe3d43d34fc0356c98a2bf4) Thanks [@ieedan](https://github.com/ieedan)! - fix: switching branches from the picker on the Branch tab now updates the files in the sidebar

  The Branch diff target was worked out before the new branch was known, so the sidebar kept listing the branch you had just left. It is now derived after the branch refresh, and the previous branch's PR is cleared so its base cannot carry over.

## 0.5.13

### Patch Changes

- [#214](https://github.com/ieedan/super-review/pull/214) [`61ee8d2`](https://github.com/ieedan/super-review/commit/61ee8d23ea0fffd5d5d1b43d0543408440b9b529) Thanks [@ieedan](https://github.com/ieedan)! - fix: the branch picker's tabs no longer scroll vertically when pressing the up or down arrow keys

  The tab list's active underline poked 1px past its padding box, and because the list is `overflow-x-auto` the browser made it vertically scrollable too. The bottom rule is now an inset shadow and the underline sits inside the box, so there is nothing to scroll.

## 0.5.12

### Patch Changes

- Updated dependencies [[`d51bcee`](https://github.com/ieedan/super-review/commit/d51bcee3b0172425524a8278c64230fc95c2ce84)]:
  - @super-review/core@0.5.5
  - @super-review/ui@0.7.6

## 0.5.11

### Patch Changes

- [`f31e2fd`](https://github.com/ieedan/super-review/commit/f31e2fd206332d579a55fdf0f85f61e383d2c9eb) Thanks [@ieedan](https://github.com/ieedan)! - fix: adding a local review comment failed with "An object could not be cloned"

  A new comment's content anchor was read straight from the reactive composer state and sent to the main process as a Svelte proxy, which Electron's IPC can't copy. The anchor is now snapshotted to a plain object first, for both new comments and replies.

## 0.5.10

### Patch Changes

- [`6a4c31a`](https://github.com/ieedan/super-review/commit/6a4c31a856f61d0ebc034d89ae7888e40de1fd13) Thanks [@ieedan](https://github.com/ieedan)! - feat: pin local review comments to their code so they follow edits

  Local comments used to be stored as a bare line number, so lines added or removed above them left them pointing at the wrong code. A comment now also keeps the commented text plus a few lines of context, and is re-located in the current file: it follows the code when lines shift, survives small edits to the line, and is marked outdated only when the code is gone. The comments sidebar, copy-prompts and `super-review comment list` (which now prints `(was L4)` for a moved comment and `outdated` for a gone one) all use the resolved line. Comments made before this keep their stored line.

  Also fixes the same repo being filed under several spellings of its path (`GitHub` vs `github`, symlinks), which hid the app's comments from the CLI and the reverse. Existing comments are merged onto one key on first launch.

- [`6a4c31a`](https://github.com/ieedan/super-review/commit/6a4c31a856f61d0ebc034d89ae7888e40de1fd13) Thanks [@ieedan](https://github.com/ieedan)! - feat: experimental "used in N places" lenses above declarations in the Diff and Raw views to spot unused code, off by default (Settings > Diff > Symbol references)

## 0.5.9

### Patch Changes

- [`a5fe10b`](https://github.com/ieedan/super-review/commit/a5fe10b9656eefd5a4226d54f1e5185fc6e775b3) Thanks [@ieedan](https://github.com/ieedan)! - feat: resolve catalog and workspace deps in package hover cards

## 0.5.8

### Patch Changes

- Updated dependencies [[`2030478`](https://github.com/ieedan/super-review/commit/20304782373b30e394281c125e832443b230b5ae)]:
  - @super-review/ui@0.7.5

## 0.5.7

### Patch Changes

- [#206](https://github.com/ieedan/super-review/pull/206) [`4f7511a`](https://github.com/ieedan/super-review/commit/4f7511a4397e84126dc76ea4d661d1269697c572) Thanks [@ieedan](https://github.com/ieedan)! - fix: find pull requests by number in the branch picker, even ones not loaded yet

## 0.5.6

### Patch Changes

- [`4d17068`](https://github.com/ieedan/super-review/commit/4d1706825d6d16513717e6d5acf58437ea5a5884) Thanks [@ieedan](https://github.com/ieedan)! - fix: ensure files marked seen are reset after commit

## 0.5.5

### Patch Changes

- Updated dependencies [[`65ca792`](https://github.com/ieedan/super-review/commit/65ca7921d0c34b4d230a93b3a1805c0af82260ca)]:
  - @super-review/core@0.5.4
  - @super-review/ui@0.7.4

## 0.5.4

### Patch Changes

- [`a93c9b1`](https://github.com/ieedan/super-review/commit/a93c9b1232ef56ef74d8c8cde70d302443e81cd8) Thanks [@ieedan](https://github.com/ieedan)! - feat: Clone a repository by picking it from your own GitHub repositories

  The clone flow now opens on a picker listing the repositories the signed-in account can reach (its own, its organizations', and ones shared with it), filterable (with the matched text highlighted) and grouped by owner, with a switcher for cloning from a second account. Pasting a Git URL moves to its own tab, and the destination folder is chosen in the dialog instead of a separate native picker. Listings are cached per account in the main process and prefetched as soon as the Add Repository dialog opens, so the picker is populated the moment you reach it; a stale cache still answers instantly and revalidates behind the dialog. The fetch itself pages in parallel off the `Link` header rather than walking one round-trip at a time. Repos already cloned on this machine are badged "local", and picking a destination that already holds files blocks the clone with git's own reason instead of failing after the fact — when what's there is a repository, the dialog offers to add it rather than clone a second copy. Cloning into a folder that exists but is empty now works, matching git.

  A clone made from the picker authenticates as (and is pinned to) the account it was picked from, so a private repo on a non-default account clones and keeps fetching correctly.

- Updated dependencies [[`a93c9b1`](https://github.com/ieedan/super-review/commit/a93c9b1232ef56ef74d8c8cde70d302443e81cd8)]:
  - @super-review/core@0.5.3
  - @super-review/ui@0.7.3

## 0.5.3

### Patch Changes

- Updated dependencies [[`12e1a7a`](https://github.com/ieedan/super-review/commit/12e1a7a1ce1b5b6733a518e7170422be0ea52834), [`12e1a7a`](https://github.com/ieedan/super-review/commit/12e1a7a1ce1b5b6733a518e7170422be0ea52834)]:
  - @super-review/core@0.5.2
  - @super-review/ui@0.7.2

## 0.5.2

### Patch Changes

- [`4065306`](https://github.com/ieedan/super-review/commit/406530661974b4442815845fd4b2e57a396b4840) Thanks [@ieedan](https://github.com/ieedan)! - feat: Add support for reviewing code in linked git worktrees

  Allow the app to enter a linked worktree so an agent's checked-out branch reviews like any other branch, with its uncommitted changes and staging area. Worktree branches are marked read-only in the picker; selecting one enters the worktree instead of attempting an impossible checkout. The app re-targets all working-tree operations (status, staging, commit, pull, sessions, comments) to the active worktree while inside one. Ref reads remain identical (worktrees share the object database and refs). Real checkouts always target the main checkout and implicitly leave any active worktree.

- Updated dependencies [[`4065306`](https://github.com/ieedan/super-review/commit/406530661974b4442815845fd4b2e57a396b4840)]:
  - @super-review/core@0.5.1
  - @super-review/ui@0.7.1

## 0.5.1

### Patch Changes

- Updated dependencies [[`350be86`](https://github.com/ieedan/super-review/commit/350be862a57fc679e6a4b12d9a40b2137d158565)]:
  - @super-review/ui@0.7.0

## 0.5.0

### Minor Changes

- [`2b0801b`](https://github.com/ieedan/super-review/commit/2b0801bc39fa7e12635488da7c222685b986f9c2) Thanks [@ieedan](https://github.com/ieedan)! - feat: summarize the commits waiting to be pushed

  The commit box only ever showed the tip commit, so a stack of local work read as
  one line and an Undo button. Anything below it meant leaving for the History tab
  and opening commits one at a time.

  There's now a row under Undo when more than one commit is waiting: "3 more
  commits". Hovering it opens a panel with the whole stack, newest first, each
  commit showing when it landed, its line counts, and the files it touched. A
  commit lists ten files up front and the rest are one click away, so a wide commit
  doesn't bury the ones below it. The list scrolls, and commit headers stick as you
  go so you always know which commit the files belong to. Click the row to pin the
  panel and scroll it from the keyboard; Escape puts it away.

  The set is the same one Undo works on: commits on HEAD that aren't on any remote
  yet. Push, and the row goes with it.

### Patch Changes

- Updated dependencies [[`2b0801b`](https://github.com/ieedan/super-review/commit/2b0801bc39fa7e12635488da7c222685b986f9c2)]:
  - @super-review/core@0.5.0
  - @super-review/ui@0.6.0

## 0.4.0

### Minor Changes

- [#196](https://github.com/ieedan/super-review/pull/196) [`38f1eb6`](https://github.com/ieedan/super-review/commit/38f1eb6aebf92b88271f6240ca7104027002c918) Thanks [@ieedan](https://github.com/ieedan)! - feat: mark a single file seen from its right-click menu

  Right-clicking one file offered copy/reveal/open and nothing about review state.
  Marking several at once has always been there, so the omission read as a rule
  about single files rather than the gap it was. The single-file menu now carries
  one item that flips the file's mark, labelled for the direction it moves: "Mark
  as Seen", or "Mark as Unseen" on a file already cleared.

  It matters most on the Unstaged tab, where the row's checkbox is the
  commit-inclusion one and the seen state isn't surfaced at all. Before this the
  only way to mark a single unstaged file seen was to open it and use the diff
  header's button or the hotkey; now the file list can do it too.

  Both menus mark exactly the set they name, so the two actions behind them are no
  longer specific to a selection.

### Patch Changes

- Updated dependencies [[`38f1eb6`](https://github.com/ieedan/super-review/commit/38f1eb6aebf92b88271f6240ca7104027002c918)]:
  - @super-review/core@0.4.0
  - @super-review/ui@0.5.0

## 0.3.0

### Minor Changes

- [#194](https://github.com/ieedan/super-review/pull/194) [`2c69b1e`](https://github.com/ieedan/super-review/commit/2c69b1eed33923429bb7ec93e39e3f16f77afd58) Thanks [@ieedan](https://github.com/ieedan)! - feat: find regexes in C#, Python, Java, Kotlin, Go, Rust, PHP and Ruby

  The inline regex tester only understood JavaScript's `/pattern/flags`. Ruby has
  literals of its own (`/…/` and `%r{…}`, with the same division-or-regex question
  JavaScript poses), so it gets its own scanner, which owns every way Ruby writes
  a regex including `Regexp.new`. Every other language writes one as a string
  handed to a function, so detection there is about position rather than syntax: `re.compile(…)`,
  `Pattern.compile(…)`, `regexp.MustCompile(…)`, `new Regex(…)`, `preg_match(…)`
  and friends. Every other string in the file stays inert, which is the harder
  half of the job in files that are mostly strings.

  That shape is the same in all of them, so it is one scanner driven by a table
  per language: which calls hold a pattern and where, how the language spells a
  string, and how its flags translate. Patterns are decoded to the value the
  engine would receive, so `"\\d+"` is tested as `\d+`, and PHP's `'/^a$/i'`
  is unwrapped into a pattern and its flags.

  Patterns still run on the browser's engine, which is the real one only for
  JavaScript, so two things are brought over where that can be done exactly. A
  leading `(?i)` becomes a real flag, since that is how Go and Rust spell flags at
  all. And `\A` / `\z`, which anchor nearly every Ruby validation and which this
  engine reads as literal letters, become `^` and `$`, which is what they mean
  when the subject is a single line and the tester's input is exactly that.

  For what is left, the popup adds a line. It says nothing when the pattern means
  the same thing in both engines, which is nearly always.

### Patch Changes

- Updated dependencies [[`2c69b1e`](https://github.com/ieedan/super-review/commit/2c69b1eed33923429bb7ec93e39e3f16f77afd58)]:
  - @super-review/ui@0.4.0

## 0.2.0

### Minor Changes

- [#192](https://github.com/ieedan/super-review/pull/192) [`80eb5bf`](https://github.com/ieedan/super-review/commit/80eb5bfdcc85718f0a911cca566c0f2d82ed1f80) Thanks [@ieedan](https://github.com/ieedan)! - feat: test regex literals inline in the diff

  Hovering a regex literal in a JS/TS diff now hints that it can be tested, and
  clicking it opens a small popup: type a test string and see live whether it
  matches, with the matched runs highlighted in place and the character range
  called out. A global literal highlights every match; a literal that does not
  compile shows the engine's error instead, which makes a broken pattern obvious
  during review rather than after it ships.

  Detection is a real scanner, not a search for slashes: division, comments,
  strings and template text are left alone, and a literal split across several
  syntax-highlighted tokens still resolves as one.

### Patch Changes

- Updated dependencies [[`80eb5bf`](https://github.com/ieedan/super-review/commit/80eb5bfdcc85718f0a911cca566c0f2d82ed1f80)]:
  - @super-review/ui@0.3.0

## 0.1.3

### Patch Changes

- [`ee8e155`](https://github.com/ieedan/super-review/commit/ee8e155983341648a37c4bcb2e6f8eb6ed535d7a) Thanks [@ieedan](https://github.com/ieedan)! - chore: remove subscription based pricing
- Updated dependencies [[`ee8e155`](https://github.com/ieedan/super-review/commit/ee8e155983341648a37c4bcb2e6f8eb6ed535d7a)]:
  - @super-review/core@0.3.1
  - @super-review/ui@0.2.2

## 0.1.2

### Patch Changes

- [#188](https://github.com/ieedan/super-review/pull/188) [`367bb69`](https://github.com/ieedan/super-review/commit/367bb698023d5d7edfd3c161a208920ea02140e6) Thanks [@ieedan](https://github.com/ieedan)! - fix: count local comments in the file list when a PR is open

  The per-file comment count in the sidebar zeroed out local comments in a PR
  context, so on the Branch tab with an open PR a file's local threads rendered in
  the diff but were missing from its count. Same mutually-exclusive gate that hid
  the comments themselves, in one more spot.

- Updated dependencies [[`367bb69`](https://github.com/ieedan/super-review/commit/367bb698023d5d7edfd3c161a208920ea02140e6)]:
  - @super-review/ui@0.2.1

## 0.1.1

### Patch Changes

- [#186](https://github.com/ieedan/super-review/pull/186) [`964ede2`](https://github.com/ieedan/super-review/commit/964ede2138f07bb6979f5c7f6ff412cff2a6431f) Thanks [@ieedan](https://github.com/ieedan)! - chore: bump past 0.1.0, which collides with an existing release

  Leaving prerelease mode landed the desktop app on 0.1.0, but a `v0.1.0` release
  from 2026-06-02 already exists with published artifacts. The release workflow
  gates on `git rev-parse "v$VERSION"`, saw the old tag, and skipped the build —
  so 0.1.0 never shipped. Moving to 0.1.1 releases normally without rewriting
  published history.

## 0.1.0

### Minor Changes

- [#181](https://github.com/ieedan/super-review/pull/181) [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9) Thanks [@ieedan](https://github.com/ieedan)! - feat(changeset): generate changesets via agent CLIs with customizable prompts

- [`1d1b0b2`](https://github.com/ieedan/super-review/commit/1d1b0b2afcdc6e81c430fa65db71366e627884aa) Thanks [@ieedan](https://github.com/ieedan)! - Add harness CLI authentication detection and recovery flow.

  When a commit message generation or changeset run reaches a harness CLI with no active session, the app now detects this upfront (via auth probes that run the CLI's own status commands) and shows a recovery dialog with the exact login command instead of failing mid-run. Each harness is re-checked when Settings opens (so the user sees live state) and when they dismiss the recovery dialog and come back after signing in. The Agents settings now display each CLI's auth state and signed-in identity.

- [#181](https://github.com/ieedan/super-review/pull/181) [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9) Thanks [@ieedan](https://github.com/ieedan)! - feat(commit-message): generate commit messages via harness CLIs with streaming and reveal animation

### Patch Changes

- [#177](https://github.com/ieedan/super-review/pull/177) [`6f617ac`](https://github.com/ieedan/super-review/commit/6f617acd35cb0321e2c0ec5a21ec496cc9bead1a) Thanks [@ieedan](https://github.com/ieedan)! - update in app components

- [`bd918e9`](https://github.com/ieedan/super-review/commit/bd918e9e3b1d12be02f9fd90ce49798e8aef7dfe) Thanks [@ieedan](https://github.com/ieedan)! - fix: keep local comments visible on the Branch tab after a PR is opened

  Opening a PR for a branch used to hide every local comment written before it
  existed. Two causes, both fixed: the Branch tab swapped its comment source over
  to GitHub wholesale, and the base half of the `branch:<base>..<head>` storage key
  gets repinned to `pr/<n>/base` once a PR exists, so the lookup no longer matched
  the rows. Local threads now render alongside the PR's own, and branch comments
  are looked up by head ref (matching what the CLI already did).

- [#175](https://github.com/ieedan/super-review/pull/175) [`0a1ed73`](https://github.com/ieedan/super-review/commit/0a1ed73179a7be67d022eb109f22d44ecf208340) Thanks [@ieedan](https://github.com/ieedan)! - feat(desktop): GitHub Desktop-style Windows title bar menu

- [`bfc78d7`](https://github.com/ieedan/super-review/commit/bfc78d7a9ff0c3b7b3e76c638088b59c7190d739) Thanks [@ieedan](https://github.com/ieedan)! - fix: Windows editors and sharp Diff settings preview

- [`daff664`](https://github.com/ieedan/super-review/commit/daff66406c401719ed597bfe4450b5f3abde344a) Thanks [@ieedan](https://github.com/ieedan)! - feat: redesign Updates settings with Apple-style status flow

- [`3741ff7`](https://github.com/ieedan/super-review/commit/3741ff78902c19e6d03e0d1a3cb7d9bcf6e607d5) Thanks [@ieedan](https://github.com/ieedan)! - fix: Windows editors and sharp Diff settings preview

- [#158](https://github.com/ieedan/super-review/pull/158) [`8cdc255`](https://github.com/ieedan/super-review/commit/8cdc25530fa7b23c4a78ca4af5d41b3300a80c2c) Thanks [@ieedan](https://github.com/ieedan)! - pre-release updates

- [#161](https://github.com/ieedan/super-review/pull/161) [`8d3da92`](https://github.com/ieedan/super-review/commit/8d3da9264f4506704a4503d6d42389a1b3425a06) Thanks [@ieedan](https://github.com/ieedan)! - chore: a few fixes

- [#178](https://github.com/ieedan/super-review/pull/178) [`74a067b`](https://github.com/ieedan/super-review/commit/74a067b04eae624c6389955a899258f71e656af2) Thanks [@ieedan](https://github.com/ieedan)! - Don't run a push when there's nothing to push. The Push menu item (and its ⌘P accelerator) is now greyed out unless the branch is ahead of its remote or has no upstream yet, and the push action bails early instead of spinning the header button through "Fetching…/Pushing…" for a no-op.

- [`a3b7a66`](https://github.com/ieedan/super-review/commit/a3b7a66db896fffb9e16ed0b1cd3470d760e98d9) Thanks [@ieedan](https://github.com/ieedan)! - fix: authentication fixes
- Updated dependencies [[`6f617ac`](https://github.com/ieedan/super-review/commit/6f617acd35cb0321e2c0ec5a21ec496cc9bead1a), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`bd918e9`](https://github.com/ieedan/super-review/commit/bd918e9e3b1d12be02f9fd90ce49798e8aef7dfe), [`97e5a74`](https://github.com/ieedan/super-review/commit/97e5a74d04db085bc5f9abb1bf65403ed93404b4), [`8eaf3a8`](https://github.com/ieedan/super-review/commit/8eaf3a881f91ba6bc77e8c2a9501c7905497d442), [`0a1ed73`](https://github.com/ieedan/super-review/commit/0a1ed73179a7be67d022eb109f22d44ecf208340), [`1d1b0b2`](https://github.com/ieedan/super-review/commit/1d1b0b2afcdc6e81c430fa65db71366e627884aa), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`bfc78d7`](https://github.com/ieedan/super-review/commit/bfc78d7a9ff0c3b7b3e76c638088b59c7190d739), [`bfbacbd`](https://github.com/ieedan/super-review/commit/bfbacbd3d6410a69d21c325d02e8ceb7dd83319b), [`daff664`](https://github.com/ieedan/super-review/commit/daff66406c401719ed597bfe4450b5f3abde344a), [`3741ff7`](https://github.com/ieedan/super-review/commit/3741ff78902c19e6d03e0d1a3cb7d9bcf6e607d5), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`8cdc255`](https://github.com/ieedan/super-review/commit/8cdc25530fa7b23c4a78ca4af5d41b3300a80c2c), [`8d3da92`](https://github.com/ieedan/super-review/commit/8d3da9264f4506704a4503d6d42389a1b3425a06), [`74a067b`](https://github.com/ieedan/super-review/commit/74a067b04eae624c6389955a899258f71e656af2), [`a3b7a66`](https://github.com/ieedan/super-review/commit/a3b7a66db896fffb9e16ed0b1cd3470d760e98d9)]:
  - @super-review/core@0.3.0
  - @super-review/ui@0.2.0

## 0.1.0-beta.9

### Minor Changes

- [`1d1b0b2`](https://github.com/ieedan/super-review/commit/1d1b0b2afcdc6e81c430fa65db71366e627884aa) Thanks [@ieedan](https://github.com/ieedan)! - Add harness CLI authentication detection and recovery flow.

  When a commit message generation or changeset run reaches a harness CLI with no active session, the app now detects this upfront (via auth probes that run the CLI's own status commands) and shows a recovery dialog with the exact login command instead of failing mid-run. Each harness is re-checked when Settings opens (so the user sees live state) and when they dismiss the recovery dialog and come back after signing in. The Agents settings now display each CLI's auth state and signed-in identity.

### Patch Changes

- Updated dependencies [[`97e5a74`](https://github.com/ieedan/super-review/commit/97e5a74d04db085bc5f9abb1bf65403ed93404b4), [`1d1b0b2`](https://github.com/ieedan/super-review/commit/1d1b0b2afcdc6e81c430fa65db71366e627884aa)]:
  - @super-review/core@0.3.0-beta.6
  - @super-review/ui@0.2.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- Updated dependencies [[`8eaf3a8`](https://github.com/ieedan/super-review/commit/8eaf3a881f91ba6bc77e8c2a9501c7905497d442)]:
  - @super-review/ui@0.2.0-beta.8

## 0.1.0-beta.7

### Minor Changes

- [#181](https://github.com/ieedan/super-review/pull/181) [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9) Thanks [@ieedan](https://github.com/ieedan)! - feat(changeset): generate changesets via agent CLIs with customizable prompts

- [#181](https://github.com/ieedan/super-review/pull/181) [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9) Thanks [@ieedan](https://github.com/ieedan)! - feat(commit-message): generate commit messages via harness CLIs with streaming and reveal animation

### Patch Changes

- [`daff664`](https://github.com/ieedan/super-review/commit/daff66406c401719ed597bfe4450b5f3abde344a) Thanks [@ieedan](https://github.com/ieedan)! - feat: redesign Updates settings with Apple-style status flow
- Updated dependencies [[`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`daff664`](https://github.com/ieedan/super-review/commit/daff66406c401719ed597bfe4450b5f3abde344a), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9), [`1fc6e75`](https://github.com/ieedan/super-review/commit/1fc6e75b248ee840b68e241779919ee7dc3bdff9)]:
  - @super-review/core@0.3.0-beta.5
  - @super-review/ui@0.2.0-beta.7

## 0.0.1-beta.6

### Patch Changes

- [#177](https://github.com/ieedan/super-review/pull/177) [`6f617ac`](https://github.com/ieedan/super-review/commit/6f617acd35cb0321e2c0ec5a21ec496cc9bead1a) Thanks [@ieedan](https://github.com/ieedan)! - update in app components

- [#178](https://github.com/ieedan/super-review/pull/178) [`74a067b`](https://github.com/ieedan/super-review/commit/74a067b04eae624c6389955a899258f71e656af2) Thanks [@ieedan](https://github.com/ieedan)! - Don't run a push when there's nothing to push. The Push menu item (and its ⌘P accelerator) is now greyed out unless the branch is ahead of its remote or has no upstream yet, and the push action bails early instead of spinning the header button through "Fetching…/Pushing…" for a no-op.
- Updated dependencies [[`6f617ac`](https://github.com/ieedan/super-review/commit/6f617acd35cb0321e2c0ec5a21ec496cc9bead1a), [`74a067b`](https://github.com/ieedan/super-review/commit/74a067b04eae624c6389955a899258f71e656af2)]:
  - @super-review/core@0.2.3-beta.4
  - @super-review/ui@0.1.5-beta.6

## 0.0.1-beta.5

### Patch Changes

- [#175](https://github.com/ieedan/super-review/pull/175) [`0a1ed73`](https://github.com/ieedan/super-review/commit/0a1ed73179a7be67d022eb109f22d44ecf208340) Thanks [@ieedan](https://github.com/ieedan)! - feat(desktop): GitHub Desktop-style Windows title bar menu
- Updated dependencies [[`0a1ed73`](https://github.com/ieedan/super-review/commit/0a1ed73179a7be67d022eb109f22d44ecf208340)]:
  - @super-review/core@0.2.3-beta.3
  - @super-review/ui@0.1.5-beta.5

## 0.0.1-beta.4

### Patch Changes

- [`bfc78d7`](https://github.com/ieedan/super-review/commit/bfc78d7a9ff0c3b7b3e76c638088b59c7190d739) Thanks [@ieedan](https://github.com/ieedan)! - fix: Windows editors and sharp Diff settings preview
- Updated dependencies [[`bfc78d7`](https://github.com/ieedan/super-review/commit/bfc78d7a9ff0c3b7b3e76c638088b59c7190d739)]:
  - @super-review/ui@0.1.5-beta.4

## 0.0.1-beta.3

### Patch Changes

- [`a3b7a66`](https://github.com/ieedan/super-review/commit/a3b7a66db896fffb9e16ed0b1cd3470d760e98d9) Thanks [@ieedan](https://github.com/ieedan)! - fix: authentication fixes
- Updated dependencies [[`bfbacbd`](https://github.com/ieedan/super-review/commit/bfbacbd3d6410a69d21c325d02e8ceb7dd83319b), [`a3b7a66`](https://github.com/ieedan/super-review/commit/a3b7a66db896fffb9e16ed0b1cd3470d760e98d9)]:
  - @super-review/core@0.2.3-beta.2
  - @super-review/ui@0.1.5-beta.3

## 0.0.1-beta.2

### Patch Changes

- [`3741ff7`](https://github.com/ieedan/super-review/commit/3741ff78902c19e6d03e0d1a3cb7d9bcf6e607d5) Thanks [@ieedan](https://github.com/ieedan)! - fix: Windows editors and sharp Diff settings preview
- Updated dependencies [[`3741ff7`](https://github.com/ieedan/super-review/commit/3741ff78902c19e6d03e0d1a3cb7d9bcf6e607d5)]:
  - @super-review/ui@0.1.5-beta.2

## 0.0.1-beta.1

### Patch Changes

- [#161](https://github.com/ieedan/super-review/pull/161) [`8d3da92`](https://github.com/ieedan/super-review/commit/8d3da9264f4506704a4503d6d42389a1b3425a06) Thanks [@ieedan](https://github.com/ieedan)! - chore: a few fixes
- Updated dependencies [[`8d3da92`](https://github.com/ieedan/super-review/commit/8d3da9264f4506704a4503d6d42389a1b3425a06)]:
  - @super-review/core@0.2.3-beta.1
  - @super-review/ui@0.1.5-beta.1

## 0.0.1-beta.0

### Patch Changes

- [#158](https://github.com/ieedan/super-review/pull/158) [`8cdc255`](https://github.com/ieedan/super-review/commit/8cdc25530fa7b23c4a78ca4af5d41b3300a80c2c) Thanks [@ieedan](https://github.com/ieedan)! - pre-release updates
- Updated dependencies [[`8cdc255`](https://github.com/ieedan/super-review/commit/8cdc25530fa7b23c4a78ca4af5d41b3300a80c2c)]:
  - @super-review/core@0.2.3-beta.0
  - @super-review/ui@0.1.5-beta.0
