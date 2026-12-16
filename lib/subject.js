import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
export function useSubject(code = 'O1') {
  const [s, setS] = useState(null);
  useEffect(() => { api(`/subjects/${code}`).then(setS).catch(() => setS({ chapters: [] })); }, [code]);
  return s;
}
