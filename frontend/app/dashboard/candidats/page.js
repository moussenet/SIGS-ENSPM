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
    'matricule;nom;prenom;filiere;niveau\n' +
    '24ENSPM0001;NGONO;Marie;GLO;IC-5\n';
  const blob = new Blob(['\ufeff' + contenu], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = 'modele_candidats.csv';
  lien.click();
  URL.revokeObjectURL(url);
}

function Statut({ valeur }) {
  if (valeur === 'ACTIVE') return <span className="text-green-800">✓ Activé</span>;
  if (valeur === 'RETIRE') return <span className="text-slate-500">⏸ Retiré</span>;
  return <span className="text-slate-500">⏳ En attente</span>;
}

export default function CandidatsPage() {
  const profil = useProfil();
  const [candidats, setCandidats] = useState([]);
  const [fichier, setFichier] = useState(null);
  const [cleChamp, setCleChamp] = useState(0);
  const [synchroniser, setSynchroniser] = useState(false);
  const [apercu, setApercu] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [lignesErreur, setLignesErreur] = useState([]);
  const [totalErreurs, setTotalErreurs] = useState(0);
  const [succes, setSucces] = useState('');

  const charger = useCallback(async () => {
    const res = await apiFetch('/candidates/');
    if (res.ok) {
      setCandidats(await res.json());
    } else {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
    }
  }, []);

  useEffect(() => {
    if (profil.role === 'CHEF_DEPARTEMENT') charger();
  }, [charger, profil.role]);

  function reinitialiserMessages() {
    setErreur('');
    setSucces('');
    setLignesErreur([]);
    setTotalErreurs(0);
  }

  async function envoyer(modeApercu) {
    reinitialiserMessages();
    setEnvoi(true);

    try {
      const corps = new FormData();
      corps.append('fichier', fichier);
      corps.append('apercu', modeApercu ? 'true' : 'false');
      corps.append('synchroniser', synchroniser ? 'true' : 'false');

      const res = await apiFetch('/candidates/import/', {
        method: 'POST',
        body: corps,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setApercu(null);
        setErreur(data.detail || "Erreur lors de l'import");
        setLignesErreur(data.erreurs || []);
        setTotalErreurs(data.total_erreurs || 0);
        return;
      }

      if (modeApercu) {
        setApercu(data);
        return;
      }

      setSucces(
        `Import terminé : ${data.crees} créé(s), ${data.mis_a_jour} mis à jour, ` +
          `${data.reactives} réactivé(s), ${data.inchanges} inchangé(s)` +
          (data.synchroniser
            ? `, ${data.fiches_supprimees} fiche(s) supprimée(s), ${data.comptes_desactives} compte(s) désactivé(s).`
            : '.')
      );
      setApercu(null);
      setFichier(null);
      setCleChamp((k) => k + 1);
      charger();
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setEnvoi(false);
    }
  }

  function analyser(e) {
    e.preventDefault();
    if (fichier) envoyer(true);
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
      <h1 className="text-xl font-bold text-slate-900">Candidats</h1>

      <form
        onSubmit={analyser}
        className="bg-white rounded-xl shadow p-5 space-y-3"
      >
        <h2 className="font-semibold text-slate-900">
          Importer la liste des étudiants
        </h2>
        <p className="text-sm text-slate-600">
          Fichier <strong>.xlsx</strong> ou <strong>.csv</strong> avec les
          colonnes : <code>matricule, nom, prenom, filiere, niveau</code>. La
          colonne <code>filiere</code> contient le code d&apos;une filière de
          votre département.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <input
            key={cleChamp}
            type="file"
            accept=".xlsx,.csv"
            onChange={(e) => {
              setFichier(e.target.files[0] ?? null);
              setApercu(null);
            }}
            className="text-sm"
          />
          <button type="submit" disabled={!fichier || envoi} className={bouton}>
            {envoi && !apercu ? 'Analyse...' : 'Analyser le fichier'}
          </button>
          <button
            type="button"
            onClick={telechargerModele}
            className={boutonSecondaire}
          >
            Télécharger le modèle
          </button>
        </div>

        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={synchroniser}
            onChange={(e) => {
              setSynchroniser(e.target.checked);
              setApercu(null);
            }}
            className="mt-1"
          />
          <span>
            <strong>Renouveler la liste</strong> : les étudiants de mon
            département qui ne figurent pas dans ce fichier sont retirés (fiche
            supprimée s&apos;ils n&apos;ont pas de compte, compte désactivé
            sinon).
          </span>
        </label>
      </form>

      {apercu && (
        <div className="bg-white rounded-xl shadow p-5 space-y-3 border-l-4 border-blue-600">
          <h2 className="font-semibold text-slate-900">
            Aperçu : rien n&apos;est encore enregistré
          </h2>

          <ul className="text-sm text-slate-800 space-y-1">
            <li>➕ {apercu.crees} nouvel(s) étudiant(s) à créer</li>
            <li>✎ {apercu.mis_a_jour} fiche(s) à mettre à jour</li>
            <li>↩ {apercu.reactives} étudiant(s) de retour à réactiver</li>
            <li>＝ {apercu.inchanges} compte(s) déjà activé(s), inchangés</li>
            {apercu.synchroniser && (
              <>
                <li>🗑 {apercu.fiches_supprimees} fiche(s) à supprimer (sans compte)</li>
                <li>⏸ {apercu.comptes_desactives} compte(s) à désactiver</li>
              </>
            )}
          </ul>

          {apercu.exemples_retires.length > 0 && (
            <div className="text-sm text-slate-700">
              <p className="font-medium">Étudiants retirés (10 premiers) :</p>
              <ul className="list-disc pl-5">
                {apercu.exemples_retires.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {apercu.alerte && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              ⚠ Attention : ce fichier retire plus de la moitié de votre liste.
              Vérifiez qu&apos;il s&apos;agit bien du bon fichier avant de confirmer.
            </p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => envoyer(false)}
              disabled={envoi}
              className={bouton}
            >
              {envoi ? 'Import en cours...' : "Confirmer l'import"}
            </button>
            <button
              onClick={() => setApercu(null)}
              disabled={envoi}
              className={boutonSecondaire}
            >
              Annuler
            </button>
          </div>
        </div>
      )}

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
              <th className="px-4 py-3">Matricule</th>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Prénom</th>
              <th className="px-4 py-3">Filière</th>
              <th className="px-4 py-3">Niveau</th>
              <th className="px-4 py-3">Compte</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidats.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-4 text-slate-500">
                  Aucun candidat pour le moment.
                </td>
              </tr>
            )}
            {candidats.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {c.matricule}
                </td>
                <td className="px-4 py-3 text-slate-800">{c.nom}</td>
                <td className="px-4 py-3 text-slate-800">{c.prenom}</td>
                <td className="px-4 py-3 text-slate-700">{c.filiere_code}</td>
                <td className="px-4 py-3 text-slate-700">{c.niveau}</td>
                <td className="px-4 py-3">
                  <Statut valeur={c.statut} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}