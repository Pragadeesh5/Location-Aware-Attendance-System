# Two-person GitHub workflow

Run these commands from the extracted project root. Install Git and GitHub CLI first.

## Create the repository

```bash
git init -b main
git add .
git status
git commit -m "chore: initialize attendance monorepo"
gh auth login
gh repo create location-aware-attendance --private --source=. --remote=origin --push
```

Before the initial commit, check that `.env` and `node_modules` are ignored. The included `.gitignore` excludes them. Keep `.env.example` tracked.

Add your teammate using the repository Settings → Collaborators → Add people, or run the following command after replacing OWNER and TEAMMATE with GitHub usernames:

```bash
gh api --method PUT repos/OWNER/location-aware-attendance/collaborators/TEAMMATE -f permission=push
```

The teammate must accept the invitation.

## Person A

Own server code and backend deployment configuration.

```bash
git switch -c feature/backend-attendance
# Make backend changes and run server tests.
git add server docs/API.md
git commit -m "feat(server): implement attendance checks and reminders"
git push -u origin feature/backend-attendance
gh pr create --base main --head feature/backend-attendance --title "Implement backend attendance" --body "Adds authentication, server geofence checks, reporting and reminder jobs. Includes backend verification."
```

## Person B

Clone through GitHub and own client code.

```bash
git clone https://github.com/OWNER/location-aware-attendance.git
cd location-aware-attendance
git switch -c feature/frontend-dashboard
# Make frontend changes using the shared API contract and fixtures.
git add client
git commit -m "feat(client): implement student check-in and admin dashboard"
git push -u origin feature/frontend-dashboard
gh pr create --base main --head feature/frontend-dashboard --title "Implement attendance frontend" --body "Adds student check-in, admin session management, attendance charts and reminder progress."
```

Use `feat(scope): description`, `fix(scope): description`, `test(scope): description`, `docs: description`, and `chore: description`. Keep commits focused. Update docs/API.md before introducing a breaking contract change.

## Review and merge

Each person reviews the other's PR. Replace PR_NUMBER with the actual number.

```bash
gh pr checkout PR_NUMBER
gh pr diff PR_NUMBER
# Run the checks relevant to the change.
gh pr review PR_NUMBER --approve
gh pr merge PR_NUMBER --squash --delete-branch
git switch main
git pull --ff-only origin main
```

Enable branch protection for main and require pull request review and passing CI. Do not merge a failing integration build.

## Resolve a merge conflict

Commit or stash your current edits first.

```bash
git fetch origin
git switch feature/frontend-dashboard
git merge origin/main
git status
```

Open the conflicted file. Resolve the sections between `<<<<<<<`, `=======`, and `>>>>>>>`, keeping the intended behavior from both changes. Remove the marker lines.

```bash
git add client/src/App.jsx
git commit -m "fix(client): resolve main integration conflict"
git push
```

Use the actual conflicted filenames in git add. Run tests/build before pushing. To abandon an unfinished merge and return to the prior state:

```bash
git merge --abort
```

Share changes through commits and GitHub pull requests. Keep secrets in each developer's own environment files.
