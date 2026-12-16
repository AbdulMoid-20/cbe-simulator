// The real ICMA CBE Exam Simulator mark (public/logo-icon.png).
export function LogoMark({ className = 'h-10 w-10' }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-icon.png" alt="" width="64" height="64" className={`${className} object-contain`} />;
}
export default function Logo({ dark = true }) {
  return <span className="flex items-center gap-3"><LogoMark className="h-11 w-11" />
    <span className="leading-tight"><span className={`block font-display text-xl font-bold tracking-wide ${dark ? 'text-white' : 'text-navy'}`}>ICMA</span>
      <span className={`block text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>CBE Exam Simulator</span></span></span>;
}
