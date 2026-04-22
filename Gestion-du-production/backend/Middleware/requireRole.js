/**
 * Middleware: require a specific Keycloak realm role.
 * Must be used AFTER keycloak.protect() and attachUserId.
 *
 * Usage:  router.get('/', requireRole('admin'), handler)
 */
export const requireRole = (role) => (req, res, next) => {
  const roles = req.kauth?.grant?.access_token?.content?.realm_access?.roles ?? [];
  if (!roles.includes(role)) {
    return res.status(403).json({ success: false, message: `Role '${role}' requis.` });
  }
  next();
};
