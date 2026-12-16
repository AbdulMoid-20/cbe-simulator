import './globals.css';
export const metadata = { title: 'ICMA CBE Simulator', description: 'Practice Smart. Prepare Better. Pass with Confidence.',
  openGraph: { title: 'ICMA CBE Exam Simulator', description: 'Operational Level 1 (OL-1) computer-based exam practice', images: ['/logo-full.jpg'] } };
export default function RootLayout({ children }) {
  return <html lang="en"><body className="font-sans">{children}</body></html>;
}
