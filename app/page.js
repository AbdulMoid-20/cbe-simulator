import Link from 'next/link';
import { Timer, ClipboardCheck, Target, NotebookPen, LineChart, ShieldCheck } from 'lucide-react';
import Logo from '@/components/Logo';
const FEATURES = [[Timer, 'Exam-day screen', 'Server-timed countdown, question navigator, review flags and autosave, modelled on the computer-based exam.'],
  [ClipboardCheck, 'Model answers', 'Every wrong answer comes with working, the correct answer and why yours was off.'],
  [Target, 'Weak-area finder', 'Topic accuracy builds from your real attempts, so revision goes where marks are lost.'],
  [NotebookPen, 'Mistakes notebook', 'Wrong answers are saved automatically. Retry them until they stick.'],
  [LineChart, 'Progress charts', 'Score trends, chapter accuracy and exam-to-exam comparison.'],
  [ShieldCheck, 'Your data is yours', 'Results are private to your account, and answers are marked on the server.']];
const TB = [['Machinery', '300,000', ''], ['Accumulated depreciation', '', '180,000'], ['Trade receivables', '95,000', ''], ['Trade payables', '', '62,000'], ['Sales', '', '540,000'], ['Purchases', '310,000', '']];
const NAV = [...Array(12)].map((_, i) => i < 4 ? 'a' : i === 4 ? 'f' : i < 7 ? 'v' : 'n');
const NS = { a: 'bg-ok text-white', f: 'bg-accent-50 text-amber-800 ring-1 ring-accent', v: 'bg-red-50 text-bad ring-1 ring-bad', n: 'bg-white text-slate-500 ring-1 ring-slate-200' };
export default function Home() {
  return (
    <div>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"><Logo dark={false} />
        <nav className="flex items-center gap-3"><Link className="btn-ghost" href="/login">Log in</Link><Link className="btn-primary" href="/signup">Create account</Link></nav></header>
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-12 lg:grid-cols-[1fr_1.05fr]">
        <div><h1 className="font-display text-5xl font-bold leading-[1.1] text-navy">Practise O1 on a screen that feels like exam day.</h1>
          <p className="mt-5 max-w-lg text-lg text-slate-600">Full 150-minute mocks, chapter and topic tests, and a model answer for every mistake. Built for ICMA Pakistan OL-1 students on Study Scheme-2025.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="btn-primary px-6 py-3 text-base" href="/signup">Start practising free</Link>
            <Link className="btn-ghost px-6 py-3 text-base" href="/login">I have an account</Link></div>
          <p className="mt-4 text-sm text-slate-500">30 MCQs, 2 descriptive and 3 numerical questions, marked out of 100.</p></div>
        <div className="rounded-2xl border border-line bg-white shadow-lift" aria-hidden="true">
          <div className="flex items-center justify-between rounded-t-2xl bg-navy px-4 py-2.5 text-white"><span className="text-sm font-semibold">O1 Full-length CBE Mock</span>
            <span className="tnum rounded bg-white/10 px-2.5 py-0.5 font-bold">01:47:32</span></div>
          <div className="grid grid-cols-[8.5rem_1fr]"><div className="border-r border-line p-3"><div className="grid grid-cols-4 gap-1.5">
            {NAV.map((s, i) => <span key={i} className={`tnum flex h-7 items-center justify-center rounded text-xs font-semibold ${NS[s]}`}>{i + 1}</span>)}</div></div>
            <div className="p-5"><p className="text-xs text-slate-500">Question 5 of 35 · 2 marks</p>
              <p className="mt-2 text-sm font-medium">Which total is the balancing figure on the credit side of this trial balance extract?</p>
              <table className="tnum mt-3 w-full text-xs"><thead><tr className="text-left text-slate-500"><th className="py-1">Account</th><th className="text-right">Dr</th><th className="text-right">Cr</th></tr></thead>
                <tbody>{TB.map(r => <tr key={r[0]} className="border-t border-line"><td className="py-1">{r[0]}</td><td className="text-right">{r[1]}</td><td className="text-right">{r[2]}</td></tr>)}</tbody></table>
              <div className="mt-4 space-y-1.5 text-sm">{['A', 'B', 'C'].map((o, i) => <div key={o} className={`rounded-md border px-3 py-1.5 ${i === 1 ? 'border-brand bg-brand-50' : 'border-line'}`}><b className="mr-2">{o}</b>{['Rs. 782,000', 'Rs. 802,000', 'Rs. 842,000'][i]}</div>)}</div></div></div></div>
      </section>
      <section className="border-y border-line bg-white"><div className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-3xl font-bold">Everything you need between now and the exam</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(([Icon, t, d]) => <div key={t} className="flex gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <div><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{d}</p></div></div>)}</div></div></section>
      <section className="mx-auto max-w-6xl px-6 py-16"><h2 className="font-display text-3xl font-bold">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">{[['Create a free account', 'Sign up in a minute with your email.'], ['Sit a mock or practise a topic', 'Full papers run to the real clock; short tests fit a spare 15 minutes.'], ['Learn from every mark lost', 'Read the model answers, then retry your mistakes until they are right.']].map(([t, d], i) =>
          <li key={t} className="card p-6"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{i + 1}</span>
            <h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></li>)}</ol></section>
      <footer className="bg-navy px-6 py-10 text-center text-sm text-slate-400"><p className="font-display text-lg font-bold text-white">Practice Smart. Prepare Better. Pass with Confidence.</p>
        <p className="mt-2">Practice questions are simulator-generated, not ICMA past-paper questions.</p></footer>
    </div>);
}
