'use client';
import Link from 'next/link';
import { ROLES, useProfil } from '@/components/AppShell';

export default function DashboardPage() {
  const profil = useProfil();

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

      {profil.role === 'ADMIN' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/departements"
            className="bg-white rounded-xl shadow p-5 hover:ring-2 hover:ring-blue-500"
          >
            <h2 className="font-semibold text-slate-900">
              Départements & filières
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Organiser la structure académique de l&apos;ENSPM.
            </p>
          </Link>
        </div>
      )}
    </div>
  );
}