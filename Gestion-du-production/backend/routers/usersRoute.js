/**
 * /api/users  — Keycloak user management (admin only)
 *
 * GET    /api/users              list all users
 * GET    /api/users/:id          get one user
 * POST   /api/users              create user (+ optional password + roles)
 * PUT    /api/users/:id          update user (name, email, enabled)
 * DELETE /api/users/:id          delete user
 * GET    /api/users/:id/roles    get roles assigned to user
 * POST   /api/users/:id/roles    assign realm roles to user
 * DELETE /api/users/:id/roles    remove realm roles from user
 * GET    /api/users/realm-roles  list all available realm roles
 */

import express from 'express';
import { adminApi } from '../config/keycloakAdmin.js';
import { requireRole } from '../Middleware/requireRole.js';

const router = express.Router();

// All routes require admin role
router.use(requireRole('admin'));

// ── helpers ────────────────────────────────────────────────────────────────
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    // Don't forward 401/403 from Keycloak Admin API — those are server-side config errors
    const upstreamStatus = err.response?.status;
    const status = (upstreamStatus === 401 || upstreamStatus === 403) ? 500 : (upstreamStatus ?? 500);
    const message = err.response?.data?.errorMessage
      ?? err.response?.data?.error_description
      ?? err.response?.data?.error
      ?? err.message;
    console.error('[Users API error]', status, message);
    res.status(status).json({ success: false, message });
  }
};

// ── GET /api/users ─────────────────────────────────────────────────────────
router.get('/', handle(async (req, res) => {
  const api = await adminApi();
  const { search = '', first = 0, max = 50 } = req.query;
  const params = { first: Number(first), max: Number(max) };
  if (search) params.search = search;
  const { data } = await api.get('/users', { params });
  res.json({ success: true, data });
}));

// ── GET /api/users/realm-roles ─────────────────────────────────────────────
router.get('/realm-roles', handle(async (req, res) => {
  const api = await adminApi();
  const { data } = await api.get('/roles');
  // Keep only custom roles — exclude all built-in Keycloak roles
  const BUILTIN = ['offline_access', 'uma_authorization'];
  const filtered = data.filter(r =>
    !BUILTIN.includes(r.name) &&
    !r.name.startsWith('default-roles-')
  );
  res.json({ success: true, data: filtered });
}));

// ── GET /api/users/:id ─────────────────────────────────────────────────────
router.get('/:id', handle(async (req, res) => {
  const api = await adminApi();
  const { data } = await api.get(`/users/${req.params.id}`);
  res.json({ success: true, data });
}));

// ── POST /api/users ────────────────────────────────────────────────────────
router.post('/', handle(async (req, res) => {
  const api = await adminApi();
  const { firstName, lastName, email, username, password, enabled = true, roles = [] } = req.body;

  if (!username || !email) {
    return res.status(400).json({ success: false, message: 'username et email requis.' });
  }

  // 1. Create user
  const createRes = await api.post('/users', {
    username,
    email,
    firstName,
    lastName,
    enabled,
    emailVerified: true,
  });

  // Keycloak returns the new user URL in Location header
  const location = createRes.headers?.location ?? '';
  const newId = location.split('/').pop();

  // 2. Set password if provided
  if (password) {
    await api.put(`/users/${newId}/reset-password`, {
      type:      'password',
      value:     password,
      temporary: false,
    });
  }

  // 3. Assign realm roles if provided
  if (roles.length > 0) {
    const { data: allRoles } = await api.get('/roles');
    const toAssign = allRoles.filter(r => roles.includes(r.name));
    if (toAssign.length > 0) {
      await api.post(`/users/${newId}/role-mappings/realm`, toAssign);
    }
    // Keep gmpp_role attribute in sync (used by token mapper in KC 26)
    const topRole = ['admin', 'controleur', 'editor', 'user'].find(r => roles.includes(r));
    if (topRole) {
      await api.put(`/users/${newId}`, { username, email, firstName, lastName, enabled, emailVerified: true, attributes: { gmpp_role: [topRole] } });
    }
  }

  const { data: created } = await api.get(`/users/${newId}`);
  res.status(201).json({ success: true, data: created });
}));

// ── PUT /api/users/:id ─────────────────────────────────────────────────────
router.put('/:id', handle(async (req, res) => {
  const api = await adminApi();
  const { firstName, lastName, email, username, enabled } = req.body;

  await api.put(`/users/${req.params.id}`, {
    firstName,
    lastName,
    email,
    username,
    enabled,
  });

  const { data } = await api.get(`/users/${req.params.id}`);
  res.json({ success: true, data });
}));

// ── DELETE /api/users/:id ──────────────────────────────────────────────────
router.delete('/:id', handle(async (req, res) => {
  const api = await adminApi();
  await api.delete(`/users/${req.params.id}`);
  res.json({ success: true, message: 'Utilisateur supprimé.' });
}));

// ── GET /api/users/:id/roles ───────────────────────────────────────────────
router.get('/:id/roles', handle(async (req, res) => {
  const api = await adminApi();
  const { data } = await api.get(`/users/${req.params.id}/role-mappings/realm`);
  const BUILTIN = ['offline_access', 'uma_authorization'];
  const filtered = data.filter(r =>
    !BUILTIN.includes(r.name) &&
    !r.name.startsWith('default-roles-')
  );
  res.json({ success: true, data: filtered });
}));

// ── POST /api/users/:id/roles  (assign roles) ─────────────────────────────
router.post('/:id/roles', handle(async (req, res) => {
  const api = await adminApi();
  const { roles } = req.body; // array of role names: ["admin", "user"]

  const { data: allRoles } = await api.get('/roles');
  const toAssign = allRoles.filter(r => roles.includes(r.name));

  if (!toAssign.length) {
    return res.status(400).json({ success: false, message: 'Aucun rôle valide trouvé.' });
  }

  await api.post(`/users/${req.params.id}/role-mappings/realm`, toAssign);

  // Keep gmpp_role attribute in sync
  const topRole = ['admin', 'controleur', 'editor', 'user'].find(r => roles.includes(r));
  if (topRole) {
    const { data: u } = await api.get(`/users/${req.params.id}`);
    await api.put(`/users/${req.params.id}`, { ...u, attributes: { ...(u.attributes || {}), gmpp_role: [topRole] } });
  }

  res.json({ success: true, message: 'Rôles assignés.' });
}));

// ── DELETE /api/users/:id/roles  (remove roles) ───────────────────────────
router.delete('/:id/roles', handle(async (req, res) => {
  const api = await adminApi();
  const { roles } = req.body; // array of role names to remove

  const { data: allRoles } = await api.get('/roles');
  const toRemove = allRoles.filter(r => roles.includes(r.name));

  await api.delete(`/users/${req.params.id}/role-mappings/realm`, { data: toRemove });
  res.json({ success: true, message: 'Rôles retirés.' });
}));

// ── POST /api/users/:id/reset-password ────────────────────────────────────
router.post('/:id/reset-password', handle(async (req, res) => {
  const api = await adminApi();
  const { password, temporary = false } = req.body;
  if (!password) return res.status(400).json({ success: false, message: 'password requis.' });

  await api.put(`/users/${req.params.id}/reset-password`, {
    type: 'password',
    value: password,
    temporary,
  });
  res.json({ success: true, message: 'Mot de passe réinitialisé.' });
}));

export default router;
