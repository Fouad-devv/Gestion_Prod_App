<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GMPP — Connexion</title>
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

      <div class="auth-badge">
        <span class="badge-dot badge-dot--orange"></span>
        AUTHENTIFICATION SÉCURISÉE
      </div>

      <h2 class="form-title">Connexion</h2>
      <p class="form-subtitle">Entrez vos identifiants pour accéder à la plateforme GMPP.</p>

      <#if message?has_content>
      <div class="alert alert--${message.type}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>${message.summary?no_esc}</span>
      </div>
      </#if>

      <form action="${url.loginAction}" method="post" class="login-form">

        <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>/>

        <#if !(usernameHidden!false)>
        <div class="form-group">
          <label class="form-label" for="username">NOM D'UTILISATEUR</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('username','password')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <input type="text"
                   id="username"
                   name="username"
                   class="form-input"
                   value="${login.username!''}"
                   placeholder="Nom d'utilisateur"
                   autocomplete="username"
                   autofocus
                   tabindex="1" />
          </div>
        </div>
        </#if>

        <div class="form-group">
          <label class="form-label" for="password">MOT DE PASSE</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('username','password')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </span>
            <input type="password"
                   id="password"
                   name="password"
                   class="form-input"
                   placeholder="••••••••••"
                   autocomplete="current-password"
                   tabindex="2" />
            <button type="button" class="input-toggle" onclick="togglePwd()" tabindex="-1" aria-label="Afficher le mot de passe">
              <svg id="eye-open" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              <svg id="eye-closed" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="form-options">
          <#if realm.rememberMe>
          <label class="checkbox-label" tabindex="3">
            <input type="checkbox" id="rememberMe" name="rememberMe" <#if login.rememberMe??>checked</#if> />
            <span class="checkbox-custom"></span>
            <span class="checkbox-text">Se souvenir de moi</span>
          </label>
          <#else>
          <div></div>
          </#if>

          <#if realm.resetPasswordAllowed>
          <a href="${url.loginResetCredentialsUrl}" class="forgot-link" tabindex="4">Mot de passe oublié ?</a>
          </#if>
        </div>

        <button type="submit" class="btn-primary" tabindex="5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
            <polyline points="10 17 15 12 10 7"/>
            <line x1="15" y1="12" x2="3" y2="12"/>
          </svg>
          Se connecter
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>

      </form>

      <div class="security-text">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        Connexion sécurisée via Keycloak SSO · OAuth 2.0 / JWT
      </div>

      <div class="status-badges">
        <span class="status-badge status-badge--active"><span class="status-dot"></span>Système actif</span>
        <span class="status-badge status-badge--orange"><span class="status-dot"></span>98% disponibilité</span>
        <span class="status-badge status-badge--blue"><span class="status-dot"></span>Sécurisé JWT</span>
      </div>

      <#if realm.registrationAllowed>
      <p class="register-link-text">
        Pas encore de compte ?
        <a href="${url.registrationUrl}" class="register-link">Créer un compte</a>
      </p>
      </#if>

    </div>
  </div>

</div>

<script>
  function togglePwd() {
    var input = document.getElementById('password');
    var open  = document.getElementById('eye-open');
    var closed = document.getElementById('eye-closed');
    if (input.type === 'password') {
      input.type = 'text';
      open.style.display = 'none';
      closed.style.display = 'block';
    } else {
      input.type = 'password';
      open.style.display = 'block';
      closed.style.display = 'none';
    }
  }
</script>
</body>
</html>
