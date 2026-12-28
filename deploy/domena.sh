#!/usr/bin/env bash
# Podpina domenę gry do nginx proxy managera: certyfikat, wpis w nginx i odnawianie. Można uruchamiać wielokrotnie.
#   ssh debian@57.131.192.5 'bash -s' < deploy/domena.sh
# Wpis jest osobnym plikiem obok tych z panelu, więc w panelu go nie widać. Nie dodawaj tam tej samej domeny drugi raz.
set -euo pipefail

DOMENA=rogatki.apkeo.pl
PROXY=nginx-proxy-manager
CERTBOT='--config /etc/letsencrypt.ini --work-dir /tmp/letsencrypt-lib --logs-dir /tmp/letsencrypt-log --cert-name rogatki'
PLIK=/opt/npm/data/nginx/proxy_host/rogatki.conf

docker exec "$PROXY" sh -c "certbot certonly $CERTBOT --authenticator webroot --preferred-challenges http --keep-until-expiring --domains $DOMENA"

sudo tee "$PLIK" > /dev/null <<KONIEC
# Rogatki. Plik tworzy deploy/domena.sh z repozytorium pieczorx/rogatki.
server {
  set \$forward_scheme http;
  set \$server "rogatki";
  set \$port 4700;

  listen 80;
  listen [::]:80;
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on;
  server_name $DOMENA;

  include conf.d/include/letsencrypt-acme-challenge.conf;
  include conf.d/include/ssl-cache.conf;
  include conf.d/include/ssl-ciphers.conf;
  ssl_certificate /etc/letsencrypt/live/rogatki/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/rogatki/privkey.pem;

  set \$trust_forwarded_proto "F";
  include conf.d/include/force-ssl.conf;

  access_log /data/logs/rogatki_access.log proxy;
  error_log /data/logs/rogatki_error.log warn;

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
  sudo rm "$PLIK"
  echo 'nginx odrzucił wpis, usunąłem go' >&2
  exit 1
fi
docker exec "$PROXY" nginx -s reload

# Panel odnawia tylko certyfikaty, które sam wystawił
sudo tee /etc/systemd/system/rogatki-certyfikat.service > /dev/null <<KONIEC
[Unit]
Description=Odnowienie certyfikatu $DOMENA
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/docker exec $PROXY sh -c 'certbot renew $CERTBOT --quiet --no-random-sleep-on-renew --deploy-hook "nginx -s reload"'
KONIEC
sudo tee /etc/systemd/system/rogatki-certyfikat.timer > /dev/null <<'KONIEC'
[Unit]
Description=Codzienne sprawdzenie certyfikatu Rogatek

[Timer]
OnCalendar=*-*-* 03:20
RandomizedDelaySec=1h
Persistent=true

[Install]
WantedBy=timers.target
KONIEC
sudo systemctl daemon-reload
sudo systemctl enable --now rogatki-certyfikat.timer
echo "Gotowe: https://$DOMENA"