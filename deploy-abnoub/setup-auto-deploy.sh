#!/usr/bin/env bash
# One-time: turns on automatic CRM deploys from the "production" branch. Safe to run again.
# Usage: sudo bash setup-auto-deploy.sh <commit of this script> <commit live now>
# Needs no key: the fork is public and the server only reads it. Nothing is deployed by this script.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo"; exit 1; }
PIN=${1:?commit of this script}; LIVE=${2:?commit live now}
RAW=https://raw.githubusercontent.com/alvioraagency-design/gohyperlevel/$PIN/deploy-abnoub
cd /srv/system
grep -q "gohyperlevel.git#${LIVE:0:7}" compose.yml || { echo "STOPPED: live commit is not ${LIVE:0:7}, nothing changed"; grep build: compose.yml; exit 1; }
command -v git >/dev/null || apt-get install -y git
curl -fsSL "$RAW/update-ref.sh" -o /usr/local/sbin/system-update-ref
curl -fsSL "$RAW/auto-deploy.sh" -o /usr/local/sbin/system-auto-deploy
chmod 755 /usr/local/sbin/system-update-ref /usr/local/sbin/system-auto-deploy
# What runs now counts as deployed, so turning this on changes nothing live.
[ -s deployed-ref ] || echo "$LIVE" > deployed-ref
cat > /etc/systemd/system/system-auto-deploy.service <<'U'
[Unit]
Description=Deploy the CRM (system.abnoubmarketer.com) from GitHub branch production
After=network-online.target docker.service
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/system-auto-deploy
TimeoutStartSec=60min
StandardOutput=append:/var/log/system-auto-deploy.log
StandardError=append:/var/log/system-auto-deploy.log
U
cat > /etc/systemd/system/system-auto-deploy.timer <<'U'
[Unit]
Description=Check GitHub for CRM updates every 5 minutes
[Timer]
OnBootSec=3min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
U
systemctl daemon-reload
systemctl enable --now system-auto-deploy.timer
systemctl start system-auto-deploy.service
tail -n 3 /var/log/system-auto-deploy.log 2>/dev/null || true
echo "Live: $(cat deployed-ref)"
systemctl list-timers system-auto-deploy.timer --no-pager | head -3
echo ALL DONE
