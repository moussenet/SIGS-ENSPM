'use client';
import { useCallback, useEffect, useState } from 'react';
import { ROLES, useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm';
const bouton =
  'bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2';

// Étudiants et enseignants créent leur propre compte (activation)
const ROLES_PROPOSES = ['ADMIN', 'CHEF_DEPARTEMENT', 'RESP_ACADEMIQUE'];

const FORM_VIDE = {
  email: '',
  first_name: '',
  last_name: '',
  role: 'CHEF_DEPARTEMENT',
  password: '',
};

export default function UtilisateursPage() {
  const profil = useProfil();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [form, setForm] = useState(FORM_VIDE);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');

  const charger = useCallback(async () => {
    const res = await apiFetch('/users/');
    if (res.ok) setUtilisateurs(await res.json());
    else setErreur('Impossible de charger les utilisateurs');
  }, []);

  useEffect(() => {
    if (profil.role === 'ADMIN') charger();
  }, [charger, profil.role]);

  async function creer(e) {
    e.preventDefault();
    setErreur('');
    setSucces('');

    const res = await apiFetch('/users/', {
      method: 'POST',
      body: JSON.stringify(form),
    });

    if (!res.ok) {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
      return;
    }

    setSucces(`Compte créé : ${form.email}`);
    setForm(FORM_VIDE);
    charger();
  }

  async function basculer(u) {
    setErreur('');
    setSucces('');

    const res = await apiFetch(`/users/${u.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !u.is_active }),
    });

    if (!res.ok) {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
      return;
    }
    charger();
  }

  if (profil.role !== 'ADMIN') {
    return (
      <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        ⚠ Cette page est réservée à l&apos;administrateur.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Utilisateurs & rôles</h1>

      {erreur && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          ⚠ {erreur}
        </p>
      )}
      {succes && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          ✓ {succes}
        </p>
      )}

      <form
        onSubmit={creer}
        className="bg-white rounded-xl shadow p-5 grid gap-3 sm:grid-cols-2"
      >
        <h2 className="font-semibold text-slate-900 sm:col-span-2">
          Nouveau compte de gestion
        </h2>
        <p className="text-sm text-slate-500 sm:col-span-2">
          Les comptes <strong>enseignants</strong> et <strong>étudiants</strong>{' '}
          ne se créent pas ici : chaque personne crée le sien à partir de la
          liste importée par son chef de département.
        </p>

        <input
          required
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className={champ}
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className={champ}
        >
          {ROLES_PROPOSES.map((valeur) => (
            <option key={valeur} value={valeur}>
              {ROLES[valeur]}
            </option>
          ))}
        </select>
        <input
          placeholder="Prénom"
          value={form.first_name}
          onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          className={champ}
        />
        <input
          placeholder="Nom"
          value={form.last_name}
          onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          className={champ}
        />
        <input
          required
          type="password"
          placeholder="Mot de passe"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className={`${champ} sm:col-span-2`}
        />

        <div className="sm:col-span-2">
          <button type="submit" className={bouton}>
            Créer le compte
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {utilisateurs.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 text-slate-900">
                  {`${u.first_name} ${u.last_name}`.trim() || '—'}
                </td>
                <td className="px-4 py-3 text-slate-700">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="text-xs bg-blue-100 text-blue-800 rounded-full px-3 py-1">
                    {ROLES[u.role] ?? u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.is_active ? (
                    <span className="text-green-800">✓ Actif</span>
                  ) : (
                    <span className="text-slate-500">⏸ Désactivé</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => basculer(u)}
                    className="text-sm border border-slate-300 rounded-lg px-3 py-1 hover:bg-slate-50"
                  >
                    {u.is_active ? 'Désactiver' : 'Réactiver'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}