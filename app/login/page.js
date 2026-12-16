'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import AuthShell from '@/components/AuthShell';
function Login() {
  const router = useRouter(), qs = useSearchParams(), next = qs.get('next');
  const [f, setF] = useState({ email: '', password: '', rememberMe: false }), [show, setShow] = useState(false);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api('/auth/login', { method: 'POST', body: f }); router.replace(next || (r.user.role === 'admin' ? '/admin' : r.user.role === 'reviewer' ? '/admin/questions' : '/dashboard')); } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <AuthShell>
      <h1 className="font-display text-3xl font-bold">Log in to ICMA CBE Simulator</h1>
      {qs.get('registered') && <p role="status" className="mt-3 rounded-md bg-green-50 p-3 text-sm text-ok">Account created. Log in to continue.</p>}
      {qs.get('reset') && <p role="status" className="mt-3 rounded-md bg-green-50 p-3 text-sm text-ok">Password updated. Log in with your new password.</p>}
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block text-sm font-semibold">Email<input className="field mt-1" type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Password
          <div className="mt-1 flex gap-2"><input className="field" type={show ? 'text' : 'password'} required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
            <button type="button" className="btn-ghost" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>
        <div className="flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.rememberMe} onChange={e => setF({ ...f, rememberMe: e.target.checked })} />Remember me</label><Link className="text-sm text-brand" href="/forgot-password">Forgot password?</Link></div>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-4 text-sm">New here? <Link className="font-semibold text-brand" href="/signup">Create an account</Link></p>
    </AuthShell>);
}
export default function Page() { return <Suspense><Login /></Suspense>; }
