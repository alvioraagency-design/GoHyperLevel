#!/usr/bin/env bash
# Runs every 5 minutes as root (systemd timer "system-auto-deploy").
# Deploys the CRM in /srv/system when the "production" branch of the fork moves.
# It touches only /srv/system: the website and n8n are separate projects and are never restarted.
# A failed build or start keeps the old version live (system-update-ref rolls back) and is not retried
# until production moves again.
set -euo pipefail
REPO=https://github.com/alvioraagency-design/gohyperlevel.git
BRANCH=production
DIR=/srv/system
STATE=$DIR/deployed-ref
FAILED=$DIR/failed-ref
exec 9>/run/system-auto-deploy.lock
flock -n 9 || exit 0
new=$(git ls-remote "$REPO" "refs/heads/$BRANCH" | cut -f1)
case "$new" in [0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]*) ;; *) echo "$(date -Is) branch $BRANCH not found"; exit 0;; esac
[ "$new" = "$(cat "$STATE" 2>/dev/null || true)" ] && exit 0
[ "$new" = "$(cat "$FAILED" 2>/dev/null || true)" ] && exit 0
echo "$(date -Is) deploying $new"
if /usr/local/sbin/system-update-ref "$new" "auto-${new:0:7}"; then
  echo "$new" > "$STATE"; rm -f "$FAILED"
  echo "$(date -Is) live: $new"
else
  echo "$new" > "$FAILED"
  echo "$(date -Is) FAILED: $new, the old version stays live"
  exit 1
fi
