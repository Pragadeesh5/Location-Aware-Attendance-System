import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/index.js';
export function useLoad(path, params = {}, interval = 0) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);
  const query = JSON.stringify(params);
  const reload = useCallback(() => setVersion(value => value + 1), []);
  useEffect(() => {
    if (!path) { setResult(null); return; }
    let active = true;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const response = await api.get(path, { params: JSON.parse(query), signal: controller.signal });
        if (active) { setResult(response.data); setError(''); }
      } catch (failure) {
        if (active && failure.code !== 'ERR_CANCELED') setError(errorMessage(failure));
      } finally { if (active) setLoading(false); }
    }
    setResult(null);
    setError('');
    load();
    const timer = interval ? setInterval(load, interval) : null;
    return () => { active = false; controller.abort(); if (timer) clearInterval(timer); };
  }, [path, query, version, interval]);
  return { result, error, loading, reload };
}
