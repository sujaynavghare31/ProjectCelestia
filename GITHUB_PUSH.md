# Push this update to GitHub (branch `ashutoshupdates`)

1. Open your existing ProjectCelestia **git clone** in VS Code. If you don't have one:
   `git clone https://github.com/<your-account>/<repo>.git C:\Jyotishi`
2. Unzip this release and copy **all its files and folders** over the clone → **Replace**.
   (`node_modules`, `.next`, `.env*` and `.local-data` are not in the zip — keep yours.)
3. Double-click **`push-ashutoshupdates-branch.bat`**. Or, in the VS Code terminal:
   ```
   git checkout -B ashutoshupdates
   git add -A
   git commit -m "Update 8"
   git push -u origin ashutoshupdates
   ```
4. On GitHub, choose **Compare & pull request** to review and merge `ashutoshupdates` into `main`.
   Vercel builds a preview for the branch automatically, and deploys to production when it is merged.

---

# Push this update to GitHub with VS Code

## If you already have the portal repository on your computer
1. In VS Code: **File → Open Folder** → your existing ProjectCelestia folder.
2. **Source Control** (`Ctrl+Shift+G`) → **⋯ → Pull** (get the latest version first).
3. Unzip this update and copy **all its files and folders** over your project folder → **Replace**.
   (Do not copy `node_modules`, `.next` or `.env` files — they are not in the zip.)
4. In the VS Code terminal:
   ```
   git add .
   git commit -m "Vargas & Nadi, varga fixes, asteroids, aspect patterns, essential dignities, local mode"
   git push
   ```
5. Vercel deploys automatically from GitHub. The live site keeps using Clerk + Supabase — local mode is only switched on by `NEXT_PUBLIC_LOCAL_MODE=true`, which the Windows installer writes into `.env.local` (never committed).

## If this is a new repository
1. Unzip, open the folder in VS Code.
2. **Source Control → Publish to GitHub** → choose **private** → keep all files ticked.

## Install on another laptop from GitHub
```
git clone https://github.com/<your-account>/<repo>.git C:\Jyotishi
```
Then double-click `install-windows.bat` in that folder.
