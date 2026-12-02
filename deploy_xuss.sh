#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${HOME}/avtoiq"
WEB_DIR="${HOME}/www/huste.xuss.uz"
LOG_DIR="${HOME}/logs"
TMP_DIR="${HOME}/tmp"
NODE_BIN="$(command -v node || echo /usr/bin/node)"

mkdir -p "$LOG_DIR" "$TMP_DIR"

echo "=== [1/6] GitHub dan loyihani olish/yangilash ==="
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git fetch origin main
  git reset --hard origin/main
else
  rm -rf "$APP_DIR"
  git clone -b main https://github.com/laptopabdurahim2025-create/AvtoIQ.git "$APP_DIR"
fi

echo "=== [2/6] Bo'sh lokal port tanlash ==="
PORT_FILE="${HOME}/.avtoiq_port"
if [ -f "$PORT_FILE" ] && [ -s "$PORT_FILE" ]; then
  API_PORT="$(tr -d '[:space:]' < "$PORT_FILE")"
else
  API_PORT="$("$NODE_BIN" -e 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
  echo "$API_PORT" > "$PORT_FILE"
fi
echo "Tanlangan API port: $API_PORT"

echo "=== [3/6] Backend (.env, Prisma, Seed, Build) ==="
cd "$APP_DIR/backend"
if [ ! -f .env ]; then
  JWT_VAL="$("$NODE_BIN" -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  cat > .env <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=${API_PORT}
BACKEND_URL=https://huste.xuss.uz
FRONTEND_URL=https://huste.xuss.uz
DATABASE_URL="file:./dev.db"
JWT_SECRET=${JWT_VAL}
EXAM_QUESTION_COUNT=20
EXAM_DURATION_MINUTES=25
EXAM_PASS_SCORE=18
A1_PASS_SCORE=16
EOF
else
  "$NODE_BIN" -e 'const fs=require("fs");let t=fs.readFileSync(".env","utf8");t=/^HOST=/m.test(t)?t.replace(/^HOST=.*/m,"HOST=127.0.0.1"):t+"\nHOST=127.0.0.1\n";t=/^PORT=/m.test(t)?t.replace(/^PORT=.*/m,"PORT="+process.argv[1]):t+"\nPORT="+process.argv[1]+"\n";fs.writeFileSync(".env",t)' "$API_PORT"
fi

NODE_ENV=development npm install --include=dev --no-audit --no-fund
npm run prisma:generate
npm run prisma:push
npm run seed
npm run build

echo "=== [4/6] Frontend build va ~/www/huste.xuss.uz ga joylash ==="
cd "$APP_DIR/frontend"
NODE_ENV=development npm install --include=dev --no-audit --no-fund
NODE_OPTIONS="--max-old-space-size=1024" npm run build

mkdir -p "$WEB_DIR"
if [ -f "$WEB_DIR/index.php" ]; then
  mv -f "$WEB_DIR/index.php" "$WEB_DIR/index.php.bak" || true
fi
rm -rf "$WEB_DIR/assets" "$WEB_DIR/models" "$WEB_DIR/draco" "$WEB_DIR/images"
cp -r "$APP_DIR/frontend/dist/." "$WEB_DIR/"
rm -f "$WEB_DIR/_redirects"

echo "=== [5/6] PHP cURL Bridge + .htaccess yaratish ==="
cat > "$WEB_DIR/_api_proxy.php" <<PHPEOF
<?php
\$port = ${API_PORT};
\$appBackend = '${APP_DIR}/backend';
\$nodeBin = '${NODE_BIN}';
\$logFile = '${LOG_DIR}/avtoiq-api.log';
\$lockFile = '${TMP_DIR}/avtoiq-boot.lock';

function callBackend(\$port) {
    \$uri = \$_SERVER['REQUEST_URI'] ?? '/';
    \$url = "http://127.0.0.1:" . \$port . \$uri;
    \$ch = curl_init(\$url);
    \$method = \$_SERVER['REQUEST_METHOD'] ?? 'GET';
    curl_setopt(\$ch, CURLOPT_CUSTOMREQUEST, \$method);
    curl_setopt(\$ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt(\$ch, CURLOPT_HEADER, true);
    curl_setopt(\$ch, CURLOPT_FOLLOWLOCATION, false);
    curl_setopt(\$ch, CURLOPT_TIMEOUT, 30);

    \$reqHeaders = ['Expect:'];
    if (!empty(\$_SERVER['CONTENT_TYPE'])) {
        \$reqHeaders[] = 'Content-Type: ' . \$_SERVER['CONTENT_TYPE'];
    }
    if (!empty(\$_SERVER['HTTP_COOKIE'])) {
        \$reqHeaders[] = 'Cookie: ' . \$_SERVER['HTTP_COOKIE'];
    }
    if (!empty(\$_SERVER['HTTP_ORIGIN'])) {
        \$reqHeaders[] = 'Origin: ' . \$_SERVER['HTTP_ORIGIN'];
    }
    if (!empty(\$_SERVER['HTTP_REFERER'])) {
        \$reqHeaders[] = 'Referer: ' . \$_SERVER['HTTP_REFERER'];
    }
    \$reqHeaders[] = 'Host: ' . (\$_SERVER['HTTP_HOST'] ?? 'huste.xuss.uz');
    \$reqHeaders[] = 'X-Forwarded-Proto: https';
    if (!empty(\$_SERVER['REMOTE_ADDR'])) {
        \$reqHeaders[] = 'X-Forwarded-For: ' . \$_SERVER['REMOTE_ADDR'];
    }
    curl_setopt(\$ch, CURLOPT_HTTPHEADER, \$reqHeaders);

    if (!in_array(\$method, ['GET', 'HEAD'], true)) {
        \$body = file_get_contents('php://input');
        curl_setopt(\$ch, CURLOPT_POSTFIELDS, \$body);
    }

    \$raw = curl_exec(\$ch);
    \$errNo = curl_errno(\$ch);
    \$info = curl_getinfo(\$ch);
    curl_close(\$ch);
    return [\$errNo, \$info, \$raw];
}

[\$errNo, \$info, \$raw] = callBackend(\$port);
if (\$errNo !== 0) {
    \$fp = @fopen(\$lockFile, 'c');
    if (\$fp && flock(\$fp, LOCK_EX | LOCK_NB)) {
        \$cmd = 'cd ' . escapeshellarg(\$appBackend) . ' && nohup ' . escapeshellarg(\$nodeBin) . ' dist/server.js >> ' . escapeshellarg(\$logFile) . ' 2>&1 < /dev/null &';
        @exec(\$cmd);
        for (\$i = 0; \$i < 16; \$i++) {
            usleep(250000);
            [\$errNo, \$info, \$raw] = callBackend(\$port);
            if (\$errNo === 0) break;
        }
        flock(\$fp, LOCK_UN);
    } else {
        usleep(900000);
        [\$errNo, \$info, \$raw] = callBackend(\$port);
    }
    if (\$fp) @fclose(\$fp);
}

if (\$errNo !== 0 || \$raw === false) {
    http_response_code(502);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Backend ishga tushmadi']);
    exit;
}

\$headerSize = \$info['header_size'] ?? 0;
\$headerStr = substr(\$raw, 0, \$headerSize);
\$bodyStr = substr(\$raw, \$headerSize);
\$status = \$info['http_code'] ?? 200;
http_response_code(\$status);

foreach (preg_split('/\\r?\\n/', \$headerStr) as \$line) {
    \$trimmed = trim(\$line);
    if (\$trimmed === '' || stripos(\$trimmed, 'HTTP/') === 0) continue;
    if (preg_match('/^(Transfer-Encoding|Connection|Content-Length|Keep-Alive):/i', \$trimmed)) continue;
    header(\$trimmed, false);
}
echo \$bodyStr;
PHPEOF

cat > "$WEB_DIR/.htaccess" <<'HTEOF'
DirectoryIndex index.html
RewriteEngine On

RewriteRule ^api(/.*)?$ /_api_proxy.php [QSA,L]
RewriteRule ^uploads(/.*)?$ /_api_proxy.php [QSA,L]

RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

RewriteRule ^ /index.html [L]

<IfModule mod_mime.c>
  AddType model/gltf-binary .glb
  AddType application/wasm .wasm
</IfModule>
HTEOF

echo "=== [6/6] Backendni ishga tushirish va tekshirish ==="
PIDS="$(ps aux | grep "$APP_DIR/backend/dist/server.js" | grep -v grep | awk '{print $2}' || true)"
if [ -n "$PIDS" ]; then
  kill $PIDS 2>/dev/null || true
  sleep 0.5
fi

: > "$LOG_DIR/avtoiq-api.log"
cd "$APP_DIR/backend"
if command -v setsid >/dev/null 2>&1; then
  setsid nohup "$NODE_BIN" "$APP_DIR/backend/dist/server.js" >> "$LOG_DIR/avtoiq-api.log" 2>&1 < /dev/null &
else
  nohup "$NODE_BIN" "$APP_DIR/backend/dist/server.js" >> "$LOG_DIR/avtoiq-api.log" 2>&1 < /dev/null &
fi
sleep 3

echo "--- Local API health ---"
curl -sS "http://127.0.0.1:${API_PORT}/api/v1/health" || tail -n 15 "$LOG_DIR/avtoiq-api.log"
echo ""
echo "--- Public HTTPS API stats ---"
curl -sS "https://huste.xuss.uz/api/v1/stats" | head -c 220 && echo ""
echo "--- Public Porsche 3D GLB ---"
curl -sI "https://huste.xuss.uz/models/Race/porsche.glb" | head -n 4
echo "=== TAYYOR! Brauzerda https://huste.xuss.uz ni oching ==="
