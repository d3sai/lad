import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import * as data from './data';
import type { Expense, InboxRecord, ShoppingItem } from './data';

export const ONBOARDED = 'lad:onboarded';

function useStoreState() {
  const [inbox, setInbox] = useState<InboxRecord[]>(data.inbox);
  const [expenses, setExpenses] = useState<Expense[]>(data.expenses);
  const [shopping, setShopping] = useState<ShoppingItem[]>(data.shopping);
  const [reminder, setReminder] = useState(true);
  const [reminderDays, setReminderDays] = useState(2);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number>(undefined);
  const nextId = useRef(100);

  const showToast = (text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2500);
  };

  return {
    inbox, expenses, shopping, reminder, reminderDays, lastAddedId, toast, subscriptions: data.subscriptions,
    confirm: (id: string) => setInbox(list => list.map(r => (r.id === id ? { ...r, confirmed: true } : r))),
    confirmAll: () => setInbox(list => list.map(r => ({ ...r, confirmed: true }))),
    addTestRecord: () =>
      setInbox(list => [
        { id: `t${nextId.current++}`, merchant: 'Тестова оплата', category: 'Продукти', amount: 1, time: 'зараз', icon: 'receipt-text', card: 'Apple Pay', confirmed: false },
        ...list,
      ]),
    addExpense: (e: Omit<Expense, 'id' | 'day' | 'time'>) => {
      const id = `n${nextId.current++}`;
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setExpenses(list => [{ ...e, id, day: data.TODAY, time }, ...list]);
      setLastAddedId(id);
      showToast('Витрату збережено');
      return id;
    },
    updateExpense: (id: string, fields: Partial<Expense>) => {
      setExpenses(list => list.map(e => (e.id === id ? { ...e, ...fields } : e)));
      showToast('Зміни збережено');
    },
    clearLastAdded: () => setLastAddedId(null),
    removeExpense: (id: string) => setExpenses(list => list.filter(e => e.id !== id)),
    toggleItem: (id: string) => setShopping(list => list.map(i => (i.id === id ? { ...i, done: !i.done } : i))),
    addItem: (name: string, price: number) =>
      setShopping(list => [...list, { id: `p${nextId.current++}`, name, price, done: false }]),
    setReminder,
    setReminderDays,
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
