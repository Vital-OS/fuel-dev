#!/usr/bin/env bash
# deploy.sh — stabiler Fuel-Node nur noch als Offline-Fallback nach /opt/fuel (:7000).
# Lokales Preview (fuel-preview, :8700) ist eingestellt und darf hier nicht wieder entstehen.
# Test: pnpm dev. Firebase: pnpm run deploy:cloud. Fallback: ./deploy.sh prod
set -euo pipefail

TARGET="${1:-}"
shift || true
SCRIPT_DIR="$(cd "$(dirname "$(realpath "${BASH_SOURCE[0]}")")" && pwd)"
DEV_SOURCE="$SCRIPT_DIR"

# Echtes User-Home auflösen, nicht blind $HOME: unter pkexec ist $HOME=/root,
# unter sudo je nach Policy ebenfalls — dann zeigt STAGE auf /root/.local/fuel
# und der Deploy bricht mit "not a Fuel checkout" ab.
if [[ -n "${PKEXEC_UID:-}" ]]; then
  USER_HOME="$(getent passwd "$PKEXEC_UID" | cut -d: -f6)"
elif [[ -n "${SUDO_USER:-}" ]]; then
  USER_HOME="$(getent passwd "$SUDO_USER" | cut -d: -f6)"
else
  USER_HOME="$HOME"
fi
: "${USER_HOME:=$HOME}"
STAGE="$USER_HOME/.local/fuel"
NODE_DEST="/opt/fuel"
SERVICE="fuel.service"
UNIT_TARGET="/etc/systemd/system/fuel.service"
INSTALL_UNIT=false
INSTALL_ONLY=false
BUILD=false
DRY_RUN=false

die() { printf '\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

for arg in "$@"; do
  case "$arg" in
    --dry-run)
      DRY_RUN=true
      ;;
    --install)
      INSTALL_UNIT=true
      ;;
    --install-only)
      INSTALL_UNIT=true
      INSTALL_ONLY=true
      ;;
    --build)
      BUILD=true
      ;;
    *)
      die "Invalid argument '$arg'. Supported: --install | --install-only | --build | --dry-run"
      ;;
  esac
done

msg() { printf '\033[1;32m%s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m%s\033[0m\n' "$*" >&2; }


# Product payload; excludes are NOT a growing list of development leftovers.
RSYNC_RUNTIME=(
  --exclude '*.bak*' --exclude '*.map' --exclude '.claude' --exclude '.codex'
  --filter 'P /node_modules/***' --filter 'P /.venv/***'
  --filter 'P /.env*' --filter 'P /data/***' --filter 'P /.git/***'
  --filter 'P /catalogs/***'
  --filter 'P /server.mjs' --filter 'P /src/server/***' --filter 'P /src/shared/***' --filter 'P /scripts/sync-daemon.mjs'
  --exclude 'node_modules' --exclude '.venv' --exclude '__pycache__'
  --exclude '*.pyc' --exclude 'tests' --exclude '.git'
  --include '/dist/***' --include '/public/***'
  --include '/src/'
  --include '/src/client/' --include '/src/client/lib/'
  --include '/src/client/lib/mealDetails.js' --include '/src/client/lib/mealComponents.js' --include '/src/client/lib/knownMicros.js'
  --include '/fuel/constants/***'
  --include '/fuel/' --include '/fuel/**/' --include '/fuel/**.py'
  --include '/bin/' --include '/bin/gemini-estimate' --include '/bin/gemini-compose' --include '/bin/gemini-micros'
  --include '/scripts/'
  --include '/deploy/' --include '/deploy/runtime/***'
  --include '/pyproject.toml' --include '/README.md'
  --exclude '*'
)

# Node-Backend lebt im eigenen Repo ~/dev/backend/fuel (Layout wie im Deploy-Ziel:
# server.mjs, src/server/, scripts/sync-daemon.mjs). Prod kopiert den flachen
# Stand aus ~/.local/fuel ($SOURCE).
RSYNC_BACKEND_OPTS=(-aL --exclude '*.bak*' --exclude '*.map' --exclude node_modules --exclude __pycache__)
FUEL_BACKEND_DIR="${FUEL_BACKEND_DIR:-$(dirname "$DEV_SOURCE")/backend/fuel}"

sync_backend() {
  local dest="$1" dry="${2:-}" root
  shift 2 || shift $#
  if [[ "$SOURCE" == "$DEV_SOURCE" ]]; then root="$FUEL_BACKEND_DIR"; else root="$SOURCE"; fi
  [[ -f "$root/server.mjs" && -d "$root/src/server" ]] || die "Node-Backend nicht gefunden: $root (FUEL_BACKEND_DIR setzen oder ~/dev/backend/fuel auschecken)"
  "$@" rsync "${RSYNC_BACKEND_OPTS[@]}" ${dry:+-n -i} --delete "$root/src/server/" "$dest/src/server/"
  [[ -d "$root/src/shared" ]] || die "shared fehlt: $root/src/shared (SOT unter backend/fuel, kein Symlink)"
  "$@" mkdir -p "$dest/src/shared"
  "$@" rsync "${RSYNC_BACKEND_OPTS[@]}" ${dry:+-n -i} --delete "$root/src/shared/" "$dest/src/shared/"
  "$@" rsync "${RSYNC_BACKEND_OPTS[@]}" ${dry:+-n -i} "$root/server.mjs" "$dest/server.mjs"
  "$@" rsync "${RSYNC_BACKEND_OPTS[@]}" ${dry:+-n -i} "$root/scripts/sync-daemon.mjs" "$dest/scripts/sync-daemon.mjs"
}

sync_runtime() {
  local dest="$1"
  shift
  "$@" rsync -aL --delete --delete-excluded "${RSYNC_RUNTIME[@]}" "$SOURCE/" "$dest/"
  "$@" mkdir -p "$dest/src/server" "$dest/scripts"
  sync_backend "$dest" "" "$@"
  # Separate locked server dependencies: React, Vite and frontend SDKs are
  # already bundled in dist and never get installed into the runtime.
  cp "$SOURCE/deploy/runtime/"{package.json,pnpm-lock.yaml,pnpm-workspace.yaml} "$dest/"
}

link_catalogs() {
  local dest="$1" central="$USER_HOME/.aos/fuel/catalogs" seed
  mkdir -p "$central"
  # Preserve deployed writes before considering the source seed.
  for seed in "$dest/catalogs" "$SOURCE/catalogs" "$DEV_SOURCE/catalogs"; do
    if [[ -d "$seed" && "$(realpath "$seed")" != "$(realpath "$central")" ]]; then
      rsync -aL --ignore-existing --exclude '.git' "$seed/" "$central/"
    fi
  done
  if [[ -L "$dest/catalogs" ]]; then
    rm "$dest/catalogs"
  elif [[ -e "$dest/catalogs" ]]; then
    # Keep conflicting originals for inspection outside the installed product.
    local archive="$USER_HOME/.aos/fuel/catalog-migrations/$(date +%Y%m%dT%H%M%S)-$(basename "$dest")"
    mkdir -p "$(dirname "$archive")"
    mv "$dest/catalogs" "$archive"
    msg "Preserved original catalog directory at $archive"
  fi
  ln -s "$central" "$dest/catalogs"
}

install_runtime() {
  local dest="$1"
  (cd "$dest" && pnpm install --frozen-lockfile --prod)
  (cd "$dest" && {
    if command -v uv >/dev/null; then
      [[ -x .venv/bin/python ]] || uv venv --quiet
      uv pip install . --quiet
    else
      [[ -x .venv/bin/python ]] || python3 -m venv .venv
      .venv/bin/python -m pip install . --quiet
    fi
  })
}

require_file() {
  local path="$1"
  local label="${2:-$1}"
  [[ -f "$path" ]] || die "❌ Missing $label at $path"
  msg "✅ $label present: $path"
}

wait_for_http() {
  local url="$1"
  local label="$2"
  local attempts="${3:-15}"
  local sleep_s="${4:-1}"
  local body=""
  local i

  for ((i = 1; i <= attempts; i++)); do
    if body="$(curl -fsS --max-time 2 "$url" 2>/dev/null)"; then
      msg "✅ $label healthy: $url"
      printf '%s\n' "$body"
      return 0
    fi
    sleep "$sleep_s"
  done

  die "❌ $label did not become healthy: $url"
}

print_systemd_failure_context() {
  local unit="$1"
  warn "⚠️ systemd status for $unit"
  sudo systemctl status "$unit" --no-pager || true
  warn "⚠️ recent journal for $unit"
  sudo journalctl -u "$unit" -n 40 --no-pager || true
}

read -r -d '' UNIT_CONTENT <<'EOF' || true
[Unit]
Description=Fuel Centre (Desktop Prod)
After=network.target

[Service]
Type=simple
User=alpha
Group=alpha
WorkingDirectory=/opt/fuel
Environment=PORT=7000
Environment=HOST=0.0.0.0
Environment=FUEL_STATIC_DIR=/opt/fuel/dist
Environment=PATH=/opt/fuel/.venv/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/bin/node server.mjs
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

install_prod_unit() {
  local current
  current="$(sudo cat "$UNIT_TARGET" 2>/dev/null || true)"
  if [[ "$current" == "$UNIT_CONTENT" ]]; then
    msg "✅ $UNIT_TARGET bereits aktuell."
    return
  fi

  msg "🧩 Installing systemd unit to $UNIT_TARGET"
  printf '%s\n' "$UNIT_CONTENT" | sudo tee "$UNIT_TARGET" >/dev/null
  sudo systemctl daemon-reload
  msg "✅ Installed Fuel Node prod unit and reloaded systemd."
}

if [[ -z "$TARGET" || "$TARGET" == "staging" ]]; then
  die "Lokales Fuel-Preview ist eingestellt. Kein Service auf :8700 und kein Deploy dorthin. Vite: pnpm dev. Firebase: pnpm run deploy:cloud. Offline-Fallback: ./deploy.sh prod"
fi
if [[ "$TARGET" != "prod" ]]; then
  die "Invalid target '$TARGET'. Use: prod"
fi
if [[ "$BUILD" == true ]]; then
  die "--build gehörte zum eingestellten lokalen Preview. Prod kopiert den vorhandenen Stand aus ~/.local/fuel."
fi
SOURCE="$STAGE"

[[ -f "$SOURCE/package.json" ]] || die "Deployment source '$SOURCE' is not a Fuel checkout"

msg "🚀 Starting Fuel prod deploy to $NODE_DEST"
msg "📍 Using source checkout $SOURCE"

if $DRY_RUN; then
  require_file "$SOURCE/dist/index.html" "built frontend in ~/.local/fuel"
  require_file "$SOURCE/deploy/runtime/package.json" "locked runtime manifest in ~/.local/fuel"
  rsync -ani --delete --delete-excluded "${RSYNC_RUNTIME[@]}" "$SOURCE/" "$NODE_DEST/"
  sync_backend "$NODE_DEST" dry
  exit 0
fi

if [[ "$INSTALL_UNIT" == true ]]; then
  install_prod_unit
  if [[ "$INSTALL_ONLY" == true ]]; then
    msg "✅ Prod unit install complete."
    exit 0
  fi
fi

# ── 2. Prod: ~/.local/fuel → /opt ────────────────────────────────────────────

if [[ ! -d "$NODE_DEST" ]]; then
  msg "📂 Creating target directory $NODE_DEST"
  sudo mkdir -p "$NODE_DEST"
  sudo chown "$(id -u):$(id -g)" "$NODE_DEST"
fi

require_file "$SOURCE/dist/index.html" "staged frontend"
require_file "$SOURCE/deploy/runtime/package.json" "locked runtime manifest in ~/.local/fuel"
msg "📦 Syncing runtime $SOURCE → $NODE_DEST"
sync_runtime "$NODE_DEST" sudo
sudo chown -R "$(id -u):$(id -g)" "$NODE_DEST"
link_catalogs "$NODE_DEST"
install_runtime "$NODE_DEST"
install_prod_unit

if systemctl list-unit-files "$SERVICE" >/dev/null 2>&1; then
  msg "🔄 Restarting $SERVICE"
  sudo systemctl restart "$SERVICE"
else
  warn "⚠️ $SERVICE not found. Skipping restart."
fi

msg "✅ Node deployed to $NODE_DEST."

# Fuel FastAPI SOT: coach-api :9150 in-process. VitalOS :8000 may still host a
# workspace copy. Keep an old standalone unit from being resurrected.
if sudo systemctl cat fuel-python.service >/dev/null 2>&1; then
  msg "🛑 Disabling retired fuel-python.service (:4000)"
  sudo systemctl disable --now fuel-python.service
fi

msg "🩺 Verifying production runtime"
if systemctl list-unit-files "$SERVICE" >/dev/null 2>&1; then
  if ! sudo systemctl is-active --quiet "$SERVICE"; then
    print_systemd_failure_context "$SERVICE"
    die "❌ $SERVICE is not active after deploy"
  fi
fi

if ! wait_for_http "http://127.0.0.1:7000/health" "Prod Node health" >/dev/null; then
  print_systemd_failure_context "$SERVICE"
  die "❌ Prod Node healthcheck failed"
fi

msg "ℹ️ Fuel FastAPI SOT: Coach :9150 (/api/fuel/*); VitalOS :8000 is workspace fallback."
msg "✅ Fuel Node deployed to $NODE_DEST (:7000); no standalone Python service is installed."
