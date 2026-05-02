#!/bin/bash

# Start Keycloak in background, forwarding all args (e.g. start-dev --import-realm)
/opt/keycloak/bin/kc.sh "$@" &
KC_PID=$!

# start-dev doesn't expose the management port — use the main realm endpoint instead
echo "[keycloak-init] Waiting for Keycloak to be ready..."
until curl -sf http://localhost:8080/realms/master > /dev/null 2>&1; do
  sleep 3
done
echo "[keycloak-init] Keycloak is ready."

# ── Get admin token ──────────────────────────────────────────────────────────
TOKEN=$(curl -sf -X POST "http://localhost:8080/realms/master/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "client_id=admin-cli" \
  --data-urlencode "grant_type=password" \
  --data-urlencode "username=${KEYCLOAK_ADMIN:-admin}" \
  --data-urlencode "password=${KEYCLOAK_ADMIN_PASSWORD:-admin}" \
  | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "[keycloak-init] Could not get admin token — skipping promotion."
  wait $KC_PID; exit $?
fi

# ── Find the admin user ID ───────────────────────────────────────────────────
USER_ID=$(curl -sf \
  "http://localhost:8080/admin/realms/master/users?username=${KEYCLOAK_ADMIN:-admin}&exact=true" \
  -H "Authorization: Bearer $TOKEN" \
  | grep -oE '"id":"[a-f0-9-]{36}"' | head -1 | cut -d'"' -f4)

if [ -z "$USER_ID" ]; then
  echo "[keycloak-init] Admin user not found — skipping promotion."
  wait $KC_PID; exit $?
fi

echo "[keycloak-init] Found user ID: $USER_ID"

# ── Fetch the full user JSON ─────────────────────────────────────────────────
USER_DATA=$(curl -sf "http://localhost:8080/admin/realms/master/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN")

# ── Clear the bootstrapAdmin attribute (what marks the account as temporary) ─
# sed replaces "attributes":{"bootstrapAdmin":["true"]} with "attributes":{}
UPDATED=$(printf '%s' "$USER_DATA" | sed 's/"attributes":{[^}]*}/"attributes":{}/')

# ── PUT the cleaned user representation back ─────────────────────────────────
HTTP=$(curl -s -o /dev/null -w "%{http_code}" -X PUT \
  "http://localhost:8080/admin/realms/master/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "$UPDATED")

echo "[keycloak-init] Admin '${KEYCLOAK_ADMIN:-admin}' promoted to permanent account (HTTP $HTTP)."

# ── Ensure app admin user has the admin role in Gestion_du_Production ────────
APP_REALM="Gestion_du_Production"
APP_USER="admin"

APP_USER_ID=$(curl -sf \
  "http://localhost:8080/admin/realms/${APP_REALM}/users?username=${APP_USER}&exact=true" \
  -H "Authorization: Bearer $TOKEN" \
  | grep -oE '"id":"[a-f0-9-]{36}"' | head -1 | cut -d'"' -f4)

if [ -n "$APP_USER_ID" ]; then
  ROLE_ID=$(curl -sf \
    "http://localhost:8080/admin/realms/${APP_REALM}/roles/admin" \
    -H "Authorization: Bearer $TOKEN" \
    | grep -oE '"id":"[a-f0-9-]{36}"' | head -1 | cut -d'"' -f4)

  if [ -n "$ROLE_ID" ]; then
    HR=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
      "http://localhost:8080/admin/realms/${APP_REALM}/users/${APP_USER_ID}/role-mappings/realm" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "[{\"id\":\"${ROLE_ID}\",\"name\":\"admin\"}]")
    echo "[keycloak-init] App admin role assigned to '${APP_USER}' (HTTP $HR)."
  fi

  # ── Set gmpp_role attribute (used by token claim mapper in KC 26) ────────────
  ATTR_HR=$(curl -s -o /dev/null -w "%{http_code}" -X PUT \
    "http://localhost:8080/admin/realms/${APP_REALM}/users/${APP_USER_ID}" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"${APP_USER}\",\"email\":\"admin@gmpp.local\",\"firstName\":\"Admin\",\"lastName\":\"GMPP\",\"enabled\":true,\"emailVerified\":true,\"requiredActions\":[],\"attributes\":{\"gmpp_role\":[\"admin\"]}}")
  echo "[keycloak-init] gmpp_role attribute set on '${APP_USER}' (HTTP $ATTR_HR)."
fi

wait $KC_PID
