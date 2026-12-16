'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import AuthShell from '@/components/AuthShell';
const FIELDS = [['fullName', 'Full name', 'text'], ['email', 'Email', 'email'], ['password', 'Password', 'password'],
  ['confirmPassword', 'Confirm password', 'password'], ['icmaRegNo', 'ICMA registration number (optional)', 'text']];
export default function Signup() {
  const router = useRouter();
  const [f, setF] = useState({ fullName: '', email: '', password: '', confirmPassword: '', icmaRegNo: '' });
  const [errs, setErrs] = useState({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErrs({}); setMsg('');
    try { await api('/auth/register', { method: 'POST', body: { ...f, level: 'OL-1' } }); router.replace('/login?registered=1'); }
    catch (x) { setErrs(x.details || {}); setMsg(x.message); setBusy(false); }
  }
  return (
    <AuthShell>
      <h1 className="font-display text-3xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">Level: Operational Level 1 (OL-1)</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {FIELDS.map(([k, label, type]) => (
          <label key={k} className="block text-sm font-semibold">{label}
            <input className="field mt-1" type={type} required={k !== 'icmaRegNo'} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
            {errs[k] && <span className="mt-1 block text-xs font-normal text-bad">{errs[k][0]}</span>}
          </label>))}
        <p className="text-xs text-slate-600">Use 8+ characters with upper and lower case letters, a number and a symbol.</p>
        {msg && !Object.keys(errs).length && <p role="alert" className="text-sm text-bad">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-4 text-sm">Already registered? <Link className="font-semibold text-brand" href="/login">Log in</Link></p>
    </AuthShell>);
}
