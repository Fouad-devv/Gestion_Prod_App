import jwt from 'jsonwebtoken';

// Env vars read at module load time (before dotenv.config in app.js) — must have fallbacks.
// Docker sets these via docker-compose env; locally they come from .env after dotenv runs.
const KC_URL   = process.env.KEYCLOAK_INTERNAL_URL || process.env.KEYCLOAK_URL || 'http://localhost:8081';
const KC_REALM = process.env.KEYCLOAK_REALM || 'Gestion_du_Production';

let cachedCert   = null;
let certFetchedAt = 0;
const CERT_TTL   = 60 * 60 * 1000; // re-fetch public key every hour

async function getSigningCert() {
  if (cachedCert && Date.now() - certFetchedAt < CERT_TTL) return cachedCert;

  const url = `${KC_URL}/realms/${KC_REALM}/protocol/openid-connect/certs`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`JWKS fetch failed: ${res.status} ${url}`);

  const { keys } = await res.json();
  const sigKey = keys.find(k => k.use === 'sig' && k.alg === 'RS256' && k.x5c?.[0]);
  if (!sigKey) throw new Error('No RS256 signing key with x5c found in JWKS');

  cachedCert    = `-----BEGIN CERTIFICATE-----\n${sigKey.x5c[0]}\n-----END CERTIFICATE-----`;
  certFetchedAt = Date.now();
  return cachedCert;
}

export const bearerAuth = async (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentification requise.' });
  }

  const token = auth.slice(7);
  try {
    const cert    = await getSigningCert();
    const payload = jwt.verify(token, cert, { algorithms: ['RS256'] });

    // Populate req.kauth in the same shape keycloak-connect uses,
    // so requireRole and attachUserId work without changes.
    req.kauth = { grant: { access_token: { content: payload } } };
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Token invalide.', detail: err.message });
  }
};
