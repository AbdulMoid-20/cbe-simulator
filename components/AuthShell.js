import Link from 'next/link';
import { ClipboardCheck, Timer, Target } from 'lucide-react';
import Logo from '@/components/Logo';
const POINTS = [[Timer, 'Server-timed papers', 'Refresh or reconnect mid-exam and your answers and clock are exactly where you left them.'],
  [ClipboardCheck, 'A model answer for every mistake', 'Step-by-step workings and the reason your answer was wrong.'],
  [Target, 'Weak topics found for you', 'Accuracy is tracked per topic across every attempt.']];
export default function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside style={{ background: 'radial-gradient(40rem 26rem at 100% 0%, rgba(84,42,131,.7), transparent 65%), radial-gradient(28rem 20rem at 0% 100%, rgba(214,173,96,.14), transparent 70%), #100D1C' }} className="ledger relative hidden flex-col justify-between p-12 text-white lg:flex">
        <Link href="/"><Logo /></Link>
        <div className="max-w-md">
          <h2 className="font-display text-4xl font-bold leading-tight">Sit the paper before the paper sits you.</h2>
          <p className="mt-4 text-slate-300">Timed O1 Fundamentals of Financial Accounting mocks on a screen built like the real computer-based exam.</p>
          <ul className="mt-10 space-y-6">{POINTS.map(([Icon, t, d]) => <li key={t} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10"><Icon className="h-5 w-5 text-accent" aria-hidden="true" /></span>
            <span><span className="block font-semibold">{t}</span><span className="block text-sm text-slate-400">{d}</span></span></li>)}</ul>
        </div>
        <p className="text-xs text-slate-500">Practice questions are simulator-generated, not ICMA past-paper questions.</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm"><Link href="/" className="mb-10 block lg:hidden"><Logo dark={false} /></Link>{children}</div>
      </main>
    </div>);
}
