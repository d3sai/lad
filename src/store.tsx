import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { demo, empty, type Data, type Expense, type Subscription } from './data';
import { nowTime, today } from './dates';
import { guess } from './rules';

export const ONBOARDED = 'lad:onboarded';
const KEY = 'lad:data:v1';

/** Дані зберігаються на пристрої (localStorage). Підтверджені записи зникають із «Вхідних» після перезапуску. */
function load(): Data {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const data = JSON.parse(saved) as Data;
      return { ...data, inbox: data.inbox.filter(r => !r.confirmed) };
    }
  } catch { /* пошкоджені дані — почати з демо */ }
  return demo(today());
}

const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export type NewExpense = Omit<Expense, 'id' | 'day' | 'time'> & Partial<Pick<Expense, 'day' | 'time'>>;

function useStoreState() {
  const [data, setData] = useState<Data>(load);
  const ref = useRef(data); // актуальний стан для послідовних змін в одній дії
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; info?: boolean } | null>(null);
  const toastTimer = useRef<number>(undefined);

  const show = (d: Data) => { ref.current = d; setData(d); };

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);

  /** Плашка внизу екрана: успіх (зелена, з ✓) або інформація (синя). */
  const showToast = (text: string, ms = 2500, info = false) => {
    setToast({ text, info });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  };
  const replace = show;
  const patch = (fn: (d: Data) => Partial<Data>) => replace({ ...ref.current, ...fn(ref.current) });

  const addExpense = (e: NewExpense) => {
    const id = uid('x');
    patch(d => ({ expenses: [{ day: today(), time: nowTime(), ...e, id }, ...d.expenses] }));
    setLastAddedId(id);
    showToast('Витрату збережено');
    return id;
  };

  /** Оплата з автоматизації «Команд» (або тестова): одразу у витрати і у «Вхідні» на перевірку. */
  const capture = ({ merchant, amount, card }: { merchant: string; amount: number; card?: string }) => {
    const id = uid('x');
    const g = guess(merchant);
    patch(d => ({
      expenses: [{ id, merchant, amount, day: today(), time: nowTime(), category: g.category, icon: g.icon, card: card || 'Apple Pay' }, ...d.expenses],
      inbox: [{ id: uid('r'), expenseId: id, uncertain: !g.sure, confirmed: false }, ...d.inbox],
    }));
  };

  return {
    ...data, lastAddedId, toast, showToast,
    expenseById: (id: string) => data.expenses.find(e => e.id === id),
    confirm: (id: string) => patch(d => ({ inbox: d.inbox.map(r => (r.id === id ? { ...r, confirmed: true, uncertain: false } : r)) })),
    confirmAll: () => patch(d => ({ inbox: d.inbox.map(r => ({ ...r, confirmed: true, uncertain: false })) })),
    capture,
    addTestRecord: () => capture({ merchant: 'Тестова оплата', amount: 1 }),
    addExpense,
    updateExpense: (id: string, fields: Partial<Expense>, quiet = false) => {
      patch(d => ({ expenses: d.expenses.map(e => (e.id === id ? { ...e, ...fields } : e)) }));
      if (!quiet) showToast('Зміни збережено');
    },
    clearLastAdded: () => setLastAddedId(null),
    removeExpense: (id: string) => patch(d => ({ expenses: d.expenses.filter(e => e.id !== id), inbox: d.inbox.filter(r => r.expenseId !== id) })),
    toggleItem: (id: string) => patch(d => ({ shopping: d.shopping.map(i => (i.id === id ? { ...i, done: !i.done } : i)) })),
    addItem: (name: string, price: number) => patch(d => ({ shopping: [...d.shopping, { id: uid('p'), name, price, done: false }] })),
    clearDone: () => patch(d => ({ shopping: d.shopping.filter(i => !i.done) })),
    saveSubscription: (s: Omit<Subscription, 'id'> & { id?: string }) => patch(d => ({
      subscriptions: s.id ? d.subscriptions.map(x => (x.id === s.id ? { ...x, ...s } as Subscription : x)) : [...d.subscriptions, { ...s, id: uid('s') }],
    })),
    removeSubscription: (id: string) => patch(d => ({ subscriptions: d.subscriptions.filter(s => s.id !== id) })),
    addCard: (card: string) => patch(d => ({ cards: [...d.cards, card] })),
    removeCard: (card: string) => patch(d => ({ cards: d.cards.filter(c => c !== card) })),
    setReminder: (reminder: boolean) => patch(() => ({ reminder })),
    setReminderDays: (reminderDays: number) => patch(() => ({ reminderDays })),
    resetDemo: () => replace(demo(today())),
    clearAll: () => replace(empty()),
  };
}

type Store = ReturnType<typeof useStoreState>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <StoreContext.Provider value={useStoreState()}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore outside StoreProvider');
  return store;
}
