'use client';
import { useRouter } from 'next/navigation';

export default function BoutonRetour({
  href,
  onClick,
  label = 'Retour',
  className = '',
}) {
  const router = useRouter();

  function retour() {
    if (onClick) onClick();
    else if (href) router.push(href);
    else router.back();
  }

  return (
    <button
      type="button"
      onClick={retour}
      className={`inline-flex items-center gap-1 text-sm text-slate-700 border border-slate-300 bg-white rounded-lg px-3 py-1.5 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 ${className}`}
    >
      <span aria-hidden="true">←</span>
      {label}
    </button>
  );
}