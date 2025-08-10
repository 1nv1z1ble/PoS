

"use client";

import { useState, useEffect, useRef } from 'react';
import type { CategoryFromDB, MenuItem, Order, OrderType, PaymentMethod, Table } from '@/lib/types';
import { useView } from '@/contexts/ViewContext';
import FloatingNavBar from '@/components/taste-of-chennai/FloatingNavBar';
import MenuView from '@/components/taste-of-chennai/MenuView';
import OrdersView from '@/components/taste-of-chennai/OrdersView';
import TablesView from '@/components/taste-of-chennai/TablesView';
import SettingsView from '@/components/taste-of-chennai/SettingsView';
import { getCategories, getMenuItems, getOrders, getTables } from '@/lib/db';


interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
  initialOrders: Order[];
  initialTables: Table[];
}

export default function PosPageClient({ categories: initialCategories, menuItems: initialMenuItems, initialOrders, initialTables }: PosPageClientProps) {
  const [allOrders, setAllOrders] = useState<Order[]>(initialOrders);
  const [tables, setTables] = useState<Table[]>(initialTables);
  const [categories, setCategories] = useState<CategoryFromDB[]>(initialCategories);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialMenuItems);
  const { currentView } = useView();
  const [newCollectionOrderId, setNewCollectionOrderId] = useState<string | null>(null);
  const prevOrderIds = useRef(new Set(initialOrders.map(o => o.id)));

  useEffect(() => {
    const interval = setInterval(async () => {
      const freshOrders = await getOrders();
      
      const newOrders = freshOrders.filter(o => !prevOrderIds.current.has(o.id));
      const newCollectionOrder = newOrders.find(o => o.orderType === 'Collection' && o.status === 'Pending');

      if (newCollectionOrder) {
        setNewCollectionOrderId(newCollectionOrder.id);
        setTimeout(() => setNewCollectionOrderId(null), 5000); // Stop flashing after 5s
      }
      
      setAllOrders(freshOrders);
      prevOrderIds.current = new Set(freshOrders.map(o => o.id));

    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, []);
  
  const refreshData = async () => {
    const [freshOrders, freshTables, freshCategories, freshMenuItems] = await Promise.all([
        getOrders(), 
        getTables(),
        getCategories(),
        getMenuItems()
    ]);
    setAllOrders(freshOrders);
    setTables(freshTables);
    setCategories(freshCategories);
    setMenuItems(freshMenuItems);
  };
  
  const handleOrderStatusUpdate = (orderId: string, status: Order['status'], paymentMethod?: PaymentMethod) => {
    setAllOrders(prevOrders => 
      prevOrders.map(order => {
        if (order.id === orderId) {
          const updatedOrder = { ...order, status };
          if (paymentMethod) {
            updatedOrder.paymentMethod = paymentMethod;
          }
          return updatedOrder;
        }
        return order;
      })
    );
    // After an update, refresh from DB to ensure consistency
    refreshData();
  };


  const dineInOrders = allOrders.filter(o => o.orderType === 'Dine-In');
  
  const renderView = () => {
    switch (currentView) {
      case 'menu':
        return <MenuView 
          categories={categories} 
          menuItems={menuItems} 
          onOrderPlaced={refreshData}
          dineInOrders={dineInOrders}
          />;
      case 'orders':
        return <OrdersView orders={allOrders} onStatusUpdate={handleOrderStatusUpdate} newOrderId={newCollectionOrderId} />;
      case 'tables':
        return <TablesView 
          orders={dineInOrders} 
          tables={tables} 
          categories={categories}
          menuItems={menuItems}
          onLayoutChange={refreshData} 
          onOrderUpdate={refreshData} 
        />;
      case 'settings':
        return <SettingsView 
            categories={categories}
            menuItems={menuItems}
            onDataChange={refreshData}
        />;
      default:
        return <MenuView 
          categories={categories} 
          menuItems={menuItems} 
          onOrderPlaced={refreshData}
          dineInOrders={dineInOrders}
          />;
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex-1 overflow-hidden">
        {renderView()}
      </div>
      <FloatingNavBar isFlashing={!!newCollectionOrderId} />
    </div>
  );
}
