import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';

const urls = import.meta.glob('../assets/icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const iconUrl = (name: string) => urls[`../assets/icons/${name}.svg`];

/** SVG з Figma як маска: колір береться з currentColor, тож іконка міняє колір разом зі станом. */
export function Icon({ name, size = 24, className = '' }: { name: string; size?: number; className?: string }) {
  const style = { '--src': `url("${iconUrl(name)}")`, width: size, height: size } as CSSProperties;
  return <span className={`icon ${className}`} style={style} aria-hidden="true" />;
}

export function IconBox({ name, size = 36, icon = 20, className = '' }: { name: string; size?: number; icon?: number; className?: string }) {
  return (
    <span className={`icon-box ${className}`} style={{ width: size, height: size }}>
      <Icon name={name} size={icon} />
    </span>
  );
}

/** Великий заголовок вкладки + кнопка «Налаштування». */
export function LargeHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="large-header">
      <h1>{title}</h1>
      <Link to="/settings" className="settings-btn" aria-label="Налаштування">
        <span className="settings-ring"><Icon name="settings" size={18} /></span>
      </Link>
      {children}
    </header>
  );
}

/** Навігаційна панель екрана другого рівня: «‹ Назад», заголовок, дія праворуч. */
export function NavBar({ back, fallback = '/inbox', title, right }: {
  back?: string; fallback?: string; title?: string; right?: ReactNode;
}) {
  const navigate = useNavigate();
  // Відкрито за прямим посиланням — історії в застосунку немає, тому йдемо на батьківський екран.
  const goBack = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(fallback, { replace: true }));
  return (
    <header className="nav-bar">
      {back && (
        <button type="button" className="nav-side nav-back" onClick={goBack}>
          {back}
        </button>
      )}
      {title && <h1 className="nav-title">{title}</h1>}
      {right}
    </header>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className="segment"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Візуальна частина перемикача; вся область рядка — це <button role="switch"> у батьківському компоненті. */
export const Toggle = ({ checked }: { checked: boolean }) => (
  <span className={`toggle ${checked ? 'on' : ''}`} aria-hidden="true" />
);

export const Chevron = () => <span className="chevron" aria-hidden="true">›</span>;

/**
 * Ряд чипів, що гортається: `more` — праворуч є ще чипи (показуємо затінення),
 * а вибраний чип після зміни `selected` прокручується у видиму зону.
 */
export function useScrollHint(selected: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const check = () => { const el = ref.current; if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2); };
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    check();
  }, [selected]);
  useEffect(() => { window.addEventListener('resize', check); return () => window.removeEventListener('resize', check); }, []);
  return { ref, more, onScroll: check };
}
