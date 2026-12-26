import { getBootstrapData } from '@/actions/faltauno';
import FaltaUnoApp from '@/components/FaltaUnoApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await getBootstrapData();
  return <FaltaUnoApp data={data} />;
}
