import { useEffect, useState } from 'react';
import apiClient from '@/apiClient';

export default function HealthPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiClient.get('/health')
      .then(r => setData(r.data))
      .catch(e => setErr(e.message));
  }, []);

  return (
    <main>
      <h1>OYEME • Health Check</h1>
      {err && <p style={{color:'red'}}>Error: {err}</p>}
      {!data && !err && <p>Cargando...</p>}
      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </main>
  );
}
