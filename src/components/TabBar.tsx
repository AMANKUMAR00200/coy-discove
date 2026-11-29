'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DeckIcon, HomeIcon } from './Icons';

const TABS = [
  { href: '/', label: 'Home', Icon: HomeIcon, isActive: (path: string) => path === '/' },
  { href: '/discover', label: 'Discover', Icon: DeckIcon, isActive: (path: string) => path.startsWith('/discover') },
];

export function TabBar() {
  const pathname = usePathname() ?? '/';
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ href, label, Icon, isActive }) => {
        const active = isActive(pathname);
        return (
          <Link key={href} href={href} className="tabbar__tab" aria-current={active ? 'page' : undefined}>
            <Icon size={24} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
