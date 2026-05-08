import { useEffect, useState } from "react";
import { useKeycloak } from "@react-keycloak/web";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Badge } from "../../components/ui/Badge";
import { Btn, Input, Select } from "../../components/ui/Form";

const EMPTY_FORM = {
  username: "", email: "", firstName: "", lastName: "",
  password: "", enabled: true, roles: [],
};

const ROLE_COLORS = {
  admin:        "text-red-400 bg-red-400/10 border border-red-400/30",
  user:         "text-sky-400 bg-sky-400/10 border border-sky-400/30",
  default:      "text-zinc-400 bg-zinc-700/40 border border-zinc-600",
};

function RolePill({ name }) {
  const cls = ROLE_COLORS[name] ?? ROLE_COLORS.default;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>
      {name}
    </span>
  );
}

export default function Users() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [users, setUsers]           = useState([]);
  const [realmRoles, setRealmRoles] = useState([]);
  const [userRoles, setUserRoles]   = useState({});   // { userId: [roleName, ...] }
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");

  const [modal, setModal]         = useState(false);   // create / edit
  const [pwdModal, setPwdModal]   = useState(null);    // userId
  const [editTarget, setEditTarget] = useState(null);  // null = create
  const [form, setForm]           = useState({ ...EMPTY_FORM });
  const [newPwd, setNewPwd]       = useState("");
  const [saving, setSaving]       = useState(false);

  // ── fetch ────────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        axiosPrivate.get("/api/users?max=100"),
        axiosPrivate.get("/api/users/realm-roles"),
      ]);
      const us = usersRes.data.data ?? [];
      setUsers(us);
      setRealmRoles(rolesRes.data.data ?? []);

      // Fetch roles for each user in parallel
      const roleMap = {};
      await Promise.all(us.map(async (u) => {
        try {
          const r = await axiosPrivate.get(`/api/users/${u.id}/roles`);
          roleMap[u.id] = (r.data.data ?? []).map(ro => ro.name);
        } catch { roleMap[u.id] = []; }
      }));
      setUserRoles(roleMap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchAll();
  }, [initialized, keycloak.authenticated]);

  // ── modal helpers ────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    setForm({ ...EMPTY_FORM });
    setModal(true);
  };

  const openEdit = (u) => {
    setEditTarget(u);
    setForm({
      username:  u.username  ?? "",
      email:     u.email     ?? "",
      firstName: u.firstName ?? "",
      lastName:  u.lastName  ?? "",
      password:  "",
      enabled:   u.enabled ?? true,
      roles:     userRoles[u.id] ?? [],
    });
    setModal(true);
  };

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const toggleRole = (name) =>
    setField("roles", form.roles.includes(name)
      ? form.roles.filter(r => r !== name)
      : [...form.roles, name]);

  // ── save (create / edit) ─────────────────────────────────────────────────
  const save = async () => {
    if (!form.username || !form.email) return alert("Username et email requis.");
    setSaving(true);
    try {
      if (editTarget) {
        // Update user fields
        await axiosPrivate.put(`/api/users/${editTarget.id}`, {
          username:  form.username,
          email:     form.email,
          firstName: form.firstName,
          lastName:  form.lastName,
          enabled:   form.enabled,
        });
        // Reset password if filled
        if (form.password) {
          await axiosPrivate.post(`/api/users/${editTarget.id}/reset-password`, {
            password: form.password, temporary: false,
          });
        }
        // Sync roles: remove old, add new
        const current = userRoles[editTarget.id] ?? [];
        const toRemove = current.filter(r => !form.roles.includes(r));
        const toAdd    = form.roles.filter(r => !current.includes(r));
        if (toRemove.length) await axiosPrivate.delete(`/api/users/${editTarget.id}/roles`, { data: { roles: toRemove } });
        if (toAdd.length)    await axiosPrivate.post(`/api/users/${editTarget.id}/roles`, { roles: toAdd });
      } else {
        await axiosPrivate.post("/api/users", {
          username:  form.username,
          email:     form.email,
          firstName: form.firstName,
          lastName:  form.lastName,
          password:  form.password,
          enabled:   form.enabled,
          roles:     form.roles,
        });
      }
      setModal(false);
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── delete ───────────────────────────────────────────────────────────────
  const deleteUser = async (u) => {
    if (!confirm(`Supprimer l'utilisateur "${u.username}" ?`)) return;
    try {
      await axiosPrivate.delete(`/api/users/${u.id}`);
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // ── reset password ───────────────────────────────────────────────────────
  const resetPwd = async () => {
    if (!newPwd) return alert("Entrez un mot de passe.");
    try {
      await axiosPrivate.post(`/api/users/${pwdModal}/reset-password`, { password: newPwd, temporary: false });
      setPwdModal(null);
      setNewPwd("");
      alert("Mot de passe réinitialisé.");
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // ── filter ───────────────────────────────────────────────────────────────
  const filtered = users.filter(u =>
    !search ||
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  // ── guard ────────────────────────────────────────────────────────────────
  const tp = keycloak?.tokenParsed || {};
  const isAdmin = tp.gmpp_role === "admin" || keycloak.hasRealmRole("admin");
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64 text-zinc-500">
        Accès réservé aux administrateurs.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Gestion des utilisateurs"
        subtitle="Créer, modifier et gérer les accès utilisateurs"
        action={<Btn onClick={openCreate}>+ Nouvel utilisateur</Btn>}
      />

      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Rechercher par nom, email, username…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-max">
              <thead>
                <tr className="border-b border-zinc-800">
                  {["Utilisateur", "Nom complet", "Email", "Rôles", "Statut", "Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xs font-bold text-amber-400 flex-shrink-0">
                          {u.username?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-mono text-zinc-200 text-xs">{u.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {u.firstName || u.lastName ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() : <span className="text-zinc-600">—</span>}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">{u.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(userRoles[u.id] ?? []).length === 0
                          ? <span className="text-zinc-600 text-xs">Aucun</span>
                          : (userRoles[u.id] ?? []).map(r => <RolePill key={r} name={r} />)
                        }
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${u.enabled ? "text-emerald-400 bg-emerald-400/10" : "text-zinc-500 bg-zinc-700/40"}`}>
                        {u.enabled ? "Actif" : "Désactivé"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        <Btn variant="secondary" size="xs" onClick={() => openEdit(u)}>Modifier</Btn>
                        <Btn variant="secondary" size="xs" onClick={() => { setPwdModal(u.id); setNewPwd(""); }}>Mot de passe</Btn>
                        <Btn variant="danger" size="xs" onClick={() => deleteUser(u)}>Supprimer</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-600">
                      {search ? "Aucun utilisateur trouvé" : "Aucun utilisateur"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Create / Edit Modal ──────────────────────────────────────────── */}
      <Modal
        open={modal}
        title={editTarget ? `Modifier — ${editTarget.username}` : "Nouvel utilisateur"}
        onClose={() => setModal(false)}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Prénom" value={form.firstName} onChange={e => setField("firstName", e.target.value)} />
            <Input label="Nom" value={form.lastName} onChange={e => setField("lastName", e.target.value)} />
          </div>
          <Input label="Username *" value={form.username} onChange={e => setField("username", e.target.value)} />
          <Input label="Email *" type="email" value={form.email} onChange={e => setField("email", e.target.value)} />
          <Input
            label={editTarget ? "Nouveau mot de passe (laisser vide = inchangé)" : "Mot de passe *"}
            type="password"
            value={form.password}
            onChange={e => setField("password", e.target.value)}
            placeholder={editTarget ? "Laisser vide pour ne pas changer" : ""}
          />

          {/* Roles */}
          <div>
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mb-2">Rôles</p>
            <div className="flex flex-wrap gap-2">
              {realmRoles.map(r => (
                <button
                  key={r.name}
                  onClick={() => toggleRole(r.name)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    form.roles.includes(r.name)
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-400"
                      : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-500"
                  }`}
                >
                  {form.roles.includes(r.name) ? "✓ " : ""}{r.name}
                </button>
              ))}
              {realmRoles.length === 0 && <span className="text-xs text-zinc-600">Aucun rôle disponible</span>}
            </div>
          </div>

          {/* Enabled */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enabled"
              checked={form.enabled}
              onChange={e => setField("enabled", e.target.checked)}
              className="accent-amber-500"
            />
            <label htmlFor="enabled" className="text-xs text-zinc-400">Compte actif</label>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <Btn onClick={save} disabled={saving}>{saving ? "Enregistrement…" : editTarget ? "Enregistrer" : "Créer"}</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>

      {/* ── Reset Password Modal ─────────────────────────────────────────── */}
      <Modal
        open={!!pwdModal}
        title="Réinitialiser le mot de passe"
        onClose={() => setPwdModal(null)}
      >
        <div className="space-y-3">
          <Input
            label="Nouveau mot de passe"
            type="password"
            value={newPwd}
            onChange={e => setNewPwd(e.target.value)}
          />
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={resetPwd}>Réinitialiser</Btn>
          <Btn variant="secondary" onClick={() => setPwdModal(null)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
