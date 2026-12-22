#!/bin/bash
set -euo pipefail

# Pinned tool versions. Checksums are the official release-asset SHA-256 digests;
# update both lines together when bumping a version.
UV_VERSION="0.14.0"
UV_SHA256="5ef099434875a9c9178db4c6d058b829f9b0619aaf9258ee38dec848acc216b9"
ZOLA_VERSION="0.23.6"
ZOLA_SHA256="8f5132b3522412d04e395e0b25f6d68613ad272a873e54a2b3ebf664873024a4"
PAGEFIND_VERSION="1.6.0"
PAGEFIND_SHA256="004d40c9a644c995dadc42b8031196c6f17e7a6dacf9a6c15c63286dd6ead5f2"

BIN_DIR="$HOME/.local/bin"
mkdir -p "$BIN_DIR"
export PATH="$BIN_DIR:$PATH"

# Download a release tarball, verify its SHA-256, then extract it.
# Fails the build on any mismatch instead of running unverified code.
fetch_verified() {
    local url="$1" sha="$2" dest="$3"
    shift 3
    local tmp
    tmp="$(mktemp)"
    if ! curl -fsSL "$url" -o "$tmp" || ! echo "${sha}  ${tmp}" | sha256sum -c --quiet -; then
        echo "ERROR: download or checksum verification failed for ${url}" >&2
        rm -f "$tmp"
        return 1
    fi
    tar -xzf "$tmp" -C "$dest" "$@"
    rm -f "$tmp"
}

echo ">>> Ensuring uv ${UV_VERSION} is installed..."
if ! command -v uv &> /dev/null || ! uv --version | grep -q "uv ${UV_VERSION}"; then
    fetch_verified \
        "https://github.com/astral-sh/uv/releases/download/${UV_VERSION}/uv-x86_64-unknown-linux-gnu.tar.gz" \
        "$UV_SHA256" "$BIN_DIR" --strip-components=1 \
        uv-x86_64-unknown-linux-gnu/uv uv-x86_64-unknown-linux-gnu/uvx
fi

echo ">>> Ensuring Zola ${ZOLA_VERSION} is installed..."
if ! command -v zola &> /dev/null || ! zola --version | grep -q "${ZOLA_VERSION}"; then
    fetch_verified \
        "https://github.com/getzola/zola/releases/download/v${ZOLA_VERSION}/zola-v${ZOLA_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
        "$ZOLA_SHA256" "$BIN_DIR" zola
fi

echo ">>> Ensuring Pagefind ${PAGEFIND_VERSION} is installed..."
if ! command -v pagefind &> /dev/null || ! pagefind --version | grep -q "pagefind ${PAGEFIND_VERSION}"; then
    fetch_verified \
        "https://github.com/Pagefind/pagefind/releases/download/v${PAGEFIND_VERSION}/pagefind-v${PAGEFIND_VERSION}-x86_64-unknown-linux-musl.tar.gz" \
        "$PAGEFIND_SHA256" "$BIN_DIR" pagefind
fi

echo ">>> Building Zola site..."
zola build

echo ">>> Generating OG images..."
uv run scripts/generate_og_images.py

echo ">>> Synchronizing OG images to public directory..."
mkdir -p public/images/og
cp -a static/images/og/* public/images/og/ || true

echo ">>> Copying markdown files to public directory..."
uv run scripts/copy_md_files.py

echo ">>> Flattening generated non-HTML files..."
# Zola writes a page with `path = "name.ext"` to public/name.ext/index.html;
# turn each into a plain public/name.ext file.
for f in llms.txt llms-full.txt search-data.json; do
    mv "public/${f}/index.html" "public/${f}.tmp" && \
        rm -rf "public/${f}" && \
        mv "public/${f}.tmp" "public/${f}"
done

# Runs last so only final HTML is indexed (pages marked data-pagefind-body).
echo ">>> Building Pagefind search index..."
pagefind --site public

echo ">>> Done."
