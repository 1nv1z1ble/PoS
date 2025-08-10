import { CartProvider } from '@/contexts/CartContext';
import PosPageClient from './pos-page-client';
import { getCategories, getMenuItems, getOrders, getTables } from '@/lib/db';
import { ViewProvider } from '@/contexts/ViewContext';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function PosPage() {
  const categories = await getCategories();
  const menuItems = await getMenuItems();
  const orders = await getOrders();
  const tables = await getTables();

  return (
    <ViewProvider>
      <CartProvider>
        <PosPageClient 
          categories={categories} 
          menuItems={menuItems} 
          initialOrders={orders} 
          initialTables={tables}
        />
      </CartProvider>
    </ViewProvider>
  );
}
