/**
 * Middleware: require a specific Keycloak realm role.
 * Must be used AFTER keycloak.protect() and attachUserId.
 *
 * Usage:  router.get('/', requireRole('admin'), handler)
 */
export const requireRole = (role) => (req, res, next) => {
  const content  = req.kauth?.grant?.access_token?.content ?? {};
  const roles    = content.realm_access?.roles ?? [];
  const gmppRole = content.gmpp_role;
  if (!roles.includes(role) && gmppRole !== role) {
    return res.status(403).json({ success: false, message: `Role '${role}' requis.` });
  }
  next();
};
