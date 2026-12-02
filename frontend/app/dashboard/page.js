'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';

const API = process.env.NEXT_PUBLIC_API_URL;

const ROLES = {
  ADMIN: 'Administrateur',
  CHEF_DEPARTEMENT: 'Chef de département',
  RESP_ACADEMIQUE: 'Responsable académique',
  ENSEIGNANT: 'Enseignant',
  ETUDIANT: 'Étudiant',
};

async function chargerProfil() {
  const access = localStorage.getItem('access');
  if (!access) return null;

  let res = await fetch(`${API}/auth/me/`, {
    headers: { Authorization: `Bearer ${access}` },
  });

  // Jeton expiré : on tente un rafraîchissement
  if (res.status === 401) {
    const refresh = localStorage.getItem('refresh');
    if (!refresh) return null;

    const r = await fetch(`${API}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!r.ok) return null;

    const data = await r.json();
    localStorage.setItem('access', data.access);
    if (data.refresh) localStorage.setItem('refresh', data.refresh);

    res = await fetch(`${API}/auth/me/`, {
      headers: { Authorization: `Bearer ${data.access}` },
    });
  }

  return res.ok ? res.json() : null;
}

export default function DashboardPage() {
  const [profil, setProfil] = useState(null);
  const router = useRouter();

  useEffect(() => {
    chargerProfil().then((p) => {
      if (p) setProfil(p);
      else router.push('/login');
    });
  }, [router]);

  async function deconnexion() {
    const access = localStorage.getItem('access');
    const refresh = localStorage.getItem('refresh');
    try {
      await fetch(`${API}/auth/logout/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${access}`,
        },
        body: JSON.stringify({ refresh }),
      });
    } finally {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      router.push('/login');
    }
  }

  if (!profil) {
    return (
      <main className="min-h-screen flex items-center justify-center text-slate-500">
        Chargement...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-white shadow px-6 py-3 flex items-center justify-between">
        <Logo taille={40} />
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{profil.email}</span>
          <span className="text-xs bg-blue-100 text-blue-800 rounded-full px-3 py-1">
            {ROLES[profil.role] ?? profil.role}
          </span>
          <button
            onClick={deconnexion}
            className="text-sm border border-slate-300 rounded-lg px-3 py-1 hover:bg-slate-50"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <section className="p-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Bienvenue {profil.first_name || profil.email}
          </h2>
          <p className="text-slate-600 mt-1">
            Espace : {ROLES[profil.role] ?? profil.role}
          </p>
        </div>
      </section>
    </main>
  );
}