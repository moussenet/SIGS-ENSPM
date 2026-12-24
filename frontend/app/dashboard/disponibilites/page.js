'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm';
const etiquette = 'block text-sm font-medium text-slate-700 mb-1';
const bouton =
  'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2';

function dateFr(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const heure = (h) => h.slice(0, 5);

export default function DisponibilitesPage() {
  const profil = useProfil();
  const estEnseignant = profil.role === 'ENSEIGNANT';
  const estChef = profil.role === 'CHEF_DEPARTEMENT';

  const [dispos, setDispos] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  const [form, setForm] = useState({ date: '', heure_debut: '', heure_fin: '' });
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');
  const [occupe, setOccupe] = useState(false);

  const aujourdhui = new Date().toISOString().slice(0, 10);

  const charger = useCallback(async () => {
    const res = await apiFetch('/availability/');
    if (res.ok) setDispos(await res.json());
    else setErreur(messageErreur(await res.json().catch(() => ({}))));

    if (profil.role === 'CHEF_DEPARTEMENT') {
      const r = await apiFetch('/teachers/');
      if (r.ok) setEnseignants(await r.json());
    }
  }, [profil.role]);

  useEffect(() => {
    if (estEnseignant || estChef) charger();
  }, [charger, estEnseignant, estChef]);

  async function ajouter(e) {
    e.preventDefault();
    setErreur('');
    setSucces('');
    setOccupe(true);
    try {
      const res = await apiFetch('/availability/', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setErreur(messageErreur(await res.json().catch(() => ({}))));
        return;
      }
      setSucces('Disponibilité enregistrée.');
      setForm({ ...form, heure_debut: '', heure_fin: '' });
      charger();
    } finally {
      setOccupe(false);
    }
  }

  async function supprimer(d) {
    if (
      !window.confirm(
        `Supprimer la plage du ${dateFr(d.date)} (${heure(d.heure_debut)}-${heure(d.heure_fin)}) ?`
      )
    )
      return;
    setErreur('');
    setSucces('');
    const res = await apiFetch(`/availability/${d.id}/`, { method: 'DELETE' });
    if (res.ok) charger();
    else setErreur(messageErreur(await res.json().catch(() => ({}))));
  }

  if (!estEnseignant && !estChef) {
    return (
      <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        ⚠ Cette page est réservée aux enseignants et aux chefs de département.
      </p>
    );
  }

  if (estEnseignant) {
    return (
      <div className="space-y-6 max-w-3xl">
        <h1 className="text-xl font-bold text-slate-900">Mes disponibilités</h1>
        <p className="text-sm text-slate-600">
          Indiquez les plages où vous pouvez siéger dans un jury. Le planning
          respecte strictement ces plages. Chaque plage doit durer au moins 45
          minutes.
        </p>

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
          onSubmit={ajouter}
          className="bg-white rounded-xl shadow p-5 grid gap-4 sm:grid-cols-4 items-end"
        >
          <div>
            <label className={etiquette}>Date</label>
            <input
              required
              type="date"
              min={aujourdhui}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className={champ}
            />
          </div>
          <div>
            <label className={etiquette}>De</label>
            <input
              required
              type="time"
              step="900"
              value={form.heure_debut}
              onChange={(e) => setForm({ ...form, heure_debut: e.target.value })}
              className={champ}
            />
          </div>
          <div>
            <label className={etiquette}>À</label>
            <input
              required
              type="time"
              step="900"
              value={form.heure_fin}
              onChange={(e) => setForm({ ...form, heure_fin: e.target.value })}
              className={champ}
            />
          </div>
          <button type="submit" disabled={occupe} className={bouton}>
            Ajouter
          </button>
        </form>

        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Plage</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dispos.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-4 text-slate-500">
                    Aucune disponibilité déclarée pour le moment.
                  </td>
                </tr>
              )}
              {dispos.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 text-slate-900">{dateFr(d.date)}</td>
                  <td className="px-4 py-3 text-slate-800">
                    {heure(d.heure_debut)} – {heure(d.heure_fin)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => supprimer(d)}
                      className="text-sm text-red-700 border border-red-200 rounded-lg px-3 py-1 hover:bg-red-50"
                    >
                      Supprimer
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

  // Chef de département : lecture des plages de son département
  const parEnseignant = new Map();
  dispos.forEach((d) => {
    const liste = parEnseignant.get(d.enseignant_id) ?? [];
    liste.push(d);
    parEnseignant.set(d.enseignant_id, liste);
  });
  const actifs = enseignants.filter((e) => e.statut !== 'RETIRE');

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        Disponibilités des enseignants
      </h1>
      <p className="text-sm text-slate-600">
        Consultation des plages déclarées par les enseignants de votre
        département. Un enseignant sans disponibilité ne pourra pas être placé
        dans un planning.
      </p>

      {erreur && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          ⚠ {erreur}
        </p>
      )}

      {actifs.length === 0 && (
        <p className="text-sm text-slate-500">
          Aucun enseignant dans votre département pour le moment.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {actifs.map((e) => {
          const plages = parEnseignant.get(e.id) ?? [];
          return (
            <div key={e.id} className="bg-white rounded-xl shadow p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">
                  {e.nom} {e.prenom}
                </h2>
                {plages.length > 0 ? (
                  <span className="text-xs text-green-800">
                    ✓ {plages.length} plage(s)
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">⏳ aucune plage</span>
                )}
              </div>
              {plages.length > 0 && (
                <ul className="mt-3 text-sm text-slate-700 divide-y divide-slate-100">
                  {plages.map((d) => (
                    <li key={d.id} className="py-1.5">
                      {dateFr(d.date)} · {heure(d.heure_debut)} –{' '}
                      {heure(d.heure_fin)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}