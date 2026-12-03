'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BoutonRetour from '@/components/BoutonRetour';
import Logo from '@/components/Logo';
import { messageErreur } from '@/lib/api';

const API = process.env.NEXT_PUBLIC_API_URL;

const champ =
  'w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm';
const champLecture =
  'w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-2 text-slate-700 text-sm';
const etiquette = 'block text-sm font-medium text-slate-700 mb-1';
const bouton =
  'w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium rounded-lg py-2';

async function appeler(chemin, corps) {
  const res = await fetch(`${API}${chemin}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function ActivationEnseignantPage() {
  const router = useRouter();
  const [etape, setEtape] = useState(1);
  const [email, setEmail] = useState('');
  const [jeton, setJeton] = useState('');
  const [identite, setIdentite] = useState(null);
  const [pseudo, setPseudo] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function verifier(e) {
    e.preventDefault();
    setErreur('');
    setChargement(true);
    try {
      const { ok, data } = await appeler('/auth/activation-enseignant/verifier/', {
        email: email.trim().toLowerCase(),
      });
      if (!ok) {
        setErreur(messageErreur(data));
        return;
      }
      setJeton(data.jeton);
      setIdentite(data);
      setEtape(2);
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setChargement(false);
    }
  }

  async function creer(e) {
    e.preventDefault();
    setErreur('');

    if (password !== password2) {
      setErreur('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setChargement(true);
    try {
      const { ok, data } = await appeler('/auth/activation-enseignant/creer/', {
        jeton,
        pseudo,
        password,
        password2,
      });
      if (!ok) {
        setErreur(messageErreur(data));
        return;
      }
      router.push('/login?compte=cree');
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setChargement(false);
    }
  }

  function recommencer() {
    setEtape(1);
    setJeton('');
    setIdentite(null);
    setPassword('');
    setPassword2('');
    setErreur('');
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow p-6 space-y-4">
        {etape === 1 ? (
          <BoutonRetour href="/login" label="Retour à la connexion" />
        ) : (
          <BoutonRetour onClick={recommencer} label="Retour" />
        )}

        <div className="space-y-2">
          <Logo taille={56} />
          <h1 className="text-lg font-semibold text-slate-900">
            Espace enseignant : créer mon compte
          </h1>
          <p className="text-sm text-slate-500">
            {etape === 1 ? '● ○' : '● ●'} Étape {etape} sur 2 :{' '}
            {etape === 1
              ? 'vérification dans la liste de votre département'
              : 'vos informations de connexion'}
          </p>
        </div>

        {erreur && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            ⚠ {erreur}
          </p>
        )}

        {etape === 1 && (
          <form onSubmit={verifier} className="space-y-4">
            <div>
              <label className={etiquette}>Adresse email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="L'email communiqué à votre chef de département"
                className={champ}
              />
              <p className="text-xs text-slate-500 mt-1">
                Utilisez l&apos;adresse figurant dans la liste des enseignants
                de votre département.
              </p>
            </div>
            <button type="submit" disabled={chargement} className={bouton}>
              {chargement ? 'Vérification...' : 'Vérifier'}
            </button>
          </form>
        )}

        {etape === 2 && identite && (
          <form onSubmit={creer} className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm text-green-900">
              ✓ Vous figurez dans la liste du département{' '}
              <strong>{identite.departement}</strong>.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={etiquette}>Nom</label>
                <input readOnly value={identite.nom} className={champLecture} />
              </div>
              <div>
                <label className={etiquette}>Prénom</label>
                <input readOnly value={identite.prenom} className={champLecture} />
              </div>
            </div>
            <div>
              <label className={etiquette}>Email (identifiant de connexion)</label>
              <input readOnly value={identite.email} className={champLecture} />
            </div>

            <div>
              <label className={etiquette}>Pseudo</label>
              <input
                required
                value={pseudo}
                onChange={(e) => setPseudo(e.target.value)}
                className={champ}
              />
              <p className="text-xs text-slate-500 mt-1">
                3 à 30 caractères : lettres, chiffres, point, tiret, souligné.
              </p>
            </div>
            <div>
              <label className={etiquette}>Mot de passe</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={champ}
              />
              <p className="text-xs text-slate-500 mt-1">
                8 caractères minimum, pas uniquement des chiffres, pas un mot de
                passe trop courant.
              </p>
            </div>
            <div>
              <label className={etiquette}>Répéter le mot de passe</label>
              <input
                required
                type="password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                className={champ}
              />
            </div>

            <button type="submit" disabled={chargement} className={bouton}>
              {chargement ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>
        )}

        <p className="text-sm text-slate-600 text-center">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-blue-700 hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}