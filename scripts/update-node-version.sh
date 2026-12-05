#!/usr/bin/env bash
# scripts/update-node-version.sh
# Updates Node.js version across all configuration files
# (pnpm-workspace.yaml, .nvmrc, package.json)
# Usage: ./scripts/update-node-version.sh [version]
# If no version provided, reads current version from .nvmrc

set -euo pipefail

if [ -n "${1:-}" ]; then
    NEW_VERSION="$1"
else
    NEW_VERSION=$(cat .nvmrc | tr -d 'v\r\n ')
fi

echo "Updating Node.js version to $NEW_VERSION..."

# 1. Update .nvmrc
echo "$NEW_VERSION" > .nvmrc
echo "✓ Updated .nvmrc"

# 2. Update pnpm-workspace.yaml (nodeVersion field)
if command -v yq &> /dev/null; then
    yq -i ".nodeVersion = \"$NEW_VERSION\"" pnpm-workspace.yaml
else
    # Fallback: use sed if yq not available
    sed -i.bak "s/^nodeVersion: .*/nodeVersion: \"$NEW_VERSION\"/" pnpm-workspace.yaml
    rm -f pnpm-workspace.yaml.bak
fi
echo "✓ Updated pnpm-workspace.yaml"

# 3. Update package.json (engines.node field)
if command -v jq &> /dev/null; then
    jq --arg version "$NEW_VERSION" '.engines.node = $version' package.json > package.json.tmp
    mv package.json.tmp package.json
else
    # Fallback: use sed if jq not available
    sed -i.bak "s/\"node\": \">=.*\"/\"node\": \">=$NEW_VERSION\"/" package.json
    rm -f package.json.bak
fi
echo "✓ Updated package.json"

echo ""
echo "Node.js version updated to $NEW_VERSION across all files."
echo "Run 'pnpm install' to apply changes."