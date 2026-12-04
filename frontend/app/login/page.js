'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';

const API = process.env.NEXT_PUBLIC_API_URL;

const TYPES_COMPTE = [
  { valeur: 'etudiant', label: 'Étudiant', chemin: '/activation' },
  { valeur: 'enseignant', label: 'Enseignant', chemin: '/activation/enseignant' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [compteCree, setCompteCree] = useState(false);
  const [choixOuvert, setChoixOuvert] = useState(false);
  const [typeCompte, setTypeCompte] = useState('');
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCompteCree(params.get('compte') === 'cree');
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur('');
    setChargement(true);

    try {
      const res = await fetch(`${API}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        setErreur('Email ou mot de passe incorrect');
        return;
      }

      const data = await res.json();
      localStorage.setItem('access', data.access);
      localStorage.setItem('refresh', data.refresh);
      router.push('/dashboard');
    } catch {
      setErreur('Impossible de joindre le serveur');
    } finally {
      setChargement(false);
    }
  }

  function continuerInscription() {
    const choix = TYPES_COMPTE.find((t) => t.valeur === typeCompte);
    if (choix) router.push(choix.chemin);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4"
      >
        <div className="space-y-2">
          <Logo taille={56} />
          <p className="text-sm text-slate-500">
            Système intelligent de gestion des soutenances
          </p>
        </div>

        {compteCree && (
          <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            ✓ Compte créé. Vous pouvez maintenant vous connecter.
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Mot de passe
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
          />
        </div>

        {erreur && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            ⚠ {erreur}
          </p>
        )}

        <button
          type="submit"
          disabled={chargement}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium rounded-lg py-2"
        >
          {chargement ? 'Connexion...' : 'Se connecter'}
        </button>

        <div className="border-t border-slate-200 pt-4 space-y-3">
          <button
            type="button"
            onClick={() => setChoixOuvert((ouvert) => !ouvert)}
            aria-expanded={choixOuvert}
            aria-controls="choix-type-compte"
            className="w-full flex items-center justify-center gap-2 text-sm text-blue-700 font-medium hover:underline"
          >
            Vous n&apos;avez pas de compte ?
            <span aria-hidden="true">{choixOuvert ? '▴' : '▾'}</span>
          </button>

          {choixOuvert && (
            <div id="choix-type-compte" className="space-y-3">
              <div>
                <label
                  htmlFor="type-compte"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Type de compte à créer
                </label>
                <select
                  id="type-compte"
                  value={typeCompte}
                  onChange={(e) => setTypeCompte(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-sm bg-white"
                >
                  <option value="">Choisir un type de compte</option>
                  {TYPES_COMPTE.map((t) => (
                    <option key={t.valeur} value={t.valeur}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={continuerInscription}
                disabled={!typeCompte}
                className="w-full border border-blue-600 text-blue-700 hover:bg-blue-50 disabled:opacity-50 disabled:hover:bg-transparent font-medium rounded-lg py-2 text-sm"
              >
                Continuer
              </button>

              <p className="text-xs text-slate-500">
                Les comptes des chefs de département et des responsables
                académiques sont créés par l&apos;administrateur.
              </p>
            </div>
          )}
        </div>
      </form>
    </main>
  );
}