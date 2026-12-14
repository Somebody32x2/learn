#!/usr/bin/env bash
# Daily narration run, from cron on the Pi after the Gemini free tier resets (03:00 US Eastern):
# records what is ready (missing Fish clips, at most $FISH_CLIPS a night, then up to $GEMINI_REQUESTS Gemini requests),
# commits the courses' audio/ here, copies the public courses' audio/ to the hub repo, runs its tests, and commits and
# pushes both. The Fish cap spreads a large backlog over a few nights (free tier, fair use); a lecture switches to
# Fish only once all of its clips are made.
#
#   lectern/tts/daily.sh          LECTERN (this repo) and LEARN_HUB (the public hub repo) default to ~/Coding/…
#
# Only audio/ folders are published; code and lectures still go out with a full publish (README.md, "Publishing").
# Private courses (voices.mjs `private`: systems-lectures, physics2) are committed here only: never copied to the hub
# (whose physics2/ is the old site, with audio of its own; gen.mjs reads its recordings from $LEARN_HUB to reuse them).
set -euo pipefail
LECTERN=${LECTERN:-$HOME/Coding/learn-lectern}
HUB=${LEARN_HUB:-$HOME/Coding/learn}
GEMINI=${GEMINI_REQUESTS:-9}
FISH=${FISH_CLIPS:-1000}
day=$(date +%F)
status=0

# Bring the repo up to date, replaying commits made here by hand (a fix not pushed yet) on top of origin: a
# fast-forward-only pull refuses as soon as both sides have commits, which would stop every night after it.
sync() {
  git pull --rebase --autostash --quiet || { git rebase --abort 2>/dev/null; echo "$day: $(pwd): local commits do not rebase onto origin; fix by hand"; exit 1; }
}

cd "$LECTERN"
sync
LEARN_HUB="$HUB" node lectern/tts/gen.mjs --gemini "$GEMINI" --max "$FISH" || status=$? # keep and publish what was made even if a request failed

# "+slug" public, "-slug" private, from voices.mjs
mapfile -t courses < <(node --input-type=module -e "const { COURSES } = await import('./lectern/tts/voices.mjs'); for (const [s, c] of Object.entries(COURSES)) console.log((c.private ? '-' : '+') + s)")
mine=()
public=()
for c in "${courses[@]}"; do
  s=${c:1}
  [ -d "$s/audio" ] || continue
  mine+=("$s/audio")
  [ "${c:0:1}" = + ] && public+=("$s")
done
git add -A -- "${mine[@]}"
git diff --cached --quiet || git commit --quiet -m "Narration: daily recording ($day)"
sync # the run takes an hour or more; others may have pushed meanwhile
git push --quiet # also what was committed here by hand since the last run (a re-cut, say)

cd "$HUB"
sync
for s in "${public[@]}"; do rsync -a --delete "$LECTERN/$s/audio/" "$HUB/$s/audio/"; done
git add -A -- "${public[@]/%//audio}"
if git diff --cached --quiet; then
  echo "$day: nothing new"
  exit "$status"
fi
npm test --silent > "$HOME/.cache/narration-daily-test.log" 2>&1 || { tail -40 "$HOME/.cache/narration-daily-test.log"; exit 1; }
git commit --quiet -m "Narration: daily recording ($day)"
sync
git push --quiet
echo "$day: published"
exit "$status"
