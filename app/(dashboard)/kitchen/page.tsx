import { redirect } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/serverAuth';
import KitchenKioskBoard from '@/components/kitchen/KitchenKioskBoard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kitchen Kiosk | Plateful',
  description: 'Kitchen Order Ticket (KOT) Live Board',
};

export default async function KitchenPage() {
  const sessionUser = await getAuthSession();

  if (!sessionUser) {
    redirect('/login?callbackUrl=/kitchen');
  }

  const allowedRoles = ['head_chef', 'owner', 'manager', 'superadmin'];
  if (!allowedRoles.includes(sessionUser.role)) {
    redirect('/login');
  }

  return <KitchenKioskBoard user={sessionUser} />;
}
