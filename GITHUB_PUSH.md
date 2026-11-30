# Push this version to a GitHub branch

**Repository:** https://github.com/sujaynavghare31/ProjectCelestia

> Important: the project files (app, components, lib, package.json …) must sit directly in your git clone, never inside a sub-folder that has its own `.git`. Otherwise GitHub receives only a link and the branch looks empty (404).

## First time on this computer

```bat
git clone https://github.com/sujaynavghare31/ProjectCelestia.git C:\JyotishiGit
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Every release

1. Unzip the release. Open its `ProjectCelestia-main` folder, select everything **inside** it (Ctrl+A), copy, and paste **into** `C:\JyotishiGit`. Choose **Replace**.
2. Double-click **`push-branch.bat`** in `C:\JyotishiGit`.
   - Type a branch name, or press Enter for `ashutoshupdates`.
   - It checks the folder, shows the files to be committed, asks you to confirm, then pushes.
3. **Or** use the Command Prompt:
   ```bat
   cd C:\JyotishiGit
   git fetch origin
   git checkout -B ashutoshupdates
   git add -A
   git status
   git commit -m "Update 12: SEO pages, Help and tutorials"
   git push --force-with-lease -u origin ashutoshupdates
   ```
   `git status` must list files like `app/(app)/help/page.tsx` and `components/home/help-center.tsx`, not a single `ProjectCelestia` entry.
4. Check https://github.com/sujaynavghare31/ProjectCelestia/tree/ashutoshupdates. The top level must show `app`, `components`, `lib`, `public`, `package.json` and `README.md`.
5. Click **Compare & pull request**, review, and merge into `main`. Vercel builds a preview first and deploys production after the merge.

## If the push is refused

- **403 / Permission denied:** the repository owner must add your GitHub account under Settings → Collaborators (accept the email invite), or fork the repository and push to your fork.
- **Stale info / rejected:** someone pushed to the same branch. Run `git pull --rebase origin <branch>` and push again.
