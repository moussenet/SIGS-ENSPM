'use client';
import Link from 'next/link';
import { ROLES, useProfil } from '@/components/AppShell';

const CARTES = {
  ADMIN: [
    {
      href: '/dashboard/utilisateurs',
      titre: 'Utilisateurs & rôles',
      texte: 'Créer les comptes de gestion et activer ou désactiver les comptes.',
    },
    {
      href: '/dashboard/departements',
      titre: 'Départements & filières',
      texte: "Organiser la structure académique de l'ENSPM.",
    },
  ],
  CHEF_DEPARTEMENT: [
    {
      href: '/dashboard/candidats',
      titre: 'Candidats',
      texte: 'Importer la liste des étudiants de votre département.',
    },
    {
      href: '/dashboard/enseignants',
      titre: 'Enseignants',
      texte: 'Importer la liste des enseignants de votre département.',
    },
  ],
  ETUDIANT: [
    {
      href: '/dashboard/dossier',
      titre: 'Mon dossier',
      texte: 'Renseigner le titre de votre mémoire, le déposer et le soumettre.',
    },
  ],
};

export default function DashboardPage() {
  const profil = useProfil();
  const cartes = CARTES[profil.role] ?? [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-6">
        <h1 className="text-lg font-semibold text-slate-900">
          Bienvenue {profil.first_name || profil.email}
        </h1>
        <p className="text-slate-600 mt-1">
          Espace : {ROLES[profil.role] ?? profil.role}
        </p>
      </div>

      {cartes.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {cartes.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="bg-white rounded-xl shadow p-5 hover:ring-2 hover:ring-blue-500"
            >
              <h2 className="font-semibold text-slate-900">{c.titre}</h2>
              <p className="text-sm text-slate-600 mt-1">{c.texte}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}