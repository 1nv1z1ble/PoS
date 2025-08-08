
"use client";

import { useState } from 'react';
import type { CategoryFromDB, MenuItem, Order, OrderType } from '@/lib/types';
import { useView } from '@/contexts/ViewContext';
import FloatingNavBar from '@/components/taste-of-chennai/FloatingNavBar';
import MenuView from '@/components/taste-of-chennai/MenuView';
import OrdersView from '@/components/taste-of-chennai/OrdersView';
import TablesView from '@/components/taste-of-chennai/TablesView';


interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
}

export default function PosPageClient({ categories, menuItems }: PosPageClientProps) {
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [dineInOrders, setDineInOrders] = useState<Order[]>([]);
  const { currentView } = useView();

  const handleOrderPlaced = (order: Order, orderType: OrderType) => {
    // The status from the DB is 'accepted', but for the UI flow we'll consider it 'Pending' until explicitly completed.
    const newOrder = { ...order, status: 'Pending' as const };
    
    // A more realistic flow would have a single source of truth for orders,
    // but for this UI demo we'll separate them.
    if (orderType === 'Dine-In') {
        setDineInOrders(prev => [...prev, newOrder]);
    } else {
        setCompletedOrders(prev => [...prev, newOrder]);
    }
  };

  const allOrders = [...completedOrders, ...dineInOrders];
  
  const renderView = () => {
    switch (currentView) {
      case 'menu':
        return <MenuView 
          categories={categories} 
          menuItems={menuItems} 
          onOrderPlaced={handleOrderPlaced}
          />;
      case 'orders':
        return <OrdersView orders={allOrders} />;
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
