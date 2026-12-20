# Publish the verified source

The release ZIP is a source snapshot. It contains no Git history, account tokens or remote. If a project repository already exists, work in its original checkout so the event history remains intact. Check for existing work before copying or staging anything. Do not backdate, manufacture or replace history.

1. Extract the project. Copy the contents of FROST_AI_v3.0.0 into the intended working tree. Keep the repository's own .git folder.
2. Review third-party notices, the write-up and demonstration evidence. The supplied route is a public city-to-city example. Never commit a personal trip export, environment file, credentials or ID documents.
3. Test the release in that folder. If a repository genuinely does not yet exist, initialize a new one with `git init -b main` and make an honest current commit. This cannot recover earlier history or establish event eligibility.
4. Use the repository's actual branch and remote. The example below assumes main and an existing origin. For a new empty repository, configure the URL shown by GitHub with `git remote add origin YOUR_REPOSITORY_URL` first.

```sh
python VERIFY.py --full
git status --short
git remote -v
git add README.md CHANGELOG.md CREDITS.md LICENSE VERSION .gitignore .gitattributes
git add src scripts tests data evidence *.py *.md *.txt START_WINDOWS.cmd run_tests.sh
git diff --cached --stat
git diff --cached --check
```

Review staged content before publishing. Resolve conflicts without overwriting existing history. Once ready, use your own account.

```sh
git commit -m "Release FROST AI v3.0.0 with opt-in trip forecasts and verified local Strands tools"
git push -u origin main
```

Use a public repository for judging. A release tag is optional. Review the public README and verify the YouTube and repository links signed out. No push to GitHub, YouTube upload or event submission is performed by the project scripts.
