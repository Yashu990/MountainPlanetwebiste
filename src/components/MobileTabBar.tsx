import { NavLink } from 'react-router-dom';
import { House, Luggage, Plane, Heart, Phone } from 'lucide-react';
import type { ComponentType } from 'react';
import { useStore } from '../lib/store';

const items: { label: string; to: string; icon: ComponentType<{ className?: string }>; end?: boolean }[] = [
  { label: 'Home', to: '/', icon: House, end: true },
  { label: 'Holidays', to: '/explore', icon: Luggage },
  { label: 'Flights', to: '/flights', icon: Plane },
  { label: 'Saved', to: '/saved', icon: Heart },
  { label: 'Contact', to: '/contact', icon: Phone },
];

/** App-style bottom tab bar for phones and tablets (hidden on desktop, where the header has the tabs). */
export default function MobileTabBar() {
  const { saved } = useStore();
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-[55] border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(38,55,70,.35)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {items.map(({ label, to, icon: I, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => `relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${isActive ? 'text-accent-deep' : 'text-muted hover:text-ink'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-accent-deep" aria-hidden />}
                  <span className="relative">
                    <I className="h-[22px] w-[22px]" />
                    {to === '/saved' && saved.length > 0 && <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[9.5px] font-bold text-white">{saved.length}</span>}
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
