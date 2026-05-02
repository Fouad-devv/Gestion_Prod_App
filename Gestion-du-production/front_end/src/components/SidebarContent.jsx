import { useState } from "react";
import { useKeycloak } from "@react-keycloak/web";
import { Icon, Icons } from "../components/ui/Icons";
import { NAV_SECTIONS } from "../Config/Navigation";

const ROLE_STYLE = {
  admin: {
    label: "Administrateur",
    dot:   "bg-red-400",
    badge: "text-red-400 bg-red-400/10 border border-red-400/25",
    icon:  "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  },
  user: {
    label: "Utilisateur",
    dot:   "bg-sky-400",
    badge: "text-sky-400 bg-sky-400/10 border border-sky-400/25",
    icon:  "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
  default: {
    label: "Utilisateur",
    dot:   "bg-zinc-500",
    badge: "text-zinc-400 bg-zinc-700/40 border border-zinc-600",
    icon:  "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
};

export default function SidebarContent({ sidebarOpen, setSidebarOpen, setPage, page, setMobileSidebar }) {
  const { keycloak } = useKeycloak();
  const [profileOpen, setProfileOpen] = useState(false);

  // Prefer access token parsed (where roles are usually present), fall back to tokenParsed/idTokenParsed
  const tokenParsed = keycloak?.accessTokenParsed || keycloak?.tokenParsed || keycloak?.idTokenParsed || {};
  const username = tokenParsed.preferred_username || tokenParsed.name || tokenParsed.given_name || tokenParsed.email || tokenParsed.sub || "Utilisateur";
  const email    = tokenParsed.email || "";

  // gmpp_role is a custom claim set by Keycloak attribute mapper (most reliable in KC 26)
  // realm_access.roles is the standard OIDC claim (may also be present)
  const gmppRole  = tokenParsed.gmpp_role;
  const realmRoles = tokenParsed.realm_access?.roles || [];
  const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID;
  const clientRoles = tokenParsed.resource_access?.[clientId]?.roles || [];
  const isAdmin = gmppRole === "admin" || realmRoles.includes("admin") || clientRoles.includes("admin");

  const hasUserRole = gmppRole === "user" || realmRoles.includes("user") || clientRoles.includes("user");
  const roleKey   = isAdmin ? "admin" : hasUserRole ? "user" : "default";
  const roleStyle = ROLE_STYLE[roleKey];

  return (
    <nav className="flex flex-col h-full">
      {/* Logo + collapse toggle */}
      <div className="px-4 py-5 border-b border-zinc-800 flex items-center gap-3">
        <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center flex-shrink-0">
          <Icon d={Icons.wheel} size={18} className="text-zinc-950" />
        </div>
        {sidebarOpen && (
          <div className="flex-1">
            <p className="text-sm font-bold text-white tracking-tight">WheelMRP</p>
            <p className="text-xs text-zinc-500">Gestion de production</p>
          </div>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="hidden lg:flex w-6 h-6 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-all flex-shrink-0"
          title={sidebarOpen ? "Réduire" : "Agrandir"}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`transition-transform duration-300 ${sidebarOpen ? "" : "rotate-180"}`}>
            <path d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5 scrollbar-none">
        {NAV_SECTIONS.filter(s => !s.adminOnly || isAdmin).map((section) => (
          <div key={section.title}>
            {sidebarOpen && (
              <p className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-2 px-2">
                {section.title}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.filter(item => !item.adminOnly || isAdmin).map((item) => {
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setPage(item.id); setMobileSidebar(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                      active
                        ? "bg-amber-500/15 text-amber-400 font-medium"
                        : "text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800"
                    }`}
                  >
                    <Icon d={Icons[item.icon]} size={16} className="flex-shrink-0" />
                    {sidebarOpen && <span className="truncate">{item.label}</span>}
                    {active && sidebarOpen && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-zinc-800">

        {/* Profile card */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-800/70 transition-all text-sm group"
          >
            {/* Avatar with online dot */}
            <div className="relative flex-shrink-0">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-zinc-950 ${isAdmin ? "bg-gradient-to-br from-amber-400 to-orange-500" : "bg-gradient-to-br from-sky-400 to-blue-500"}`}>
                {username[0]?.toUpperCase()}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border-2 border-zinc-900 ${roleStyle.dot}`} />
            </div>

            {sidebarOpen && (
              <div className="flex-1 text-left overflow-hidden">
                <p className="text-zinc-100 text-sm font-semibold truncate leading-tight">{username}</p>
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-px rounded-full mt-0.5 ${roleStyle.badge}`}>
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d={roleStyle.icon} />
                  </svg>
                  {roleStyle.label}
                </span>
              </div>
            )}

            {sidebarOpen && (
              <Icon
                d={Icons.chevron}
                size={12}
                className={`text-zinc-600 group-hover:text-zinc-400 transition-transform duration-200 ${profileOpen ? "rotate-90" : ""}`}
              />
            )}
          </button>

          {/* Dropdown */}
          {profileOpen && (
            <div className={`absolute bottom-full mb-2 bg-zinc-800/95 backdrop-blur border border-zinc-700/60 rounded-xl shadow-2xl overflow-hidden ${sidebarOpen ? "left-0 right-0" : "left-12 w-44"}`}>
              {/* User info header */}
              {sidebarOpen && (
                <div className="px-4 py-3 border-b border-zinc-700/50">
                  <p className="text-zinc-300 text-xs font-semibold truncate">{username}</p>
                  <p className="text-zinc-500 text-xs truncate mt-0.5">{email}</p>
                </div>
              )}
              <button
                onClick={() => keycloak.logout({ redirectUri: window.location.origin })}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-all"
              >
                <Icon d={Icons.logout} size={15} />
                <span>Déconnexion</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </nav>
  );
}
