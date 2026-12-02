import Image from 'next/image';

export default function Logo({ taille = 40, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Image
        src="/logo-enspm.png"
        alt="Logo de l'ENSPM"
        width={taille}
        height={taille}
        priority
      />
      <span className="font-bold text-slate-900">SIGS-ENSPM</span>
    </div>
  );
}