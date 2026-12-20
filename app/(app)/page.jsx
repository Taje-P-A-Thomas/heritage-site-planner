import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Sites from '@/components/Sites';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  return <Sites data={await getAll(user.id)} />;
}
