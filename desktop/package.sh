#!/bin/bash
set -euo pipefail

desktop_directory="$(cd "$(dirname "$0")" && pwd)"
repository_directory="$(cd "$desktop_directory/.." && pwd)"
game_directory="${1:-$repository_directory/game}"
output_directory="${2:-$repository_directory/releases}"
icon_source="${3:-$repository_directory/docs/icon.png}"

if [[ ! -f "$game_directory/index.html" ]]; then
  printf 'Game entry point missing at %s\n' "$game_directory/index.html" >&2
  exit 1
fi

mkdir -p "$output_directory"
staging="$(mktemp -d "$desktop_directory/.package.XXXXXX")"
trap 'rm -rf "$staging"' EXIT

app="$staging/暮钟食堂.app"
contents="$app/Contents"
binary="$contents/MacOS/DuskBellTavern"
mkdir -p "$contents/MacOS" "$contents/Resources"
ditto "$game_directory" "$contents/Resources/Game"

cat > "$contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>暮钟食堂</string>
  <key>CFBundleDisplayName</key>
  <string>暮钟食堂</string>
  <key>CFBundleIdentifier</key>
  <string>local.duskbelltavern.game</string>
  <key>CFBundleExecutable</key>
  <string>DuskBellTavern</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleIconFile</key>
  <string>DuskBellTavern.icns</string>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh-Hans</string>
  <key>CFBundleVersion</key>
  <string>19</string>
  <key>CFBundleShortVersionString</key>
  <string>0.18.0</string>
  <key>LSApplicationCategoryType</key>
  <string>public.app-category.games</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

if [[ -f "$icon_source" ]]; then
  iconset="$staging/DuskBellTavern.iconset"
  mkdir "$iconset"
  for size in 16 32 128 256 512; do
    sips -z "$size" "$size" "$icon_source" --out "$iconset/icon_${size}x${size}.png" >/dev/null
    sips -z "$((size * 2))" "$((size * 2))" "$icon_source" --out "$iconset/icon_${size}x${size}@2x.png" >/dev/null
  done
  iconutil -c icns "$iconset" -o "$contents/Resources/DuskBellTavern.icns"
fi

sdk="$(xcrun --sdk macosx --show-sdk-path)"
xcrun swiftc -sdk "$sdk" -target arm64-apple-macosx12.0 -O "$desktop_directory/main.swift" -o "$staging/DuskBellTavern-arm64"
# The shell uses the system Swift runtime. The macOS 27 SDK ships its
# compatibility archives for Apple Silicon only, so exclude them when cross-compiling.
xcrun swiftc -sdk "$sdk" -target x86_64-apple-macosx12.0 -runtime-compatibility-version none \
  -Xfrontend -disable-autolink-framework -Xfrontend SwiftUICore \
  -O "$desktop_directory/main.swift" -o "$staging/DuskBellTavern-x86_64"
xcrun lipo -create -output "$binary" "$staging/DuskBellTavern-arm64" "$staging/DuskBellTavern-x86_64"
plutil -lint "$contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict --verbose=2 "$app"

ditto -c -k --sequesterRsrc --keepParent "$app" "$staging/暮钟食堂.zip"
destination_app="$output_directory/暮钟食堂.app"
if [[ -e "$destination_app" ]]; then
  mv "$destination_app" "$staging/previous.app"
fi
if ! mv "$app" "$destination_app"; then
  if [[ -e "$staging/previous.app" ]]; then
    mv "$staging/previous.app" "$destination_app"
  fi
  exit 1
fi
mv -f "$staging/暮钟食堂.zip" "$output_directory/暮钟食堂.zip"
xcrun lipo -archs "$output_directory/暮钟食堂.app/Contents/MacOS/DuskBellTavern"
printf 'Packaged %s\n' "$output_directory/暮钟食堂.zip"
