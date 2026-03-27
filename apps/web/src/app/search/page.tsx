import { SearchClient } from '@/components/search/SearchClient';
import { getApiBaseUrl } from '@/lib/api/client';

export default function SearchPage() {
  const base = getApiBaseUrl();
  return <SearchClient apiBaseUrl={base} />;
}
