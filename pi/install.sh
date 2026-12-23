#!/bin/bash
# Installs (or updates) the Nina's Magic Printer home print server on a Raspberry Pi.
# Run on the Pi:
#   curl -fsSL https://YOURNAME.github.io/little-printer/pi/install.sh | sudo bash -s https://YOURNAME.github.io/little-printer
set -e
BASE="${1%/}"
if [ -z "$BASE" ]; then echo "Usage: ... | sudo bash -s https://YOURNAME.github.io/little-printer"; exit 1; fi
DIR=/opt/little-printer
echo "Installing from $BASE"
mkdir -p "$DIR/www"
curl -fsSL "$BASE/pi/server.py" -o "$DIR/server.py"
curl -fsSL "$BASE/index.html"   -o "$DIR/www/index.html"
modprobe usblp 2>/dev/null || true
grep -qx usblp /etc/modules 2>/dev/null || echo usblp >> /etc/modules
cat > /etc/systemd/system/little-printer.service <<UNIT
[Unit]
Description=Nina's Magic Printer home print server
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 $DIR/server.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now little-printer.service
systemctl restart little-printer.service
sleep 1
if ls /dev/usb/lp* >/dev/null 2>&1; then P="printer found"; else P="printer NOT found yet (check the USB cable)"; fi
echo
echo "Done! Open  http://$(hostname).local  on Nina's device.  ($P)"
