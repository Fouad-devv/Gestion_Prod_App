#!/bin/bash

KCADM="/opt/keycloak/bin/kcadm.sh"
APP_REALM="Gestion_du_Production"
APP_USER="admin"
KC_ADMIN="${KEYCLOAK_ADMIN:-admin}"
KC_PASS="${KEYCLOAK_ADMIN_PASSWORD:-admin}"

# Start Keycloak in background, forwarding all args (e.g. start-dev --import-realm)
/opt/keycloak/bin/kc.sh "$@" &
KC_PID=$!

# ── Wait for Keycloak TCP port to open ───────────────────────────────────────
echo "[keycloak-init] Waiting for Keycloak to accept connections..."
until echo >/dev/tcp/localhost/8080 2>/dev/null; do sleep 2; done

# ── Wait until kcadm can authenticate (HTTP fully ready) ─────────────────────
echo "[keycloak-init] Waiting for Keycloak HTTP to be ready..."
until $KCADM config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user "$KC_ADMIN" \
  --password "$KC_PASS" > /dev/null 2>&1; do
  sleep 5
done
echo "[keycloak-init] Keycloak is ready."

# ── Promote bootstrap admin to permanent account ─────────────────────────────
ADMIN_ID=$($KCADM get users -r master \
  --query "username=${KC_ADMIN}" \
  --query "exact=true" \
  --fields id 2>/dev/null | grep -oE '"id" : "[a-f0-9-]{36}"' | head -1 | cut -d'"' -f4)

if [ -n "$ADMIN_ID" ]; then
  echo '{"attributes":{}}' > /tmp/clear-attrs.json
  $KCADM update "users/$ADMIN_ID" -r master -f /tmp/clear-attrs.json > /dev/null 2>&1
  echo "[keycloak-init] Admin '${KC_ADMIN}' promoted to permanent account."
else
  echo "[keycloak-init] Admin user not found in master realm — skipping promotion."
fi

# ── Register gmpp_role in the Gestion_du_Production user profile ─────────────
echo "[keycloak-init] Registering gmpp_role in user profile..."
cat > /tmp/profile.json << 'PROFILE_EOF'
{
  "attributes": [
    {
      "name": "username",
      "displayName": "${username}",
      "validations": {
        "length": {"min": 3, "max": 255},
        "username-prohibited-characters": {},
        "up-username-not-idn-homograph": {}
      },
      "permissions": {"view": ["admin","user"], "edit": ["admin","user"]},
      "multivalued": false
    },
    {
      "name": "email",
      "displayName": "${email}",
      "validations": {"email": {}, "length": {"max": 255}},
      "required": {"roles": ["user"]},
      "permissions": {"view": ["admin","user"], "edit": ["admin","user"]},
      "multivalued": false
    },
    {
      "name": "firstName",
      "displayName": "${firstName}",
      "validations": {"length": {"max": 255}, "person-name-prohibited-characters": {}},
      "required": {"roles": ["user"]},
      "permissions": {"view": ["admin","user"], "edit": ["admin","user"]},
      "multivalued": false
    },
    {
      "name": "lastName",
      "displayName": "${lastName}",
      "validations": {"length": {"max": 255}, "person-name-prohibited-characters": {}},
      "required": {"roles": ["user"]},
      "permissions": {"view": ["admin","user"], "edit": ["admin","user"]},
      "multivalued": false
    },
    {
      "name": "gmpp_role",
      "displayName": "GMPP Role",
      "validations": {},
      "permissions": {"view": ["admin","user"], "edit": ["admin","user"]},
      "multivalued": false
    }
  ],
  "groups": [
    {
      "name": "user-metadata",
      "displayHeader": "User metadata",
      "displayDescription": "Attributes, which refer to user metadata"
    }
  ]
}
PROFILE_EOF

PROFILE_HTTP=$($KCADM update users/profile -r "$APP_REALM" -f /tmp/profile.json 2>&1)
echo "[keycloak-init] User profile updated (result: ${PROFILE_HTTP:-ok})."

# ── Assign admin role to app admin user ──────────────────────────────────────
$KCADM add-roles -r "$APP_REALM" --uusername "$APP_USER" --rolename admin > /dev/null 2>&1
echo "[keycloak-init] Admin role assigned to '${APP_USER}'."

# ── Set gmpp_role attribute on app admin user ─────────────────────────────────
APP_ADMIN_ID=$($KCADM get users -r "$APP_REALM" \
  --query "username=${APP_USER}" \
  --query "exact=true" \
  --fields id 2>/dev/null | grep -oE '"id" : "[a-f0-9-]{36}"' | head -1 | cut -d'"' -f4)

if [ -n "$APP_ADMIN_ID" ]; then
  cat > /tmp/set-gmpp-role.json << ATTR_EOF
{
  "username": "${APP_USER}",
  "email": "admin@gmpp.local",
  "firstName": "Admin",
  "lastName": "GMPP",
  "enabled": true,
  "emailVerified": true,
  "requiredActions": [],
  "attributes": {
    "gmpp_role": ["admin"]
  }
}
ATTR_EOF
  $KCADM update "users/$APP_ADMIN_ID" -r "$APP_REALM" -f /tmp/set-gmpp-role.json > /dev/null 2>&1
  echo "[keycloak-init] gmpp_role attribute set on '${APP_USER}'."
else
  echo "[keycloak-init] App user '${APP_USER}' not found — skipping attribute set."
fi

wait $KC_PID
