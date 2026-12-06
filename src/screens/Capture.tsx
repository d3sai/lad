import { useEffect, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { parseLoose } from '../money';
import { ONBOARDED, useStore } from '../store';

/** Точка входу автоматизації «Команд»: …/#/capture?m=Продавець&a=Сума&c=Картка → запис у «Вхідних». */
export default function Capture() {
  const [params] = useSearchParams();
  const { capture, ready } = useStore();
  const done = useRef(false);
  const amount = parseLoose(params.get('a') ?? '');
  const merchant = (params.get('m') ?? '').trim() || 'Оплата Apple Pay';

  useEffect(() => {
    if (!ready || done.current || amount <= 0) return; // спершу дочекатися даних акаунта
    done.current = true;
    capture({ merchant, amount, card: params.get('c')?.trim() || undefined });
    localStorage.setItem(ONBOARDED, '1');
  }, [ready, amount, merchant, params, capture]);

  return ready || amount <= 0 ? <Navigate to="/inbox" replace /> : <p className="caption secondary center scan-tip" role="status">Збереження оплати…</p>;
}
