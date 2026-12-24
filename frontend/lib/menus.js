export const MENU_DEFAUT = [{ href: '/dashboard', label: 'Tableau de bord' }];

export const MENUS = {
  ADMIN: [
    { href: '/dashboard', label: 'Tableau de bord' },
    { href: '/dashboard/utilisateurs', label: 'Utilisateurs & rôles' },
    { href: '/dashboard/departements', label: 'Départements & filières' },
    { href: '/dashboard/campagnes', label: 'Campagnes' },
  ],
  CHEF_DEPARTEMENT: [
    { href: '/dashboard', label: 'Tableau de bord' },
    { href: '/dashboard/candidats', label: 'Candidats' },
    { href: '/dashboard/enseignants', label: 'Enseignants' },
    { href: '/dashboard/disponibilites', label: 'Disponibilités' },
  ],
  ENSEIGNANT: [
    { href: '/dashboard', label: 'Tableau de bord' },
    { href: '/dashboard/disponibilites', label: 'Mes disponibilités' },
  ],
  ETUDIANT: [
    { href: '/dashboard', label: 'Tableau de bord' },
    { href: '/dashboard/dossier', label: 'Mon dossier' },
  ],
};