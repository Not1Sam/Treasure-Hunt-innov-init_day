#!/usr/bin/env bash
set -euo pipefail

# Setup script for the `dev` VM (Ubuntu/Debian)
# Run on `dev` VM after SSH is reachable:
#   curl -fsSL https://dokploy.com/install.sh | sh
# OR run this script to bootstrap Docker + repo + Docker Compose stack.

echo "==> Checking Docker..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
  sudo usermod -aG docker "$USER"
fi

echo "==> Checking Dokploy (if you want Web UI + GitHub Auto-Deploy CI/CD)..."
echo "To install Dokploy (recommended), run:"
echo "  curl -sSL https://dokploy.com/install.sh | sh"
echo "Then open http://192.168.11.110:3000 to connect your GitHub repo."
echo ""
echo "==> Or to run directly with Docker Compose on this VM:"
echo "  1. git clone https://github.com/Not1Sam/Treasure-Hunt-innov-init_day.git"
echo "  2. cd Treasure-Hunt-innov-init_day"
echo "  3. cp .env.example .env  # and fill secrets; set APP_PORT=3001 if Dokploy uses 3000"
echo "  4. docker compose up -d --build"
