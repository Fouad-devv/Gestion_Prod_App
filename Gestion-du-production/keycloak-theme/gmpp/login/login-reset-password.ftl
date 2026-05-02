<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GMPP — Mot de passe oublié</title>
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

      <div class="page-icon page-icon--orange">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
          <circle cx="12" cy="16" r="1" fill="currentColor"/>
        </svg>
      </div>

      <h2 class="form-title">Mot de passe oublié ?</h2>
      <p class="form-subtitle">
        Entrez votre
        <#if realm.loginWithEmailAllowed && !realm.registrationEmailAsUsername>
          identifiant ou adresse email
        <#elseif realm.loginWithEmailAllowed>
          adresse email
        <#else>
          nom d'utilisateur
        </#if>
        et nous vous enverrons un lien de réinitialisation.
      </p>

      <#if message?has_content>
      <div class="alert alert--${message.type}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <#if message.type == 'success'>
          <polyline points="20 6 9 17 4 12"/>
          <#else>
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </#if>
        </svg>
        <span>${message.summary?no_esc}</span>
      </div>
      </#if>

      <form action="${url.loginAction}" method="post" class="login-form">

        <div class="form-group">
          <label class="form-label" for="username">
            <#if realm.loginWithEmailAllowed && !realm.registrationEmailAsUsername>
              IDENTIFIANT OU EMAIL
            <#elseif realm.loginWithEmailAllowed>
              ADRESSE EMAIL
            <#else>
              NOM D'UTILISATEUR
            </#if>
          </label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('username')>input-error</#if>">
            <span class="input-icon">
              <#if realm.loginWithEmailAllowed>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <#else>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              </#if>
            </span>
            <input type="text"
                   id="username"
                   name="username"
                   class="form-input"
                   value="${auth.attemptedUsername!''}"
                   placeholder="<#if realm.loginWithEmailAllowed>votre@email.com<#else>Nom d'utilisateur</#if>"
                   autocomplete="<#if realm.loginWithEmailAllowed>email<#else>username</#if>"
                   autofocus
                   tabindex="1" />
          </div>
        </div>

        <button type="submit" class="btn-primary" tabindex="2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
          Envoyer le lien de réinitialisation
        </button>

      </form>

      <div style="text-align:center; margin-top:24px;">
        <a href="${url.loginUrl}" class="back-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Retour à la connexion
        </a>
      </div>

      <div class="security-text" style="margin-top:28px;">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        Lien valable 30 minutes · Connexion sécurisée GMPP
      </div>

    </div>
  </div>

</div>
</body>
</html>
