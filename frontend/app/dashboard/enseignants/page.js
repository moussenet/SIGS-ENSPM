'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const bouton =
  'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2';
const boutonSecondaire =
  'text-sm border border-slate-300 rounded-lg px-4 py-2 hover:bg-slate-50 disabled:opacity-60';

function telechargerModele() {
  const contenu =
    'nom;prenom;email;grade;telephone\n' +
    'NKOMO;Jean;jean.nkomo@enspm.cm;Dr;690000000\n';
  const blob = new Blob(['\ufeff' + contenu], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = 'modele_enseignants.csv';
  lien.click();
  URL.revokeObjectURL(url);
}

function Statut({ valeur }) {
  if (valeur === 'ACTIVE') return <span className="text-green-800">✓ Activé</span>;
  if (valeur === 'RETIRE') return <span className="text-slate-500">⏸ Retiré</span>;
  return <span className="text-slate-500">⏳ En attente</span>;
}

export default function EnseignantsPage() {
  const profil = useProfil();
  const [enseignants, setEnseignants] = useState([]);
  const [fichier, setFichier] = useState(null);
  const [cleChamp, setCleChamp] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [lignesErreur, setLignesErreur] = useState([]);
  const [totalErreurs, setTotalErreurs] = useState(0);
  const [succes, setSucces] = useState('');
  const [edition, setEdition] = useState(null); // { id, texte }

  const charger = useCallback(async () => {
    const res = await apiFetch('/teachers/');
    if (res.ok) {
      setEnseignants(await res.json());
    } else {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
    }
  }, []);

  useEffect(() => {
    if (profil.role === 'CHEF_DEPARTEMENT') charger();
  }, [charger, profil.role]);

  async function importer(e) {
    e.preventDefault();
    if (!fichier) return;

    setErreur('');
    setSucces('');
    setLignesErreur([]);
    setTotalErreurs(0);
    setEnvoi(true);

    try {
      const corps = new FormData();
      corps.append('fichier', fichier);

      const res = await apiFetch('/teachers/import/', {
        method: 'POST',
        body: corps,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErreur(data.detail || "Erreur lors de l'import");
        setLignesErreur(data.erreurs || []);
        setTotalErreurs(data.total_erreurs || 0);
        return;
      }

      setSucces(
        `Import terminé : ${data.crees} créé(s), ${data.mis_a_jour} mis à jour, ` +
          `${data.reactives} réactivé(s), ${data.inchanges} déjà activé(s) (inchangés).`
      );
      setFichier(null);
      setCleChamp((k) => k + 1);
      charger();
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setEnvoi(false);
    }
  }

  async function retirer(e) {
    const question =
      e.statut === 'ACTIVE'
        ? `Désactiver le compte de ${e.nom} ${e.prenom} ? Il pourra être réactivé.`
        : `Supprimer la fiche de ${e.nom} ${e.prenom} ?`;
    if (!window.confirm(question)) return;

    setErreur('');
    setSucces('');
    const res = await apiFetch(`/teachers/${e.id}/retirer/`, { method: 'POST' });
    if (res.ok) charger();
    else setErreur(messageErreur(await res.json().catch(() => ({}))));
  }

  async function reactiver(e) {
    setErreur('');
    setSucces('');
    const res = await apiFetch(`/teachers/${e.id}/reactiver/`, { method: 'POST' });
    if (res.ok) charger();
    else setErreur(messageErreur(await res.json().catch(() => ({}))));
  }

  async function enregistrerCompetences() {
    setErreur('');
    setSucces('');
    const liste = edition.texte
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const res = await apiFetch(`/teachers/${edition.id}/competences/`, {
      method: 'POST',
      body: JSON.stringify({ competences: liste }),
    });
    if (!res.ok) {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
      return;
    }
    setEdition(null);
    setSucces('Compétences enregistrées.');
    charger();
  }

  if (profil.role !== 'CHEF_DEPARTEMENT') {
    return (
      <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        ⚠ Cette page est réservée au chef de département.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Enseignants</h1>

      <form
        onSubmit={importer}
        className="bg-white rounded-xl shadow p-5 space-y-3"
      >
        <h2 className="font-semibold text-slate-900">
          Importer la liste des enseignants
        </h2>
        <p className="text-sm text-slate-600">
          Fichier <strong>.xlsx</strong> ou <strong>.csv</strong> avec les
          colonnes : <code>nom, prenom, email, grade, telephone</code>. Les
          colonnes <code>grade</code> et <code>telephone</code> sont
          facultatives. Chaque enseignant créera ensuite son compte avec
          l&apos;<strong>email</strong> indiqué dans cette liste.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <input
            key={cleChamp}
            type="file"
            accept=".xlsx,.csv"
            onChange={(e) => setFichier(e.target.files[0] ?? null)}
            className="text-sm"
          />
          <button type="submit" disabled={!fichier || envoi} className={bouton}>
            {envoi ? 'Import en cours...' : 'Importer'}
          </button>
          <button
            type="button"
            onClick={telechargerModele}
            className={boutonSecondaire}
          >
            Télécharger le modèle
          </button>
        </div>
      </form>

      {erreur && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3 space-y-2">
          <p>⚠ {erreur}</p>
          {lignesErreur.length > 0 && (
            <ul className="list-disc pl-5">
              {lignesErreur.map((l, i) => (
                <li key={i}>
                  Ligne {l.ligne} : {l.message}
                </li>
              ))}
              {totalErreurs > lignesErreur.length && (
                <li>… et {totalErreurs - lignesErreur.length} autre(s) erreur(s).</li>
              )}
            </ul>
          )}
        </div>
      )}

      {succes && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          ✓ {succes}
        </p>
      )}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Prénom</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Grade</th>
              <th className="px-4 py-3">Compétences</th>
              <th className="px-4 py-3">Compte</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {enseignants.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-4 text-slate-500">
                  Aucun enseignant pour le moment.
                </td>
              </tr>
            )}
            {enseignants.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{e.nom}</td>
                <td className="px-4 py-3 text-slate-800">{e.prenom}</td>
                <td className="px-4 py-3 text-slate-700">{e.email}</td>
                <td className="px-4 py-3 text-slate-700">{e.grade || '—'}</td>
                <td className="px-4 py-3 text-slate-700 min-w-64">
                  {edition?.id === e.id ? (
                    <div className="space-y-2">
                      <input
                        autoFocus
                        value={edition.texte}
                        onChange={(ev) =>
                          setEdition({ ...edition, texte: ev.target.value })
                        }
                        placeholder="Réseaux, Génie logiciel, IA"
                        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-900"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={enregistrerCompetences}
                          className="text-sm bg-blue-600 text-white rounded-lg px-3 py-1 hover:bg-blue-700"
                        >
                          Enregistrer
                        </button>
                        <button
                          onClick={() => setEdition(null)}
                          className="text-sm border border-slate-300 rounded-lg px-3 py-1 hover:bg-slate-50"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {e.competences.length === 0 && (
                        <span className="text-slate-400">Non renseignées</span>
                      )}
                      {e.competences.map((c) => (
                        <span
                          key={c}
                          className="text-xs bg-blue-100 text-blue-800 rounded-full px-2.5 py-1"
                        >
                          {c}
                        </span>
                      ))}
                      <button
                        onClick={() =>
                          setEdition({ id: e.id, texte: e.competences.join(', ') })
                        }
                        className="text-xs text-blue-700 hover:underline"
                      >
                        {e.competences.length ? 'Modifier' : 'Ajouter'}
                      </button>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Statut valeur={e.statut} />
                </td>
                <td className="px-4 py-3">
                  {e.statut === 'RETIRE' ? (
                    <button
                      onClick={() => reactiver(e)}
                      className="text-sm border border-slate-300 rounded-lg px-3 py-1 hover:bg-slate-50"
                    >
                      Réactiver
                    </button>
                  ) : (
                    <button
                      onClick={() => retirer(e)}
                      className="text-sm text-red-700 border border-red-200 rounded-lg px-3 py-1 hover:bg-red-50"
                    >
                      Retirer
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}