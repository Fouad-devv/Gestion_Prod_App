/**
 * Keycloak Admin REST API helper.
 * Uses master-realm admin credentials (admin-cli) to obtain an admin token.
 * This works with public clients — no service account needed on ClientGP.
 *
 * Required in .env:
 *   KEYCLOAK_URL=http://localhost:8081
 *   KEYCLOAK_REALM=Gestion_du_Production
 *   KEYCLOAK_ADMIN_USER=admin          ← your Keycloak admin username
 *   KEYCLOAK_ADMIN_PASS=admin          ← your Keycloak admin password
 */
import axios from 'axios';

// Use internal URL for server-to-server admin API calls (avoids host.docker.internal issues)
const KC_URL = process.env.KEYCLOAK_INTERNAL_URL || process.env.KEYCLOAK_URL || 'http://localhost:8081';
const REALM  = process.env.KEYCLOAK_REALM || 'Gestion_du_Production';

const ADMIN_BASE  = `${KC_URL}/admin/realms/${REALM}`;
const TOKEN_URL   = `${KC_URL}/realms/master/protocol/openid-connect/token`;

let _token   = null;
let _expires = 0;

/** Get (or refresh) master-realm admin token via admin-cli */
async function getAdminToken() {
  if (_token && Date.now() < _expires) return _token;

  const params = new URLSearchParams({
    grant_type: 'password',
    client_id:  'admin-cli',
    username:   process.env.KEYCLOAK_ADMIN_USER,
    password:   process.env.KEYCLOAK_ADMIN_PASS,
  });

  const res = await axios.post(TOKEN_URL, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  _token   = res.data.access_token;
  _expires = Date.now() + (res.data.expires_in - 30) * 1000;
  return _token;
}

/** Axios instance that auto-injects the admin Bearer token */
export async function adminApi() {
  const token = await getAdminToken();
  return axios.create({
    baseURL: ADMIN_BASE,
    headers: { Authorization: `Bearer ${token}` },
  });
}

export { ADMIN_BASE };
