# Zola Makefile

# Variables
ZOLA := zola
PAGEFIND := pagefind
# Extra `zola build` flags (preview-search sets --base-url so assets load from localhost)
ZOLA_BUILD_ARGS :=
PREVIEW_URL := http://localhost:1414/
SRC_DIR := public

# Default target
all: build

# Check for broken links using lychee
check-links:
	@echo "Checking links in public directory..."
	@lychee "public/**/*.html"

# Serve the site using zola (includes drafts for local preview)
preview:
	$(ZOLA) serve --drafts

# Generate OG images for posts without custom images
og-images:
	@uv run scripts/generate_og_images.py

# Build the site using zola
build:
	$(ZOLA) build $(ZOLA_BUILD_ARGS)
	$(MAKE) og-images
	@uv run scripts/copy_md_files.py
	@for f in llms.txt llms-full.txt search-data.json; do \
		mv "public/$$f/index.html" "public/$$f.tmp" && rm -rf "public/$$f" && mv "public/$$f.tmp" "public/$$f"; \
	done
	@command -v $(PAGEFIND) >/dev/null || { echo "pagefind not found: install it (bin/build.sh installs the pinned version) or set PAGEFIND=/path/to/pagefind"; exit 1; }
	@$(PAGEFIND) --site public

# Full build for localhost, then serve public/ with working Pagefind search
# (zola serve has no search index). Pagefind's server listens on port 1414.
# Run `make build` afterwards before deploying, to restore production URLs in public/.
preview-search:
	$(MAKE) build ZOLA_BUILD_ARGS="--base-url $(PREVIEW_URL)"
	$(PAGEFIND) --site public --serve

# Update project metadata from GitHub (Currently disabled)
# projects:
# 	@echo "Fetching latest project metadata from GitHub..."
# 	@uv run scripts/fetch_all_github_projects.py iPankajKumar93 > content/projects/projects.toml
# 	@echo "Successfully updated content/projects/projects.toml"

# Content creation targets
ifeq ($(firstword $(MAKECMDGOALS)),$(filter $(firstword $(MAKECMDGOALS)),rtd post travel))
  RUN_ARGS := $(wordlist 2,$(words $(MAKECMDGOALS)),$(MAKECMDGOALS))
  $(eval $(RUN_ARGS):;@:)
endif

rtd:
	@./bin/rtd $(RUN_ARGS)

post:
	@./bin/post $(RUN_ARGS)

travel:
	@./bin/travel $(RUN_ARGS)

.PHONY: all preview preview-search build og-images rtd post travel
