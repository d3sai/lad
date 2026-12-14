import { useEffect, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { parseLoose } from '../money';
import { ONBOARDED, useStore } from '../store';

/** Точка входу автоматизації «Команд»: …/#/capture?m=Продавець&a=Сума&c=Картка → запис у «Вхідних». */
export default function Capture() {
  const [params] = useSearchParams();
  const { capture } = useStore();
  const done = useRef(false);
  const amount = parseLoose(params.get('a') ?? '');
  const merchant = (params.get('m') ?? '').trim() || 'Оплата Apple Pay';

  useEffect(() => {
    if (done.current || amount <= 0) return;
    done.current = true;
    capture({ merchant, amount, card: params.get('c')?.trim() || undefined });
    localStorage.setItem(ONBOARDED, '1');
  }, [amount, merchant, params, capture]);

  return <Navigate to="/inbox" replace />;
}
