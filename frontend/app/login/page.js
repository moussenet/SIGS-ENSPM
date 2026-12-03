'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';

const API = process.env.NEXT_PUBLIC_API_URL;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [compteCree, setCompteCree] = useState(false);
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

        <div className="text-sm text-slate-600 text-center border-t border-slate-200 pt-4 space-y-1">
          <p>Vous n&apos;avez pas de compte ?</p>
          <p>
            <Link
              href="/activation"
              className="text-blue-700 font-medium hover:underline"
            >
              Créer un compte étudiant
            </Link>
            <span className="mx-2 text-slate-400">·</span>
            <Link
              href="/activation/enseignant"
              className="text-blue-700 font-medium hover:underline"
            >
              Créer un compte enseignant
            </Link>
          </p>
        </div>
      </form>
    </main>
  );
}