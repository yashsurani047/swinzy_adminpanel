#!/bin/bash
# Dependency Vulnerability Scanner for Flutter/Dart Projects
# Usage: ./scripts/scan_deps.sh

set -e

echo "🔍 Flutter/Dart Dependency Vulnerability Scanner"
echo "================================================="
echo ""

PROJECT_DIR="${1:-.}"
cd "$PROJECT_DIR"

echo "📦 Checking for outdated packages..."
flutter pub outdated --no-dev-dependencies 2>/dev/null || flutter pub outdated

echo ""
echo "🔍 Running dart pub deps to check dependency graph..."
dart pub deps --style=compact 2>/dev/null | head -50

echo ""
echo "📋 Checking for known vulnerabilities (requires internet)..."
if command -v osv-scanner &> /dev/null; then
    osv-scanner --lockfile=pubspec.lock 2>/dev/null || echo "osv-scanner not fully configured"
else
    echo "  Tip: Install osv-scanner for CVE scanning: go install github.com/google/osv-scanner/cmd/osv-scanner@latest"
fi

echo ""
echo "📊 Package analysis:"
echo "  Total dependencies: $(grep -c '^  [a-z]' pubspec.yaml 2>/dev/null || echo 'N/A')"
echo "  Dev dependencies: $(grep -A 20 'dev_dependencies:' pubspec.yaml | grep -c '^  [a-z]' 2>/dev/null || echo 'N/A')"

echo ""
echo "✅ Scan complete!"
echo ""
echo "📝 Recommendations:"
echo "  1. Run 'flutter pub upgrade --major-versions' to update packages"
echo "  2. Review CHANGELOGs before upgrading major versions"
echo "  3. Test thoroughly after dependency updates"
echo "  4. Consider using 'flutter pub add --version' to pin critical dependencies"