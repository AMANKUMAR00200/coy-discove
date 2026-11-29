import { DiscoverNav } from '@/components/DiscoverNav';

export default function DiscoverLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="discover-layout">
      <DiscoverNav />
      {children}
    </div>
  );
}
