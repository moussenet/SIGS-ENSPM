'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm';
const etiquette = 'block text-sm font-medium text-slate-700 mb-1';
const bouton =
  'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2';
const boutonSecondaire =
  'text-sm border border-slate-300 rounded-lg px-3 py-1.5 hover:bg-slate-50';

const FORM_VIDE = {
  annee_academique: '',
  date_debut: '',
  date_fin: '',
  departements: [],
};

function dateFr(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR');
}

export default function CampagnesPage() {
  const profil = useProfil();
  const [campagnes, setCampagnes] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [form, setForm] = useState(FORM_VIDE);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');
  const [occupe, setOccupe] = useState(false);

  const charger = useCallback(async () => {
    const [rc, rd] = await Promise.all([
      apiFetch('/campaigns/'),
      apiFetch('/departments/'),
    ]);
    if (rc.ok) setCampagnes(await rc.json());
    else setErreur('Impossible de charger les campagnes');
    if (rd.ok) setDepartements(await rd.json());
  }, []);

  useEffect(() => {
    if (profil.role === 'ADMIN') charger();
  }, [charger, profil.role]);

  function basculerDepartement(id) {
    setForm((f) => ({
      ...f,
      departements: f.departements.includes(id)
        ? f.departements.filter((d) => d !== id)
        : [...f.departements, id],
    }));
  }

  async function creer(e) {
    e.preventDefault();
    setErreur('');
    setSucces('');
    setOccupe(true);
    try {
      const res = await apiFetch('/campaigns/', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setErreur(messageErreur(await res.json().catch(() => ({}))));
        return;
      }
      setSucces(
        `Campagne ${form.annee_academique} créée. Ouvrez les inscriptions quand vous êtes prêt.`
      );
      setForm(FORM_VIDE);
      charger();
    } finally {
      setOccupe(false);
    }
  }

  async function basculerInscriptions(c) {
    if (
      c.inscriptions_ouvertes &&
      !window.confirm(
        `Fermer les inscriptions de la campagne ${c.annee_academique} ? Les étudiants ne pourront plus modifier leur dossier.`
      )
    ) {
      return;
    }
    setErreur('');
    setSucces('');
    const res = await apiFetch(`/campaigns/${c.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ inscriptions_ouvertes: !c.inscriptions_ouvertes }),
    });
    if (res.ok) charger();
    else setErreur(messageErreur(await res.json().catch(() => ({}))));
  }

  async function supprimer(c) {
    if (!window.confirm(`Supprimer la campagne ${c.annee_academique} ?`)) return;
    setErreur('');
    setSucces('');
    const res = await apiFetch(`/campaigns/${c.id}/`, { method: 'DELETE' });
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
        Campagnes de soutenance
      </h1>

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
        className="bg-white rounded-xl shadow p-5 grid gap-4 sm:grid-cols-3"
      >
        <h2 className="font-semibold text-slate-900 sm:col-span-3">
          Nouvelle campagne
        </h2>

        <div>
          <label className={etiquette}>Année académique</label>
          <input
            required
            placeholder="2026/2027"
            value={form.annee_academique}
            onChange={(e) =>
              setForm({ ...form, annee_academique: e.target.value })
            }
            className={champ}
          />
        </div>
        <div>
          <label className={etiquette}>Date de début</label>
          <input
            required
            type="date"
            value={form.date_debut}
            onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
            className={champ}
          />
        </div>
        <div>
          <label className={etiquette}>Date de fin</label>
          <input
            required
            type="date"
            value={form.date_fin}
            onChange={(e) => setForm({ ...form, date_fin: e.target.value })}
            className={champ}
          />
        </div>

        <fieldset className="sm:col-span-3">
          <legend className={etiquette}>Départements concernés</legend>
          {departements.length === 0 && (
            <p className="text-sm text-slate-500">
              Aucun département. Créez-en d&apos;abord dans « Départements &
              filières ».
            </p>
          )}
          <div className="flex flex-wrap gap-4">
            {departements.map((d) => (
              <label
                key={d.id}
                className="flex items-center gap-2 text-sm text-slate-800"
              >
                <input
                  type="checkbox"
                  checked={form.departements.includes(d.id)}
                  onChange={() => basculerDepartement(d.id)}
                />
                {d.code} - {d.nom}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={occupe || form.departements.length === 0}
            className={bouton}
          >
            Créer la campagne
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {campagnes.length === 0 && (
          <p className="text-sm text-slate-500">
            Aucune campagne pour le moment.
          </p>
        )}

        {campagnes.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-xl shadow p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-slate-900">
                  Campagne {c.annee_academique}
                </h3>
                {c.inscriptions_ouvertes ? (
                  <span className="text-xs bg-green-50 text-green-800 border border-green-200 rounded-full px-3 py-1">
                    ✓ Inscriptions ouvertes
                  </span>
                ) : (
                  <span className="text-xs bg-slate-100 text-slate-700 border border-slate-200 rounded-full px-3 py-1">
                    ⏸ Inscriptions fermées
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600">
                Du {dateFr(c.date_debut)} au {dateFr(c.date_fin)} · Départements :{' '}
                {c.departements_codes.join(', ') || '—'} · {c.nb_dossiers}{' '}
                dossier(s)
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => basculerInscriptions(c)}
                className={boutonSecondaire}
              >
                {c.inscriptions_ouvertes ? 'Fermer les inscriptions' : 'Ouvrir les inscriptions'}
              </button>
              <button
                onClick={() => supprimer(c)}
                className="text-sm text-red-700 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50"
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}