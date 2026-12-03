'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import BoutonRetour from '@/components/BoutonRetour';
import Logo from '@/components/Logo';
import { apiFetch, viderSession } from '@/lib/api';
import { MENU_DEFAUT, MENUS } from '@/lib/menus';

export const ROLES = {
  ADMIN: 'Administrateur',
  CHEF_DEPARTEMENT: 'Chef de département',
  RESP_ACADEMIQUE: 'Responsable académique',
  ENSEIGNANT: 'Enseignant',
  ETUDIANT: 'Étudiant',
};

const ProfilContext = createContext(null);

export function useProfil() {
  return useContext(ProfilContext);
}

// /dashboard/departements -> /dashboard ; /dashboard/a/b -> /dashboard/a
function pageParente(chemin) {
  const parent = chemin.split('/').slice(0, -1).join('/');
  return parent || '/dashboard';
}

export default function AppShell({ children }) {
  const [profil, setProfil] = useState(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    apiFetch('/auth/me/')
      .then(async (res) => {
        if (res.ok) setProfil(await res.json());
        else router.push('/login');
      })
      .catch(() => router.push('/login'));
  }, [router]);

  async function deconnexion() {
    try {
      await apiFetch('/auth/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh: localStorage.getItem('refresh') }),
      });
    } finally {
      viderSession();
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

  const menu = MENUS[profil.role] ?? MENU_DEFAUT;
  const parent = pageParente(pathname);
  const afficherRetour = pathname !== '/dashboard';

  return (
    <ProfilContext.Provider value={profil}>
      <div className="min-h-screen bg-slate-100">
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

        <div className="flex">
          <nav className="w-60 bg-white min-h-[calc(100vh-65px)] border-r border-slate-200 p-4 space-y-1">
            {menu.map((item) => {
              const actif = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-3 py-2 text-sm ${
                    actif
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {actif ? '▸ ' : ''}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <main className="flex-1 p-6 space-y-4">
            {afficherRetour && (
              <BoutonRetour
                href={parent}
                label={
                  parent === '/dashboard' ? 'Retour au tableau de bord' : 'Retour'
                }
              />
            )}
            {children}
          </main>
        </div>
      </div>
    </ProfilContext.Provider>
  );
}