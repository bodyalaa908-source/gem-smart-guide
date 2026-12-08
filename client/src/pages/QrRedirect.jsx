import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../api/client';
import { ErrorBlock, Loading } from '../components/StateBlock';

// A scanned QR code lands here and resolves to the real exhibit record; audio guide is offered right away.
export default function QrRedirect() {
  const { code } = useParams();
  const { t } = useTranslation();
  const [state, setState] = useState({ path: null, error: null });
  useEffect(() => {
    api.get(`/qr/resolve/${code}`).then((r) => setState({ path: r.data.path, error: null })).catch((e) => setState({ path: null, error: errorMessage(e) }));
  }, [code]);
  if (state.path) return <Navigate to={`${state.path}?audio=0`} replace />;
  if (state.error) return <ErrorBlock message={state.error === 'QR code not found' ? t('exhibits.notFound') : state.error} />;
  return <Loading />;
}
