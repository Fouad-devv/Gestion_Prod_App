<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GMPP — Information</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${url.resourcesPath}/css/login.css">
</head>
<body>
<div class="gmpp-layout">

  <!-- ── LEFT PANEL ────────────────────────────────────────────────────── -->
  <div class="left-panel">
    <div class="left-content">

      <div class="logo-row">
        <div class="logo-mark">
          <div class="logo-dot">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
          </div>
          <span class="logo-name">GMPP</span>
          <span class="logo-version">V2.0</span>
        </div>
        <div class="sso-badge">
          <span class="badge-dot"></span>
          ACCÈS SÉCURISÉ — SSO KEYCLOAK
        </div>
      </div>

      <h1 class="hero-title">
        Bienvenue sur<br>
        la plateforme<br>
        <span class="gradient-text">industrielle</span>
      </h1>

      <p class="hero-desc">
        Gérez votre parc machines, planifiez vos interventions<br>
        et pilotez vos KPIs.
      </p>

      <div class="features-list">
        <div class="feature-item">
          <div class="feature-icon feature-icon--gear">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </div>
          <span>Gestion complète du parc machines</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon feature-icon--calendar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
              <polyline points="9 16 11 18 15 14"/>
            </svg>
          </div>
          <span>Planification préventive intelligente</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon feature-icon--chart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
              <line x1="2" y1="20" x2="22" y2="20"/>
            </svg>
          </div>
          <span>Tableaux de bord &amp; KPIs temps réel</span>
        </div>
        <div class="feature-item">
          <div class="feature-icon feature-icon--lock">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <span>Accès role-based sécurisé JWT</span>
        </div>
      </div>

    </div>
  </div>

  <!-- ── RIGHT PANEL ───────────────────────────────────────────────────── -->
  <div class="right-panel">
    <div class="form-wrapper">

      <div class="page-icon page-icon--green">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>

      <h2 class="form-title">
        <#if message?has_content && message.type == 'error'>
          Attention
        <#elseif message?has_content && message.type == 'warning'>
          Avertissement
        <#else>
          Opération réussie
        </#if>
      </h2>

      <#if message?has_content>
      <p class="info-text">${message.summary?no_esc}</p>
      </#if>

      <#if requiredActions?has_content>
      <div style="background:rgba(249,115,22,.06); border:1px solid rgba(249,115,22,.2); border-radius:10px; padding:16px 20px; margin-bottom:24px;">
        <p style="font-size:13px; font-weight:600; color:#f97316; margin-bottom:10px;">Actions requises :</p>
        <ul style="list-style:none; display:flex; flex-direction:column; gap:8px;">
          <#list requiredActions as action>
          <li style="display:flex; align-items:center; gap:8px; font-size:13px; color:#9ca3af;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
            ${action?no_esc}
          </li>
          </#list>
        </ul>
      </div>
      </#if>

      <#if actionUri?has_content>
      <a href="${actionUri}" class="btn-primary" style="text-decoration:none;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
        Continuer
      </a>
      <#elseif skipLink??>
      <a href="${url.loginUrl}" class="btn-primary" style="text-decoration:none;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
          <polyline points="10 17 15 12 10 7"/>
          <line x1="15" y1="12" x2="3" y2="12"/>
        </svg>
        Se connecter
      </a>
      <#else>
      <a href="${url.loginUrl}" class="btn-secondary" style="text-decoration:none; margin-top:8px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        Retour à la connexion
      </a>
      </#if>

    </div>
  </div>

</div>
</body>
</html>
