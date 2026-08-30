---
name: prepare-commit-changes
description: Use when selectively staging user-approved files or diff hunks for a commit without interactive Git prompts or disturbing existing staged changes.
---

# Prepare Commit Changes

Prepare a selective staging set with stock, non-interactive Git commands. Preserve
the working tree and anything already staged.

## Workflow

1. Inspect both index states:

   ```bash
   git status --short
   git diff --no-ext-diff --
   git diff --cached --no-ext-diff --
   ```

2. Present unstaged hunks using their file path and exact `@@` header. Show the
   already staged diff separately so the user can distinguish it from selectable
   unstaged work.

3. Obtain an explicit selection. In non-interactive execution, use only selections
   already stated by the user; otherwise stop before staging.

4. For a whole selected file, stage it directly:

   ```bash
   git add -- path/to/file
   ```

5. For selected hunks, generate a patch from the current index-to-working-tree
   diff, then keep only the approved hunk blocks. Preserve each selected file's
   `diff --git`, `index`, `---`, and `+++` headers:

   ```bash
   patch_file=".opencode-selected-hunks.patch"
   test ! -e "$patch_file"
   git diff --no-ext-diff --binary -- path/to/file > "$patch_file"
   ```

   Edit `$patch_file` with the available file-editing tool so it contains only
   approved `@@` blocks. A selected hunk includes its `@@` line and all following
   context/addition/deletion lines up to the next hunk or file header. Delete the
   patch file instead of applying it if its scope cannot be verified.

6. Check and stage the patch against the index without changing the working tree:

   ```bash
   git apply --check --cached "$patch_file"
   git apply --cached "$patch_file"
   rm -- "$patch_file"
   ```

7. Verify the result:

   ```bash
   git diff --cached --no-ext-diff --
   git diff --no-ext-diff --
   git status --short
   ```

   Confirm that only approved hunks moved into the cached diff and that
   pre-existing staged changes remain present.

## Guardrails

- Stage only files or hunks the user explicitly selects.
- Never use `git add -p`, `git reset`, `git checkout`, or another interactive or
  destructive command as a shortcut.
- Never overwrite an existing patch file. If `.opencode-selected-hunks.patch`
  exists, choose another explicit repository-local filename and report it.
- Never edit the working files to manufacture a staging state.
- Do not use `git diff HEAD` to build the patch: it includes pre-existing staged
  changes. Build from plain `git diff`, which represents only unstaged changes.
- Treat binary diffs, renames, mode changes, and new/deleted files as whole-file
  selections unless the generated patch can be reviewed and applied atomically.
- If `git apply --check --cached` fails, stage nothing from that patch. Re-read
  the current diff and regenerate it rather than forcing application.
- Remove the exact patch file after success or failure; do not leave staging
  artifacts in the repository.
