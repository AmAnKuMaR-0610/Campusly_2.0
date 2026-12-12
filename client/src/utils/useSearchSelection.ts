import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export function useSearchSelection<T>(kind: 'event' | 'club' | 'stall', select: (item: T) => void) {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const id = location.state?.openId;
  useEffect(() => {
    if (typeof id !== 'string') return;
    const controller = new AbortController();
    api.get<Record<string, T>>(`/${kind}s/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) select(data[kind]); })
      .catch((err) => { if (!controller.signal.aborted) showToast(getErrorMessage(err), 'error'); })
      .finally(() => {
        if (!controller.signal.aborted) navigate(location.pathname, { replace: true, state: null });
      });
    return () => controller.abort();
  }, [id, kind, select, navigate, location.pathname, showToast]);
}
