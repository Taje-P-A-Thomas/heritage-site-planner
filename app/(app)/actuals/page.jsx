import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Actuals from '@/components/Actuals';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }) {
  const user = await requireUser(db);
  const sp = await searchParams;
  return <Actuals data={await getAll(user.id)} initialSite={Number(sp?.site) || null} />;
}
