<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GMPP — Créer un compte</title>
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
  <div class="right-panel" style="align-items:flex-start; overflow-y:auto;">
    <div class="form-wrapper" style="padding:40px 0;">

      <div class="auth-badge">
        <span class="badge-dot badge-dot--orange"></span>
        NOUVEAU COMPTE
      </div>

      <h2 class="form-title">Créer un compte</h2>
      <p class="form-subtitle">Rejoignez la plateforme GMPP et accédez à tous vos outils industriels.</p>

      <#if message?has_content>
      <div class="alert alert--${message.type}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>${message.summary?no_esc}</span>
      </div>
      </#if>

      <form action="${url.registrationAction}" method="post" class="login-form">

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="firstName">PRÉNOM</label>
            <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('firstName')>input-error</#if>">
              <span class="input-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </span>
              <input type="text"
                     id="firstName"
                     name="firstName"
                     class="form-input"
                     value="${register.formData.firstName!''}"
                     placeholder="Prénom"
                     autocomplete="given-name"
                     autofocus
                     tabindex="1" />
            </div>
            <#if messagesPerField?? && messagesPerField.existsError('firstName')>
            <span style="font-size:11px; color:#f87171;">${messagesPerField.get('firstName')?no_esc}</span>
            </#if>
          </div>

          <div class="form-group">
            <label class="form-label" for="lastName">NOM</label>
            <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('lastName')>input-error</#if>">
              <span class="input-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </span>
              <input type="text"
                     id="lastName"
                     name="lastName"
                     class="form-input"
                     value="${register.formData.lastName!''}"
                     placeholder="Nom de famille"
                     autocomplete="family-name"
                     tabindex="2" />
            </div>
            <#if messagesPerField?? && messagesPerField.existsError('lastName')>
            <span style="font-size:11px; color:#f87171;">${messagesPerField.get('lastName')?no_esc}</span>
            </#if>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="email">ADRESSE EMAIL</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('email')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </span>
            <input type="email"
                   id="email"
                   name="email"
                   class="form-input"
                   value="${register.formData.email!''}"
                   placeholder="votre@email.com"
                   autocomplete="email"
                   tabindex="3" />
          </div>
          <#if messagesPerField?? && messagesPerField.existsError('email')>
          <span style="font-size:11px; color:#f87171;">${messagesPerField.get('email')?no_esc}</span>
          </#if>
        </div>

        <#if !realm.registrationEmailAsUsername>
        <div class="form-group">
          <label class="form-label" for="username">NOM D'UTILISATEUR</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('username')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <input type="text"
                   id="username"
                   name="username"
                   class="form-input"
                   value="${register.formData.username!''}"
                   placeholder="nom.utilisateur"
                   autocomplete="username"
                   tabindex="4" />
          </div>
          <#if messagesPerField?? && messagesPerField.existsError('username')>
          <span style="font-size:11px; color:#f87171;">${messagesPerField.get('username')?no_esc}</span>
          </#if>
        </div>
        </#if>

        <div class="form-group">
          <label class="form-label" for="password">MOT DE PASSE</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('password','password-confirm')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </span>
            <input type="password"
                   id="password"
                   name="password"
                   class="form-input"
                   placeholder="Mot de passe"
                   autocomplete="new-password"
                   tabindex="5" />
            <button type="button" class="input-toggle" onclick="togglePwd('password','eye1-open','eye1-closed')" tabindex="-1" aria-label="Afficher">
              <svg id="eye1-open" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
              </svg>
              <svg id="eye1-closed" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="password-confirm">CONFIRMER LE MOT DE PASSE</label>
          <div class="input-wrapper <#if messagesPerField?? && messagesPerField.existsError('password-confirm')>input-error</#if>">
            <span class="input-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>
              </svg>
            </span>
            <input type="password"
                   id="password-confirm"
                   name="password-confirm"
                   class="form-input"
                   placeholder="Confirmer le mot de passe"
                   autocomplete="new-password"
                   tabindex="6" />
            <button type="button" class="input-toggle" onclick="togglePwd('password-confirm','eye2-open','eye2-closed')" tabindex="-1" aria-label="Afficher">
              <svg id="eye2-open" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
              </svg>
              <svg id="eye2-closed" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            </button>
          </div>
          <#if messagesPerField?? && messagesPerField.existsError('password-confirm')>
          <span style="font-size:11px; color:#f87171;">${messagesPerField.get('password-confirm')?no_esc}</span>
          </#if>
        </div>

        <button type="submit" class="btn-primary" tabindex="7">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="8.5" cy="7" r="4"/>
            <line x1="20" y1="8" x2="20" y2="14"/>
            <line x1="23" y1="11" x2="17" y2="11"/>
          </svg>
          Créer mon compte
        </button>

      </form>

      <p class="register-link-text">
        Déjà un compte ?
        <a href="${url.loginUrl}" class="register-link">Se connecter</a>
      </p>

    </div>
  </div>

</div>

<script>
  function togglePwd(inputId, openId, closedId) {
    var input  = document.getElementById(inputId);
    var open   = document.getElementById(openId);
    var closed = document.getElementById(closedId);
    if (input.type === 'password') {
      input.type = 'text'; open.style.display = 'none'; closed.style.display = 'block';
    } else {
      input.type = 'password'; open.style.display = 'block'; closed.style.display = 'none';
    }
  }
</script>
</body>
</html>
