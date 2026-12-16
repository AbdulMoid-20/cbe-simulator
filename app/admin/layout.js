'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Role } from '@/lib/role';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, ListChecks, Users, Settings2, ScrollText, GraduationCap } from 'lucide-react';
import AppShell from '@/components/AppShell';
export default function AdminLayout({ children }) {
  const router = useRouter(), [me, setMe] = useState(null), [err, setErr] = useState('');
  useEffect(() => { api('/auth/me').then(setMe).catch(e => setErr(e.message)); }, []);
  async function logout() { await api('/auth/logout', { method: 'POST' }).catch(() => {}); router.replace('/login'); }
  if (err) return <p role="alert" className="mt-24 text-center text-bad">{err}</p>;
  if (!me) return <p className="mt-24 text-center text-slate-600">Checking access…</p>;
  if (!['admin', 'reviewer'].includes(me.user.role)) return <main className="mx-auto mt-24 max-w-md px-4 text-center">
    <p className="font-semibold">This area is for administrators and reviewers.</p><Link className="btn-ghost mt-4" href="/dashboard">Go to your dashboard</Link></main>;
  const isAdmin = me.user.role === 'admin';
  const items = [...(isAdmin ? [{ href: '/admin', label: 'Overview', icon: LayoutDashboard }] : []), { href: '/admin/questions', label: 'Questions', icon: ListChecks },
    ...(isAdmin ? [{ href: '/admin/students', label: 'Students', icon: Users }, { href: '/admin/settings', label: 'Settings', icon: Settings2 }, { href: '/admin/audit', label: 'Audit log', icon: ScrollText }] : [])];
  return <AppShell items={items} menu={[{ href: '/dashboard', label: 'Switch to student view', icon: GraduationCap }]} onLogout={logout}
    user={{ name: me.profile?.fullName || (isAdmin ? 'Administrator' : 'Reviewer'), sub: me.user.email, role: isAdmin ? 'Administrator' : 'Reviewer' }}>
    <Role.Provider value={me.user.role}>{children}</Role.Provider></AppShell>;;
}
