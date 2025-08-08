
"use client";

import { useState, useEffect } from 'react';
import type { CategoryFromDB, MenuItem, Order, OrderType } from '@/lib/types';
import { useView } from '@/contexts/ViewContext';
import FloatingNavBar from '@/components/taste-of-chennai/FloatingNavBar';
import MenuView from '@/components/taste-of-chennai/MenuView';
import OrdersView from '@/components/taste-of-chennai/OrdersView';
import TablesView from '@/components/taste-of-chennai/TablesView';
import { getOrders } from '@/lib/db';


interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
  initialOrders: Order[];
}

export default function PosPageClient({ categories, menuItems, initialOrders }: PosPageClientProps) {
  const [allOrders, setAllOrders] = useState<Order[]>(initialOrders);
  const { currentView } = useView();

  useEffect(() => {
    setAllOrders(initialOrders);
  }, [initialOrders]);

  const refreshOrders = async () => {
    const freshOrders = await getOrders();
    setAllOrders(freshOrders);
  };

  const handleOrderPlaced = (order: Order) => {
    // The status from the DB is 'accepted', but for the UI flow we'll consider it 'Pending' until explicitly completed.
    const newOrder = { ...order, status: 'Pending' as const };
    setAllOrders(prev => [newOrder, ...prev]);
    refreshOrders();
  };
  
  const handleOrderStatusUpdate = (orderId: string, status: Order['status']) => {
    setAllOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, status } : order
      )
    );
    refreshOrders();
  };

  const dineInOrders = allOrders.filter(o => o.orderType === 'Dine-In' && o.status === 'Pending');
  
  const renderView = () => {
    switch (currentView) {
      case 'menu':
        return <MenuView 
          categories={categories} 
          menuItems={menuItems} 
          onOrderPlaced={handleOrderPlaced}
          />;
      case 'orders':
        return <OrdersView orders={allOrders} onStatusUpdate={handleOrderStatusUpdate} />;
      case 'tables':
        return <TablesView orders={dineInOrders} />;
      default:
        return <MenuView 
          categories={categories} 
          menuItems={menuItems} 
          onOrderPlaced={handleOrderPlaced}
          />;
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex-1 overflow-hidden">
        {renderView()}
      </div>
      <FloatingNavBar />
    </div>
  );
}
