import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import session from 'express-session';

// Config
import { connectDB } from './config/mongoConn.js';
import { keycloak, memoryStore } from './config/keycloak.js';

// Middleware
import { bearerAuth } from './Middleware/bearerAuth.js';
import { attachUserId } from './Middleware/attachUserId.js';
import { errorHandler, notFound } from './Middleware/errorHandler.js';

// Routers

import articleRoute from './routers/articleRoute.js';
import nomenclatureRoute from './routers/nomenclatureRoute.js';
import ressourceRoute from './routers/ressourceRoute.js';
import gammeRoute from './routers/gammeRoute.js';
import picRoute from './routers/picRoute.js';
import pdpRoute from './routers/pdpRoute.js';
import commandeRoute from './routers/commandeRoute.js';
import stockRoute from './routers/stockRoute.js';
import cbnRoute from './routers/cbnRoute.js';
import ofRoute from './routers/ofRoute.js';
import oaRoute from './routers/oaRoute.js';
import suiviRoute from './routers/suiviRoute.js';
import receptionRoute from './routers/receptionRoute.js';
import reportingRoute from './routers/reportingRoute.js';
import comptabiliteRoute from './routers/comptabiliteRoute.js';
import usersRoute from './routers/usersRoute.js';

// ─── Connect to MongoDB ────────────────────────────────────────────────────
connectDB();

const app = express();
const PORT = process.env.PORT;

// ─── Global middleware ─────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── Session + Keycloak ────────────────────────────────────────────────────
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'mrp-secret-change-me',
    resave: false,
    saveUninitialized: true,
    store: memoryStore,
  })
);
app.use(keycloak.middleware());

// ─── Public routes (no auth) ───────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));



// ─── Protected routes ──────────────────────────────────────────────────────
app.use(bearerAuth, attachUserId);

// Données de base
app.use('/api/articles',      articleRoute);
app.use('/api/nomenclatures', nomenclatureRoute);
app.use('/api/ressources',    ressourceRoute);
app.use('/api/gammes',        gammeRoute);

// Planification
app.use('/api/pic',           picRoute);
app.use('/api/pdp',           pdpRoute);
app.use('/api/commandes',     commandeRoute);

// Stock
app.use('/api/stocks',        stockRoute);

// CBN / MRP engine
app.use('/api/cbn',           cbnRoute);

// Exécution
app.use('/api/of',            ofRoute);
app.use('/api/oa',            oaRoute);
app.use('/api/suivi',         suiviRoute);
app.use('/api',               receptionRoute);   // mounts /api/receptions + /api/livraisons

// Reporting + Comptabilité (admin/controleur role suggested)
app.use('/api/reporting',     reportingRoute);
app.use('/api/comptabilite',  comptabiliteRoute);

// User management (admin only — role checked inside route)
app.use('/api/users',         usersRoute);

// ─── Error handling ────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start server after DB ready ──────────────────────────────────────────
mongoose.connection.once('open', () => {
  console.log(' Connected to MongoDB');
  app.listen(PORT, () => {
    console.log(` Server running on port ${PORT}`);
  });
});

mongoose.connection.on('error', (err) => {
  console.error(' MongoDB connection error:', err);
});