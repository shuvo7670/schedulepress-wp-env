#!/usr/bin/env bash
set -euo pipefail

WP="npx wp-env run cli wp"

echo ""
echo "Creating demo scheduled post content..."
echo ""

# --- Scheduled Post 1 ---
$WP post create \
    --post_type=post \
    --post_title="Test: Scheduled Post - Tomorrow" \
    --post_status=future \
    --post_date="$(date -v+1d '+%Y-%m-%d' 2>/dev/null || date -d '+1 day' '+%Y-%m-%d') 09:00:00" \
    --post_content='<p>This is a test post scheduled for tomorrow via SchedulePress.</p>'
echo "  -> Scheduled post (tomorrow) created"

# --- Scheduled Post 2 ---
$WP post create \
    --post_type=post \
    --post_title="Test: Scheduled Post - Next Week" \
    --post_status=future \
    --post_date="$(date -v+7d '+%Y-%m-%d' 2>/dev/null || date -d '+7 days' '+%Y-%m-%d') 10:00:00" \
    --post_content='<p>This is a test post scheduled for next week via SchedulePress.</p>'
echo "  -> Scheduled post (next week) created"

# --- Draft Post ---
$WP post create \
    --post_type=post \
    --post_title="Test: Draft Post" \
    --post_status=draft \
    --post_content='<p>This is a draft post to be scheduled via SchedulePress.</p>'
echo "  -> Draft post created"

# --- Published Post ---
$WP post create \
    --post_type=post \
    --post_title="Test: Published Post" \
    --post_status=publish \
    --post_content='<p>This is a published post created for SchedulePress testing.</p>'
echo "  -> Published post created"

echo ""
echo "Demo content created successfully!"
echo ""
