'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm';
const bouton =
  'bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2';

export default function DepartementsPage() {
  const profil = useProfil();
  const [departements, setDepartements] = useState([]);
  const [erreur, setErreur] = useState('');
  const [deptForm, setDeptForm] = useState({ code: '', nom: '' });
  const [filForm, setFilForm] = useState({ code: '', nom: '', departement: '' });

  const charger = useCallback(async () => {
    const res = await apiFetch('/departments/');
    if (res.ok) setDepartements(await res.json());
    else setErreur('Impossible de charger les départements');
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  async function envoyer(chemin, corps, apres) {
    setErreur('');
    const res = await apiFetch(chemin, {
      method: 'POST',
      body: JSON.stringify(corps),
    });
    if (!res.ok) {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
      return;
    }
    apres();
    charger();
  }

  function ajouterDepartement(e) {
    e.preventDefault();
    envoyer('/departments/', deptForm, () =>
      setDeptForm({ code: '', nom: '' })
    );
  }

  function ajouterFiliere(e) {
    e.preventDefault();
    envoyer(
      '/programs/',
      { ...filForm, departement: Number(filForm.departement) },
      () => setFilForm({ code: '', nom: '', departement: filForm.departement })
    );
  }

  async function supprimer(chemin) {
    if (!window.confirm('Confirmer la suppression ?')) return;
    setErreur('');
    const res = await apiFetch(chemin, { method: 'DELETE' });
    if (res.ok) charger();
    else setErreur(messageErreur(await res.json().catch(() => ({}))));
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
      <h1 className="text-xl font-bold text-slate-900">
        Départements & filières
      </h1>

      {erreur && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          ⚠ {erreur}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={ajouterDepartement}
          className="bg-white rounded-xl shadow p-5 space-y-3"
        >
          <h2 className="font-semibold text-slate-900">Nouveau département</h2>
          <input
            required
            maxLength={10}
            placeholder="Code (ex : GIT)"
            value={deptForm.code}
            onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
            className={champ}
          />
          <input
            required
            placeholder="Nom du département"
            value={deptForm.nom}
            onChange={(e) => setDeptForm({ ...deptForm, nom: e.target.value })}
            className={champ}
          />
          <button type="submit" className={bouton}>
            Ajouter le département
          </button>
        </form>

        <form
          onSubmit={ajouterFiliere}
          className="bg-white rounded-xl shadow p-5 space-y-3"
        >
          <h2 className="font-semibold text-slate-900">Nouvelle filière</h2>
          <select
            required
            value={filForm.departement}
            onChange={(e) =>
              setFilForm({ ...filForm, departement: e.target.value })
            }
            className={champ}
          >
            <option value="">Choisir un département</option>
            {departements.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.nom}
              </option>
            ))}
          </select>
          <input
            required
            maxLength={10}
            placeholder="Code (ex : GLO)"
            value={filForm.code}
            onChange={(e) => setFilForm({ ...filForm, code: e.target.value })}
            className={champ}
          />
          <input
            required
            placeholder="Nom de la filière"
            value={filForm.nom}
            onChange={(e) => setFilForm({ ...filForm, nom: e.target.value })}
            className={champ}
          />
          <button type="submit" className={bouton}>
            Ajouter la filière
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {departements.length === 0 && (
          <p className="text-slate-500 text-sm">
            Aucun département pour le moment.
          </p>
        )}

        {departements.map((d) => (
          <div key={d.id} className="bg-white rounded-xl shadow p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                {d.code} - {d.nom}
              </h3>
              <button
                onClick={() => supprimer(`/departments/${d.id}/`)}
                className="text-sm text-red-700 border border-red-200 rounded-lg px-3 py-1 hover:bg-red-50"
              >
                Supprimer
              </button>
            </div>

            {d.filieres.length === 0 ? (
              <p className="text-sm text-slate-500 mt-3">Aucune filière.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {d.filieres.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between py-2 text-sm"
                  >
                    <span className="text-slate-800">
                      <span className="font-medium">{f.code}</span> - {f.nom}
                    </span>
                    <button
                      onClick={() => supprimer(`/programs/${f.id}/`)}
                      className="text-red-700 hover:underline"
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}