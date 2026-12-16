'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
export default function Profile() {
  const [me, setMe] = useState(null), [p, setP] = useState({ fullName: '', icmaRegNo: '' }), [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState({}), [errs, setErrs] = useState({});
  useEffect(() => { api('/auth/me').then(m => { setMe(m); setP({ fullName: m.profile?.fullName || '', icmaRegNo: m.profile?.icmaRegNo || '' }); }); }, []);
  async function saveProfile(e) { e.preventDefault(); setMsg({});
    try { await api('/me/profile', { method: 'PATCH', body: p }); setMsg({ profile: 'Profile saved.' }); } catch (x) { setMsg({ profile: x.message }); } }
  async function changePw(e) { e.preventDefault(); setMsg({}); setErrs({});
    try { setMsg({ pw: (await api('/me/profile/password', { method: 'POST', body: pw })).message }); setPw({ currentPassword: '', newPassword: '' }); }
    catch (x) { setErrs(x.details || {}); setMsg({ pw: x.message }); } }
  if (!me) return <p className="mt-24 text-center text-slate-600">Loading…</p>;
  return <main className="mx-auto max-w-xl px-4 py-8"><h1 className="text-2xl font-bold">Profile and settings</h1>
    <p className="mt-1 text-sm text-slate-600">{me.user.email} · Level OL-1 · member since {new Date(me.user.createdAt).toLocaleDateString('en-PK', { month: 'long', year: 'numeric' })}</p>
    <form onSubmit={saveProfile} className="mt-6 space-y-4 rounded-lg border border-line bg-white p-5"><h2 className="font-bold">Your details</h2>
      <label className="block text-sm font-semibold">Full name<input className="field mt-1" required value={p.fullName} onChange={e => setP({ ...p, fullName: e.target.value })} /></label>
      <label className="block text-sm font-semibold">ICMA registration number (optional)<input className="field mt-1" value={p.icmaRegNo} onChange={e => setP({ ...p, icmaRegNo: e.target.value })} /></label>
      {msg.profile && <p role="status" className="text-sm">{msg.profile}</p>}<button className="btn-primary">Save details</button></form>
    <form onSubmit={changePw} className="mt-6 space-y-4 rounded-lg border border-line bg-white p-5"><h2 className="font-bold">Change password</h2>
      {[['currentPassword', 'Current password'], ['newPassword', 'New password']].map(([k, l]) => <label key={k} className="block text-sm font-semibold">{l}
        <input className="field mt-1" type="password" required value={pw[k]} onChange={e => setPw({ ...pw, [k]: e.target.value })} />
        {errs[k] && <span className="mt-1 block text-xs font-normal text-bad">{errs[k][0]}</span>}</label>)}
      {msg.pw && <p role="status" className="text-sm">{msg.pw}</p>}<button className="btn-primary">Change password</button></form></main>;
}
