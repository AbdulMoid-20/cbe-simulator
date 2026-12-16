'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import AuthShell from '@/components/AuthShell';
function Reset() {
  const router = useRouter(), token = useSearchParams().get('token') || '';
  const [f, setF] = useState({ password: '', confirmPassword: '' }), [errs, setErrs] = useState({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setErrs({}); setMsg('');
    try { await api('/auth/reset-password', { method: 'POST', body: { token, ...f } }); router.replace('/login?reset=1'); }
    catch (x) { setErrs(x.details || {}); setMsg(x.message); setBusy(false); } }
  if (token.length !== 64) return <AuthShell><p>This reset link is incomplete. <Link className="text-brand" href="/forgot-password">Request a new one</Link>.</p></AuthShell>;
  return <AuthShell><h1 className="font-display text-3xl font-bold">Choose a new password</h1>
    <form onSubmit={submit} className="mt-8 space-y-5">{[['password', 'New password'], ['confirmPassword', 'Confirm new password']].map(([k, l]) =>
      <label key={k} className="block text-sm font-semibold">{l}<input className="field mt-1" type="password" required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
        {errs[k] && <span className="mt-1 block text-xs font-normal text-bad">{errs[k][0]}</span>}</label>)}
      <p className="text-xs text-slate-600">8+ characters with upper and lower case letters, a number and a symbol.</p>
      {msg && !Object.keys(errs).length && <p role="alert" className="text-sm text-bad">{msg} <Link className="text-brand" href="/forgot-password">Request a new link</Link>.</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></form></AuthShell>;
}
export default function Page() { return <Suspense><Reset /></Suspense>; }
