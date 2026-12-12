#!/bin/sh
# Installs a hook that appends the AI co-author trailer to every commit message.
# Skip it for a commit where you used no AI:  NO_AI=1 git commit -m "..."
# Run from the repo root:  sh scripts/install-git-hooks.sh
cat > .git/hooks/prepare-commit-msg <<'HOOK'
#!/bin/sh
[ -n "$NO_AI" ] && exit 0
grep -q "^Co-authored-by:" "$1" || printf '\n\nCo-authored-by: Claude <noreply@anthropic.com>\n' >> "$1"
HOOK
chmod +x .git/hooks/prepare-commit-msg
echo "prepare-commit-msg hook installed"
