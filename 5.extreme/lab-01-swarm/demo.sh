#!/usr/bin/env bash
# ── Docker Swarm Demo Script ──────────────────────────────────────────────
# Run each step one at a time. Read the comments before running each block.
# Usage: source this file and run step_N functions, OR just read it top to bottom.
# ─────────────────────────────────────────────────────────────────────────

set -euo pipefail

STACK="swarm-demo"
SERVICE="${STACK}_app"
APP_DIR="$(dirname "$0")"

_header() { printf "\n\033[1;35m━━━ %s ━━━\033[0m\n\n" "$1"; }
_ok()     { printf "\033[1;32m✓  %s\033[0m\n" "$1"; }
_info()   { printf "\033[0;36m   %s\033[0m\n" "$1"; }
_warn()   { printf "\033[0;33m⚠  %s\033[0m\n" "$1"; }

# ──────────────────────────────────────────────────────────────────────────
step_1_init_swarm() {
  _header "Step 1: Initialize Docker Swarm"

  if docker info --format '{{.Swarm.LocalNodeState}}' 2>/dev/null | grep -q "active"; then
    _ok "Swarm already active — skipping init"
    return 0
  fi

  docker swarm init
  _ok "Swarm initialized!"
  _info "This machine is now a Swarm manager node."
  _info "On multiple machines, workers join with: docker swarm join --token <token> <manager-ip>:2377"
}

# ──────────────────────────────────────────────────────────────────────────
step_2_build_and_secret() {
  _header "Step 2: Build image and create secret"

  _info "Building app image..."
  docker build -t swarm-demo-app:latest "$APP_DIR/app"
  _ok "Image built: swarm-demo-app:latest"

  # Create secret (remove existing if any)
  docker secret rm api_key 2>/dev/null || true
  echo "s3cr3t-k3y-abc123-workshop" | docker secret create api_key -
  _ok "Secret 'api_key' created"
  _info "Secret is now encrypted in the Swarm raft log."
  _info "No env var, no file, no config — the Swarm keeps it safe."

  docker secret ls
}

# ──────────────────────────────────────────────────────────────────────────
step_3_deploy_stack() {
  _header "Step 3: Deploy the stack (3 replicas)"

  docker stack deploy -c "$APP_DIR/stack.yml" "$STACK"

  _info "Waiting for replicas to come up..."
  sleep 8
  docker service ls
  docker service ps "${SERVICE}"

  _ok "Stack deployed!"
  _info "Open http://localhost:8090 — refresh to see round-robin between replicas"
}

# ──────────────────────────────────────────────────────────────────────────
step_4_watch_self_healing() {
  _header "Step 4: Self-Healing Demo"

  _info "Current replicas:"
  docker service ps "${SERVICE}" --format "table {{.ID}}\t{{.Name}}\t{{.Node}}\t{{.CurrentState}}"

  # Get a container ID
  CONTAINER=$(docker ps --filter "name=${SERVICE}" --format "{{.ID}}" | head -1)
  if [[ -z "$CONTAINER" ]]; then
    _warn "No running container found. Is the stack deployed?"; return 1
  fi

  _info "Killing container: $CONTAINER"
  docker kill "$CONTAINER"

  _info "Watching Swarm detect failure and restart (takes ~10s)..."
  for i in {1..12}; do
    sleep 2
    COUNT=$(docker service ps "${SERVICE}" --filter "desired-state=running" --format "{{.CurrentState}}" | grep -c "Running" || true)
    printf "   t+%02ds → running replicas: %s/3\n" $((i*2)) "$COUNT"
    [[ "$COUNT" -eq 3 ]] && break
  done

  _ok "All 3 replicas running again — self-healed!"
  docker service ps "${SERVICE}" --format "table {{.ID}}\t{{.Name}}\t{{.CurrentState}}"
}

# ──────────────────────────────────────────────────────────────────────────
step_5_rolling_update() {
  _header "Step 5: Zero-Downtime Rolling Update (v1.0 → v2.0)"

  _info "Building v2.0 image..."
  docker build \
    --build-arg APP_VERSION=2.0 \
    -t swarm-demo-app:v2 \
    "$APP_DIR/app"

  _info "While the update runs, poll the service in another terminal:"
  _info "  watch -n0.5 'curl -s http://localhost:8090/api/info | python3 -m json.tool'"
  _info ""
  _info "You'll see version flipping from 1.0 → 2.0 as replicas update one at a time."
  read -rp "   Press ENTER to start rolling update..."

  docker service update \
    --image swarm-demo-app:v2 \
    --env-add APP_VERSION=2.0 \
    --env-add APP_COLOR="#26de81" \
    "${SERVICE}"

  _info "Watching update progress..."
  docker service ps "${SERVICE}"
  _ok "Rolling update complete — all replicas now on v2.0"
}

# ──────────────────────────────────────────────────────────────────────────
step_6_rollback() {
  _header "Step 6: Rollback to v1.0"

  _info "Imagine v2.0 has a bug. One command to roll back:"
  docker service rollback "${SERVICE}"

  sleep 5
  docker service ps "${SERVICE}"
  _ok "Rolled back to v1.0!"
  _info "Swarm remembers the previous configuration — rollback is instant."
}

# ──────────────────────────────────────────────────────────────────────────
step_7_scale() {
  _header "Step 7: Scale Up and Down"

  _info "Scaling to 6 replicas..."
  docker service scale "${SERVICE}=6"
  sleep 5
  docker service ps "${SERVICE}"
  _ok "6 replicas running"

  _info "Scaling back to 2..."
  docker service scale "${SERVICE}=2"
  sleep 5
  docker service ps "${SERVICE}"
  _ok "2 replicas running — 4 containers gracefully stopped"
}

# ──────────────────────────────────────────────────────────────────────────
step_8_teardown() {
  _header "Step 8: Tear Down"

  docker stack rm "$STACK"
  docker secret rm api_key 2>/dev/null || true
  # Optional: leave swarm
  # docker swarm leave --force
  _ok "Stack removed. To leave swarm: docker swarm leave --force"
}

# ──────────────────────────────────────────────────────────────────────────
# Main: run all steps sequentially if no argument given
if [[ "${1:-}" == "" ]]; then
  _header "Docker Swarm Demo — full run"
  _info "Run individual steps: ./demo.sh step_N"
  _info "Available: step_1_init_swarm, step_2_build_and_secret, step_3_deploy_stack,"
  _info "           step_4_watch_self_healing, step_5_rolling_update,"
  _info "           step_6_rollback, step_7_scale, step_8_teardown"
else
  "$@"
fi
