#!/usr/bin/env bash
# Podpina domeny gry do nginx proxy managera: certyfikat, wpis w nginx i odnawianie. Można uruchamiać wielokrotnie.
#   ssh debian@57.131.192.5 'bash -s' < deploy/domena.sh
# Wpis jest osobnym plikiem obok tych z panelu, więc w panelu go nie widać. Nie dodawaj tam tej samej domeny drugi raz.
set -euo pipefail

# www.wykolejka.pl przekierowuje reguła w Cloudflare i tu nie zagląda
DOMENA=wykolejka.pl
# Pod starym adresem gra tylko oddaje postacie nowemu (src/server/przenosiny.ts), więc on też musi mieć certyfikat
DOMENY="$DOMENA rogatki.apkeo.pl"
PROXY=nginx-proxy-manager
CERTBOT='--config /etc/letsencrypt.ini --work-dir /tmp/letsencrypt-lib --logs-dir /tmp/letsencrypt-log --cert-name wykolejka'
WPISY=/opt/npm/data/nginx/proxy_host
PLIK=$WPISY/wykolejka.conf

# Przed pierwszym wdrożeniem pod nową nazwą gra stoi jeszcze w starym kontenerze
if docker ps -a --format '{{.Names}}' | grep -qx wykolejka; then KONTENER=wykolejka; else KONTENER=rogatki; fi

docker exec "$PROXY" sh -c "certbot certonly $CERTBOT --authenticator webroot --preferred-challenges http --keep-until-expiring --expand --non-interactive --domains ${DOMENY// /,}" < /dev/null

KOPIA=$(mktemp -d)
sudo cp -p "$PLIK" "$WPISY/rogatki.conf" "$KOPIA/" 2> /dev/null || true
# Stary wpis zajmuje ten sam adres, a nowy ma je wszystkie
sudo rm -f "$WPISY/rogatki.conf"
sudo tee "$PLIK" > /dev/null <<KONIEC
# Wykolejka. Plik tworzy deploy/domena.sh z repozytorium gry.
server {
  set \$forward_scheme http;
  set \$server "$KONTENER";
  set \$port 4700;

  listen 80;
  listen [::]:80;
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on;
  server_name $DOMENY;

  include conf.d/include/letsencrypt-acme-challenge.conf;
  include conf.d/include/ssl-cache.conf;
  include conf.d/include/ssl-ciphers.conf;
  ssl_certificate /etc/letsencrypt/live/wykolejka/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/wykolejka/privkey.pem;

  set \$trust_forwarded_proto "F";
  include conf.d/include/force-ssl.conf;

  access_log /data/logs/wykolejka_access.log proxy;
  error_log /data/logs/wykolejka_error.log warn;

  location / {
    proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection \$http_connection;
    include conf.d/include/proxy.conf;
  }
}
KONIEC

# Zły wpis zatrzymałby także inne strony, więc najpierw sprawdzenie
if ! docker exec "$PROXY" nginx -t; then
  sudo rm -f "$PLIK"
  sudo cp -p "$KOPIA"/*.conf "$WPISY/" 2> /dev/null || true
  echo 'nginx odrzucił wpis, wróciło to, co było' >&2
  exit 1
fi
docker exec "$PROXY" nginx -s reload

# Panel odnawia tylko certyfikaty, które sam wystawił
sudo tee /etc/systemd/system/wykolejka-certyfikat.service > /dev/null <<KONIEC
[Unit]
Description=Odnowienie certyfikatu $DOMENA
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/docker exec $PROXY sh -c 'certbot renew $CERTBOT --quiet --no-random-sleep-on-renew --deploy-hook "nginx -s reload"'
KONIEC
sudo tee /etc/systemd/system/wykolejka-certyfikat.timer > /dev/null <<'KONIEC'
[Unit]
Description=Codzienne sprawdzenie certyfikatu Wykolejki

[Timer]
OnCalendar=*-*-* 03:20
RandomizedDelaySec=1h
Persistent=true

[Install]
WantedBy=timers.target
KONIEC
# Stary certyfikat nie jest już nikomu potrzebny i nie ma czego odnawiać
if [ -e /etc/systemd/system/rogatki-certyfikat.timer ]; then
  sudo systemctl disable --now rogatki-certyfikat.timer
  sudo rm -f /etc/systemd/system/rogatki-certyfikat.timer /etc/systemd/system/rogatki-certyfikat.service
fi
sudo systemctl daemon-reload
sudo systemctl enable --now wykolejka-certyfikat.timer
echo "Gotowe: https://$DOMENA (kontener $KONTENER)"
