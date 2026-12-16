'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import AuthShell from '@/components/AuthShell';
export default function Forgot() {
  const [email, setEmail] = useState(''), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setErr('');
    try { setMsg((await api('/auth/forgot-password', { method: 'POST', body: { email } })).message); } catch (x) { setErr(x.message); } setBusy(false); }
  return <AuthShell><h1 className="font-display text-3xl font-bold">Reset your password</h1>
    {msg ? <p role="status" className="mt-6 rounded-md bg-green-50 p-3 text-sm">{msg} The link works for 30 minutes.</p> :
      <form onSubmit={submit} className="mt-8 space-y-5"><label className="block text-sm font-semibold">Email<input className="field mt-1" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}<button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>}
    <p className="mt-4 text-sm"><Link className="text-brand" href="/login">Back to log in</Link></p></AuthShell>;
}
