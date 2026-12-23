# Updates /srv/system to the Arabic + abnoub build. Keeps the data volume, makes a copy first, rolls back if unhealthy.
set -euo pipefail
trap "echo STOPPED at line \$LINENO" ERR
REF=4fc4a10660e2092531473636da09ee3429c47821
cd /srv/system
cp -a compose.yml compose.before-abnoub.yml
sed -i "s|build: https://github.com/.*|build: https://github.com/alvioraagency-design/gohyperlevel.git#$REF|; s|image: system-hyperlevel:.*|image: system-hyperlevel:1.0.82-abnoub|" compose.yml
echo "Building, this takes several minutes (the system stays online)"
docker compose build -q || { cp -a compose.before-abnoub.yml compose.yml; echo "STOPPED: build failed, nothing changed"; exit 1; }
install -d -m 700 backup
docker compose stop
docker run --rm --user 0 --network none --entrypoint tar -v system_data:/data:ro -v /srv/system/backup:/b system-hyperlevel:1.0.82 czf /b/data-before-abnoub.tgz -C /data . || { cp -a compose.before-abnoub.yml compose.yml; docker compose up -d; echo "STOPPED: backup failed, old version restarted"; exit 1; }
docker compose up -d
ok=0
for i in $(seq 1 60); do curl -fs http://127.0.0.1:4700/healthz >/dev/null && { ok=1; break; }; sleep 3; done
if [ $ok = 0 ]; then
  docker compose logs --tail 30
  cp -a compose.before-abnoub.yml compose.yml; docker compose up -d
  echo "STOPPED: new version did not start, old one restored"; exit 1
fi
ls -lh backup
for u in https://system.abnoubmarketer.com/healthz https://abnoubmarketer.com/ https://n8n.abnoubmarketer.com/healthz; do echo "$u $(curl -s -o /dev/null -w "%{http_code}" $u || true)"; done
echo ALL DONE
