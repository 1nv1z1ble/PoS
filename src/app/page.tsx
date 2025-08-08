import { CartProvider } from '@/contexts/CartContext';
import PosPageClient from './pos-page-client';
import { getCategories, getMenuItems } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function PosPage() {
  const categories = await getCategories();
  const menuItems = await getMenuItems();

  return (
    <CartProvider>
      <PosPageClient categories={categories} menuItems={menuItems} />
    </CartProvider>
  );
}
