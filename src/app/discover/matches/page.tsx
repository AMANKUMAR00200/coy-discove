import type { Metadata } from 'next';
import { MatchesList } from '@/components/MatchesList';

export const metadata: Metadata = { title: 'Matches' };

export default function MatchesPage() {
  return <MatchesList />;
}
