// Middleware/errorHandler.js
export const errorHandler = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ${err.stack}`);

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation échouée', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'ID invalide' });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Valeur en double',
      detail: err.keyValue,
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Erreur serveur interne',
  });
};

// Middleware/notFound.js
export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} non trouvée` });
};