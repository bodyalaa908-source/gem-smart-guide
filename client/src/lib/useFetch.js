import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api/client';

// GET helper with loading / error / reload and request cancellation.
export function useFetch(url, params, enabled = true) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const key = JSON.stringify([url, params]);
  const tick = useRef(0);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!enabled || !url) return undefined;
    const ctl = new AbortController();
    const id = ++tick.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    api.get(url, { params, signal: ctl.signal })
      .then((r) => id === tick.current && setState({ data: r.data, loading: false, error: null }))
      .catch((e) => { if (e.code !== 'ERR_CANCELED' && id === tick.current) setState({ data: null, loading: false, error: errorMessage(e) }); });
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, reloadKey]);

  const reload = useCallback(() => setReloadKey((n) => n + 1), []);
  return { ...state, reload };
}
