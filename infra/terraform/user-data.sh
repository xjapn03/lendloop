#!/bin/bash
# Lightsail prepends its own bootstrap lines to user_data, so a #cloud-config
# document is never the first line and is executed as a shell script. Keep this
# as a plain, idempotent shell script instead.
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

apt-get update -y
apt-get install -y curl ca-certificates git ufw fail2ban unattended-upgrades

install -d -m 0755 /etc/docker
cat > /etc/docker/daemon.json <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
EOF

cat > /etc/sysctl.d/99-lendloop.conf <<'EOF'
vm.swappiness=10
vm.overcommit_memory=1
EOF

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

usermod -aG docker ubuntu
systemctl enable --now docker
systemctl enable --now fail2ban

install -d -o ubuntu -g ubuntu /opt/lendloop

if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

sysctl --system >/dev/null
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
systemctl restart docker
