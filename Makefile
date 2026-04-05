.PHONY: help setup start stop destroy logs shell wp test test-headed test-ui seed

WP_ENV   = npx wp-env
WP_CLI   = $(WP_ENV) run cli wp
PLAYWRIGHT = npx playwright

# ============================================================================
# HELP
# ============================================================================

help: ## Show available commands
	@echo ""
	@echo "SchedulePress wp-env Development Environment"
	@echo "============================================"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}'
	@echo ""

# ============================================================================
# ENVIRONMENT
# ============================================================================

setup: ## First-time setup: start wp-env, activate plugins, configure WP
	@bash scripts/setup.sh

start: ## Start the wp-env environment
	$(WP_ENV) start

stop: ## Stop the wp-env environment
	$(WP_ENV) stop

destroy: ## Destroy the wp-env environment (removes all data)
	@echo "This will delete all WordPress data. Are you sure? [y/N]" && read ans && [ $${ans:-N} = y ]
	$(WP_ENV) destroy

logs: ## Tail wp-env logs
	$(WP_ENV) logs

# ============================================================================
# WORDPRESS CLI
# ============================================================================

shell: ## Open shell in the WordPress container
	$(WP_ENV) run cli bash

wp: ## Run WP-CLI command (e.g., make wp CMD="plugin list")
	$(WP_CLI) $(CMD)

wp-reset: ## Reinstall WordPress and reactivate plugins
	$(WP_CLI) db reset --yes
	$(WP_CLI) core install \
		--url="http://localhost:8888" \
		--title="SchedulePress Dev" \
		--admin_user=admin \
		--admin_password=password \
		--admin_email=dev@schedulepress.local \
		--skip-email
	$(WP_CLI) rewrite structure '/%postname%/' --hard
	$(WP_CLI) plugin activate wp-scheduled-posts
	$(WP_CLI) plugin activate wp-scheduled-posts-pro

# ============================================================================
# TESTING
# ============================================================================

install: ## Install Node dependencies
	npm install
	npx playwright install chromium

test: ## Run Playwright E2E tests
	$(PLAYWRIGHT) test

test-headed: ## Run Playwright tests in headed mode
	$(PLAYWRIGHT) test --headed

test-ui: ## Run Playwright tests with interactive UI
	$(PLAYWRIGHT) test --ui

test-debug: ## Run Playwright tests in debug mode
	$(PLAYWRIGHT) test --debug

report: ## Open the last Playwright HTML report
	$(PLAYWRIGHT) show-report

# ============================================================================
# CONTENT
# ============================================================================

seed: ## Create demo scheduled post content
	@bash scripts/seed.sh
