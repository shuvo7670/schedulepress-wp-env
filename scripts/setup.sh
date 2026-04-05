#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

echo ""
echo "============================================"
echo "  SchedulePress wp-env Setup"
echo "============================================"
echo ""

# --- Check prerequisites ---
command -v node >/dev/null 2>&1 || { echo "Error: node is not installed."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Error: docker is not installed (required by wp-env)."; exit 1; }

# --- Install node dependencies ---
echo "Installing Node dependencies..."
npm install
npx playwright install chromium

# --- Start wp-env ---
echo ""
echo "Starting wp-env..."
npx wp-env start

# --- Wait a moment for WordPress to be ready ---
echo ""
echo "Waiting for WordPress to be ready..."
sleep 5

WP="npx wp-env run cli wp"

# --- Install WordPress ---
echo ""
echo "Installing WordPress..."
$WP core install \
    --url="http://localhost:8888" \
    --title="SchedulePress Dev" \
    --admin_user=admin \
    --admin_password=password \
    --admin_email=dev@schedulepress.local \
    --skip-email 2>/dev/null || echo "  (WordPress already installed, skipping)"

# --- Configure permalinks ---
echo "Configuring pretty permalinks..."
$WP rewrite structure '/%postname%/' --hard

# --- Activate plugins ---
echo "Activating plugins..."
$WP plugin activate wp-scheduled-posts
$WP plugin activate wp-scheduled-posts-pro 2>/dev/null && echo "  wp-scheduled-posts-pro activated." || echo "  (wp-scheduled-posts-pro not found, skipping)"

echo ""
echo "============================================"
echo "  SchedulePress Dev Environment Ready!"
echo "============================================"
echo ""
echo "  WordPress:   http://localhost:8888"
echo "  WP Admin:    http://localhost:8888/wp-admin"
echo ""
echo "  Admin Login: admin / password"
echo ""
echo "  Run tests:   make test"
echo "  Seed data:   make seed"
echo ""
