# One-time host setup so customer domains (funnels, client logins, help centers) of the CRM at /srv/system get HTTPS.
# Usage (as root): bash setup-custom-domains.sh <commit-of-this-file>
#
# Finds what serves port 443 on this host and adds one thing to it, nothing else:
#   - Caddy:  certificates on demand, but only for domains the CRM knows (http://127.0.0.1:4700/api/tls/ask),
#             plus a catch-all site that proxies unknown hosts to the CRM. Existing sites stay first and untouched.
#   - nginx:  the CRM's domain agent as a systemd service (files named crm-dom-* only, certbot per domain), and the
#             shared token for the CRM in /srv/system/compose.override.yml.
# Anything else: prints what it found and changes nothing.
# Before: copies of every file it touches. After: abnoubmarketer.com, n8n and the CRM must answer, else everything is restored.
set -euo pipefail
REF=${1:?commit}
NOW=$(date +%Y%m%d-%H%M%S)
IP=62.171.149.190
APP=http://127.0.0.1:4700
check_all() {
  local bad=0
  for u in https://system.abnoubmarketer.com/healthz https://abnoubmarketer.com/ https://n8n.abnoubmarketer.com/healthz; do
    c=$(curl -s -o /dev/null -m 20 -w "%{http_code}" "$u" || true)
    echo "$u $c"
    case "$c" in 2*|3*) ;; *) bad=1 ;; esac
  done
  return $bad
}
echo "== before"
check_all || { echo "STOPPED: something is already down before any change, nothing touched"; exit 1; }
curl -fs "$APP/healthz" >/dev/null || { echo "STOPPED: CRM not on $APP"; exit 1; }

OWNER=$(ss -ltnpH 'sport = :443' 2>/dev/null | grep -o 'users:(("[^"]*' | head -1 | sed 's/users:(("//')
echo "Port 443 is served by: ${OWNER:-unknown}"

if [ "$OWNER" = "caddy" ] && [ -f /etc/caddy/Caddyfile ]; then
  CF=/etc/caddy/Caddyfile
  if grep -q "crm-custom-domains" "$CF"; then echo "Already set up (Caddy)"; check_all; echo ALL DONE; exit 0; fi
  cp -a "$CF" "$CF.before-crm-domains-$NOW"
  TMP=$(mktemp)
  # Global options must be the first block: add on_demand_tls into an existing one, else start the file with one.
  if awk 'NF && $1 !~ /^#/ {print; exit}' "$CF" | grep -qE '^\{\s*$'; then
    awk 'BEGIN{done=0} { print } !done && /^\{[[:space:]]*$/ { print "\t# crm-custom-domains: certificates only for domains the CRM knows"; print "\ton_demand_tls {"; print "\t\task http://127.0.0.1:4700/api/tls/ask"; print "\t}"; done=1 }' "$CF" > "$TMP"
  else
    { printf '{\n\t# crm-custom-domains: certificates only for domains the CRM knows\n\ton_demand_tls {\n\t\task http://127.0.0.1:4700/api/tls/ask\n\t}\n}\n\n'; cat "$CF"; } > "$TMP"
  fi
  printf '\n# crm-custom-domains: every other host name is a customer domain of the CRM (Einstellungen -> Domains)\nhttps:// {\n\ttls {\n\t\ton_demand\n\t}\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:4700\n}\n' >> "$TMP"
  if ! caddy validate --config "$TMP" --adapter caddyfile >/tmp/caddy-validate.log 2>&1; then
    tail -5 /tmp/caddy-validate.log; rm -f "$TMP"; echo "STOPPED: new Caddy config invalid, nothing changed"; exit 1
  fi
  install -m 644 "$TMP" "$CF"; rm -f "$TMP"
  systemctl reload caddy
  sleep 3
  echo "== after"
  if ! check_all; then
    cp -a "$CF.before-crm-domains-$NOW" "$CF"; systemctl reload caddy; sleep 3; check_all || true
    echo "STOPPED: a site did not answer after the change, old Caddy config restored"; exit 1
  fi
  echo "Caddy: on-demand certificates for CRM domains on. Backup: $CF.before-crm-domains-$NOW"
  echo ALL DONE
  exit 0
fi

if [ "$OWNER" = "nginx" ] && [ -d /etc/nginx/sites-enabled ]; then
  command -v certbot >/dev/null && certbot plugins 2>/dev/null | grep -q nginx || { echo "STOPPED: certbot with the nginx plugin is missing (apt install certbot python3-certbot-nginx), nothing changed"; exit 1; }
  install -d -m 755 /opt/crm-domain-agent
  curl -fsSL "https://raw.githubusercontent.com/alvioraagency-design/gohyperlevel/$REF/deploy/examples/nginx-domain-agent/domain-agent.py" -o /opt/crm-domain-agent/domain-agent.py
  if [ ! -f /etc/crm-domain-agent.env ]; then
    TOKEN=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
    umask 077; printf 'PGHL_AGENT_TOKEN=%s\nPGHL_SERVER_IP=%s\nPGHL_APP_URL=%s\nPGHL_AGENT_PREFIX=crm-dom-\n' "$TOKEN" "$IP" "$APP" > /etc/crm-domain-agent.env
  fi
  TOKEN=$(sed -n 's/^PGHL_AGENT_TOKEN=//p' /etc/crm-domain-agent.env)
  cd /srv/system
  SVC=$(docker compose config --services | head -1)
  [ -f compose.override.yml ] && cp -a compose.override.yml "compose.override.yml.before-crm-domains-$NOW" && { echo "STOPPED: compose.override.yml exists already, merge by hand"; exit 1; }
  printf 'services:\n  %s:\n    environment:\n      PGHL_AGENT_TOKEN: "%s"\n      PGHL_SERVER_IP: "%s"\n' "$SVC" "$TOKEN" "$IP" > compose.override.yml
  chmod 600 compose.override.yml
  docker compose up -d
  ok=0; for i in $(seq 1 60); do curl -fs "$APP/healthz" >/dev/null && { ok=1; break; }; sleep 3; done
  [ $ok = 1 ] || { rm -f compose.override.yml; docker compose up -d; echo "STOPPED: CRM did not start with the token, removed again"; exit 1; }
  cat > /etc/systemd/system/crm-domain-agent.service <<UNIT
[Unit]
Description=CRM custom domains (nginx + certbot)
After=network-online.target nginx.service
[Service]
EnvironmentFile=/etc/crm-domain-agent.env
ExecStart=/usr/bin/python3 /opt/crm-domain-agent/domain-agent.py
Restart=always
RestartSec=30
[Install]
WantedBy=multi-user.target
UNIT
  systemctl daemon-reload
  systemctl enable --now crm-domain-agent
  sleep 5
  echo "== after"
  if ! check_all; then systemctl disable --now crm-domain-agent; rm -f /etc/nginx/sites-enabled/crm-dom-*; nginx -s reload || true; echo "STOPPED: a site did not answer, agent stopped"; exit 1; fi
  systemctl --no-pager status crm-domain-agent | head -5
  echo ALL DONE
  exit 0
fi

echo "Found: ${OWNER:-nothing} on 443. Details:"
ss -ltnpH 'sport = :443' || true
docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' 2>/dev/null | grep -E ':443->|:80->' || true
echo "STOPPED: no Caddy or nginx on this host, nothing changed"
exit 1
