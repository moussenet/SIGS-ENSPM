'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfil } from '@/components/AppShell';
import { apiFetch, messageErreur } from '@/lib/api';

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm disabled:bg-slate-50 disabled:text-slate-500';
const bouton =
  'bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2';
const boutonSecondaire =
  'text-sm border border-slate-300 rounded-lg px-4 py-2 hover:bg-slate-50 disabled:opacity-60';

function BadgeStatut({ statut }) {
  if (statut === 'CONFORME')
    return (
      <span className="inline-flex items-center gap-2 bg-green-50 text-green-800 border border-green-200 rounded-lg px-3 py-2 text-sm font-semibold">
        ✓ Statut : Conforme
      </span>
    );
  if (statut === 'REJETE_INCOMPLET')
    return (
      <span className="inline-flex items-center gap-2 bg-red-50 text-red-800 border border-red-200 rounded-lg px-3 py-2 text-sm font-semibold">
        ⚠ Statut : Rejeté / incomplet
      </span>
    );
  if (statut === 'SOUMIS')
    return (
      <span className="inline-flex items-center gap-2 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg px-3 py-2 text-sm font-semibold">
        ⏳ Statut : Soumis
      </span>
    );
  return (
    <span className="inline-flex items-center gap-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold">
      📝 Statut : Brouillon
    </span>
  );
}

function tailleLisible(octets) {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(2)} Mo`;
}

export default function DossierPage() {
  const profil = useProfil();
  const [donnees, setDonnees] = useState(null);
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [fichier, setFichier] = useState(null);
  const [glisse, setGlisse] = useState(false);
  const [cleChamp, setCleChamp] = useState(0);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');

  const appliquer = useCallback((data, majChamps) => {
    setDonnees(data);
    if (majChamps) {
      setTitre(data.dossier?.titre ?? '');
      setDescription(data.dossier?.description ?? '');
    }
  }, []);

  const charger = useCallback(async () => {
    const res = await apiFetch('/dossiers/me/');
    if (res.ok) {
      appliquer(await res.json(), true);
    } else {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
    }
  }, [appliquer]);

  useEffect(() => {
    if (profil.role === 'ETUDIANT') charger();
  }, [charger, profil.role]);

  function effacerMessages() {
    setErreur('');
    setSucces('');
  }

  async function enregistrer(silencieux = false) {
    effacerMessages();
    const res = await apiFetch('/dossiers/me/', {
      method: 'PUT',
      body: JSON.stringify({ titre, description }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErreur(messageErreur(data));
      return false;
    }
    appliquer(data, false);
    if (!silencieux) setSucces('Brouillon enregistré.');
    return true;
  }

  async function deposer() {
    if (!fichier) return;
    effacerMessages();
    setOccupe(true);
    try {
      const corps = new FormData();
      corps.append('fichier', fichier);
      const res = await apiFetch('/dossiers/me/documents/', {
        method: 'POST',
        body: corps,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErreur(messageErreur(data));
        return;
      }
      appliquer(data, false);
      setFichier(null);
      setCleChamp((k) => k + 1);
      setSucces('Mémoire déposé.');
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setOccupe(false);
    }
  }

  async function soumettre() {
    setOccupe(true);
    try {
      const enregistre = await enregistrer(true);
      if (!enregistre) return;

      const res = await apiFetch('/dossiers/me/submit/', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErreur(messageErreur(data));
        return;
      }
      appliquer(data, false);
      if (data.dossier?.statut === 'CONFORME') {
        setSucces('Votre dossier est conforme.');
      }
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setOccupe(false);
    }
  }

  async function telecharger(doc) {
    effacerMessages();
    const res = await apiFetch(`/dossiers/me/documents/${doc.id}/download/`);
    if (!res.ok) {
      setErreur(messageErreur(await res.json().catch(() => ({}))));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = doc.nom_original;
    lien.click();
    URL.revokeObjectURL(url);
  }

  function surDepot(e) {
    e.preventDefault();
    setGlisse(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFichier(f);
  }

  if (profil.role !== 'ETUDIANT') {
    return (
      <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        ⚠ Cette page est réservée aux étudiants.
      </p>
    );
  }

  if (!donnees) {
    return <p className="text-slate-500">Chargement...</p>;
  }

  const { candidat, campagne, dossier, modifiable } = donnees;
  const memoire = dossier?.documents?.find((d) => d.type === 'MEMOIRE');
  const motifs = dossier?.motif_rejet
    ? dossier.motif_rejet.split('\n').filter(Boolean)
    : [];

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-xl font-bold text-slate-900">
        Mon dossier de soutenance
      </h1>

      <div className="bg-white rounded-xl shadow p-5 grid gap-1 text-sm text-slate-700 sm:grid-cols-2">
        <p>
          <span className="text-slate-500">Matricule : </span>
          <strong>{candidat.matricule}</strong>
        </p>
        <p>
          <span className="text-slate-500">Étudiant : </span>
          <strong>
            {candidat.nom} {candidat.prenom}
          </strong>
        </p>
        <p>
          <span className="text-slate-500">Filière : </span>
          {candidat.filiere}
        </p>
        <p>
          <span className="text-slate-500">Niveau : </span>
          {candidat.niveau}
        </p>
      </div>

      {campagne ? (
        <p
          className={`text-sm rounded-lg px-4 py-3 border ${
            campagne.ouverte
              ? 'text-green-800 bg-green-50 border-green-200'
              : 'text-amber-900 bg-amber-50 border-amber-200'
          }`}
        >
          {campagne.ouverte ? '✓' : '⏸'} Campagne {campagne.annee_academique} :{' '}
          {campagne.ouverte
            ? 'dépôt des dossiers ouvert.'
            : 'dépôt fermé, votre dossier est en lecture seule.'}
        </p>
      ) : (
        <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
          ⏸ Aucune campagne de soutenance n&apos;est ouverte pour votre
          département. Vous pourrez déposer votre dossier à son ouverture.
        </p>
      )}

      {erreur && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          ⚠ {erreur}
        </p>
      )}
      {succes && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          ✓ {succes}
        </p>
      )}

      <div className="bg-white rounded-xl shadow p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            Soumission de votre dossier
          </h2>
          <BadgeStatut statut={dossier?.statut ?? 'BROUILLON'} />
        </div>

        {dossier?.statut === 'REJETE_INCOMPLET' && motifs.length > 0 && (
          <div className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <p className="font-medium">À corriger avant de soumettre à nouveau :</p>
            <ul className="list-disc pl-5 mt-1">
              {motifs.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {dossier?.statut === 'CONFORME' && (
          <p className="text-sm text-green-800">
            Votre dossier est conforme et verrouillé. Vous serez informé de la
            date de votre soutenance une fois le planning publié.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Titre du mémoire
          </label>
          <input
            value={titre}
            maxLength={300}
            disabled={!modifiable}
            onChange={(e) => setTitre(e.target.value)}
            className={champ}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description (facultative)
          </label>
          <textarea
            rows={3}
            value={description}
            disabled={!modifiable}
            onChange={(e) => setDescription(e.target.value)}
            className={champ}
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700">Mémoire (PDF)</p>

          {memoire && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
              <div>
                <p className="font-medium text-slate-900">
                  📄 {memoire.nom_original}
                </p>
                <p className="text-slate-600">
                  {tailleLisible(memoire.taille_octets)} · déposé le{' '}
                  {new Date(memoire.date_depot).toLocaleDateString('fr-FR')} ·
                  empreinte {memoire.sha256.slice(0, 12)}…
                </p>
              </div>
              <button
                type="button"
                onClick={() => telecharger(memoire)}
                className={boutonSecondaire}
              >
                Télécharger
              </button>
            </div>
          )}

          {modifiable && (
            <>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setGlisse(true);
                }}
                onDragLeave={() => setGlisse(false)}
                onDrop={surDepot}
                className={`block cursor-pointer border-2 border-dashed rounded-lg px-4 py-6 text-center text-sm ${
                  glisse
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {fichier
                  ? `Fichier choisi : ${fichier.name} (${tailleLisible(fichier.size)})`
                  : memoire
                    ? 'Glissez-déposer un nouveau PDF pour remplacer le mémoire, ou cliquez pour parcourir'
                    : 'Glissez-déposer votre mémoire (format PDF) ou cliquez pour parcourir'}
                <input
                  key={cleChamp}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={deposer}
                disabled={!fichier || occupe}
                className={boutonSecondaire}
              >
                {memoire ? 'Remplacer le mémoire' : 'Déposer le mémoire'}
              </button>
            </>
          )}
        </div>

        {modifiable && (
          <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => enregistrer(false)}
              disabled={occupe}
              className={boutonSecondaire}
            >
              Enregistrer le brouillon
            </button>
            <button
              type="button"
              onClick={soumettre}
              disabled={occupe}
              className={bouton}
            >
              {occupe ? 'Traitement...' : 'Soumettre mon dossier'}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="font-semibold text-slate-900">
          Récapitulatif de votre soutenance
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Votre soutenance n&apos;est pas encore programmée. La date, le
          créneau, la salle et le jury s&apos;afficheront ici après la
          publication du planning.
        </p>
      </div>
    </div>
  );
}