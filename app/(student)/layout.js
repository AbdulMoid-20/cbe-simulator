'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, PencilLine, History, LineChart, Target, NotebookPen, Bookmark, UserRound } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { api } from '@/lib/api';
const ITEMS = [{ href: '/dashboard', label: 'Home', icon: Home }, { href: '/practice', label: 'Practice', icon: PencilLine }, { href: '/history', label: 'History', icon: History },
  { href: '/performance', label: 'Progress', icon: LineChart }, { href: '/weak-areas', label: 'Weak areas', icon: Target }, { href: '/notebook', label: 'Notebook', icon: NotebookPen },
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark }];
export default function StudentLayout({ children }) {
  const router = useRouter(), [me, setMe] = useState(null);
  useEffect(() => { api('/auth/me').then(setMe).catch(() => {}); }, []);
  async function logout() { await api('/auth/logout', { method: 'POST' }).catch(() => {}); router.replace('/login'); }
  return <AppShell items={ITEMS} menu={[{ href: '/profile', label: 'Profile and settings', icon: UserRound }]} onLogout={logout}
    user={me && { name: me.profile?.fullName, sub: me.user.email, role: 'Student' }}>{children}</AppShell>;
}
