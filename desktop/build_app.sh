#!/bin/zsh
# 바탕화면용 '소리블룸 선생님.app' 만들기 — 아이콘 → icns, launcher, Info.plist, 서명
set -e
PROJ="$(cd "$(dirname "$0")/.." && pwd)"
NAME="소리블룸 선생님"
APP="$HOME/Desktop/$NAME.app"
ICON="$PROJ/desktop/icon"
rm -rf "$ICON/icon.iconset"; mkdir -p "$ICON/icon.iconset"
for s in 16 32 128 256 512; do
  sips -z $s $s "$ICON/appicon_1024.png" --out "$ICON/icon.iconset/icon_${s}x${s}.png" >/dev/null
  d=$((s*2)); sips -z $d $d "$ICON/appicon_1024.png" --out "$ICON/icon.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICON/icon.iconset" -o "$ICON/icon.icns"; rm -rf "$ICON/icon.iconset"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$ICON/icon.icns" "$APP/Contents/Resources/icon.icns"
cat > "$APP/Contents/MacOS/launcher" <<SH
#!/bin/bash
# 소리블룸 선생님 실행기 — 프로젝트 venv 파이썬으로 바탕화면 앱 기동
PROJ="\$HOME/projects/soribloom"
exec "\$PROJ/.venv/bin/python" "\$PROJ/desktop/app.py"
SH
chmod +x "$APP/Contents/MacOS/launcher"
cat > "$APP/Contents/Info.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDisplayName</key><string>$NAME</string>
	<key>CFBundleExecutable</key><string>launcher</string>
	<key>CFBundleIconFile</key><string>icon</string>
	<key>CFBundleIdentifier</key><string>com.talkbloom.soribloom-teacher</string>
	<key>CFBundleName</key><string>$NAME</string>
	<key>CFBundlePackageType</key><string>APPL</string>
	<key>CFBundleShortVersionString</key><string>1.0</string>
	<key>CFBundleVersion</key><string>1.0</string>
	<key>LSMinimumSystemVersion</key><string>10.13</string>
	<key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PL
codesign --force --deep --sign - "$APP" 2>/dev/null || true
touch "$APP"
echo "made: $APP"
