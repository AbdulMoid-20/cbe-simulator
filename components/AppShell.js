'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import { LogoMark } from '@/components/Logo';

const isActive = (path, href) => path === href || (href !== '/admin' && path.startsWith(href + '/'));

// Narrow icon rail on desktop (icon over label); a roomier list inside the mobile drawer.
function Rail({ items, path, wide }) {
  return (
    <div className="flex h-full flex-col bg-navy">
      <Link href={items[0].href} aria-label="Home" className={`flex justify-center ${wide ? 'px-5 pb-4 pt-6' : 'pb-3 pt-5'}`}>
        <span className="flex items-center gap-3"><LogoMark className={wide ? 'h-12 w-12' : 'h-14 w-14'} />{wide && <span className="font-display text-xl font-bold tracking-wide text-white">ICMA</span>}</span></Link>
      <nav aria-label="Main" className="no-scrollbar flex-1 overflow-y-auto px-2.5 pb-4">
        <ul className="space-y-1">{items.map(({ href, label, icon: Icon }) => { const on = isActive(path, href);
          return <li key={href}><Link href={href} aria-current={on ? 'page' : undefined}
            className={`flex rounded-xl transition ${wide ? 'items-center gap-3 px-4 py-3 text-sm' : 'flex-col items-center gap-1.5 px-1 py-3 text-[11px] leading-tight'} font-medium ${on ? 'bg-navy-700 text-white shadow-inner ring-1 ring-white/5' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
            <Icon className={`${wide ? 'h-5 w-5' : 'h-6 w-6'} ${on ? 'text-accent' : ''}`} aria-hidden="true" /><span className="text-center">{label}</span></Link></li>; })}</ul>
      </nav>
    </div>);
}

function UserMenu({ user, menu, onLogout }) {
  const [open, setOpen] = useState(false), ref = useRef(null);
  useEffect(() => {
    const away = e => ref.current && !ref.current.contains(e.target) && setOpen(false), esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, []);
  const initials = (user?.name || user?.sub || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-100">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{initials}</span>
        <span className="hidden leading-tight sm:block"><span className="block text-sm font-semibold">{user?.name || 'Account'}</span><span className="block text-xs text-slate-500">{user?.role}</span></span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
      {open && <div role="menu" className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-white shadow-lift">
        <div className="border-b border-line px-4 py-3"><p className="truncate text-sm font-semibold">{user?.name}</p><p className="truncate text-xs text-slate-500">{user?.sub}</p></div>
        {menu.map(({ href, label, icon: Icon }) => <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"><Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />{label}</Link>)}
        <button role="menuitem" onClick={onLogout} className="flex w-full items-center gap-3 border-t border-line px-4 py-2.5 text-sm text-bad hover:bg-red-50"><LogOut className="h-4 w-4" aria-hidden="true" />Log out</button></div>}
    </div>);
}

export default function AppShell({ items, menu = [], user, onLogout, children }) {
  const path = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="fixed inset-0 overflow-hidden bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-28 lg:block"><Rail items={items} path={path} /></aside>
      {/* The frame is fixed to the window and this column is its own positioned scroll container, so absolutely positioned bits (e.g. sr-only text) can never stretch the page and add a second scrollbar */}
      <div className="relative h-full overflow-y-auto lg:pl-28">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/70 bg-canvas/90 px-4 backdrop-blur sm:px-8">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
          <LogoMark className="h-9 w-9 lg:hidden" />
          <div className="ml-auto"><UserMenu user={user} menu={menu} onLogout={onLogout} /></div></header>
        {children}
      </div>
      {open && <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} />
        <aside className="absolute inset-y-0 left-0 w-72 shadow-lift"><Rail items={items} path={path} wide />
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 rounded-md p-2 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button></aside></div>}
    </div>);
}
