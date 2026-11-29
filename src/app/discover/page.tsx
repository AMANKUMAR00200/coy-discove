import type { Metadata } from 'next';
import { SwipeDeck } from '@/components/SwipeDeck';

export const metadata: Metadata = { title: 'Discover' };

export default function DiscoverPage() {
  return <SwipeDeck />;
}
