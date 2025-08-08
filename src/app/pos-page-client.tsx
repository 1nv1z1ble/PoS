
"use client";

import { useState } from 'react';
import Header from '@/components/taste-of-chennai/Header';
import Cart from '@/components/taste-of-chennai/Cart';
import type { CategoryFromDB, MenuItem, Order, OrderType } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CurrentOrderView from '@/components/taste-of-chennai/CurrentOrderView';
import CompletedOrdersView from '@/components/taste-of-chennai/CompletedOrdersView';
import DineInOrdersView from '@/components/taste-of-chennai/DineInOrdersView';

interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
}

export default function PosPageClient({ categories, menuItems }: PosPageClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [dineInOrders, setDineInOrders] = useState<Order[]>([]);
  const [activeDineInOrder, setActiveDineInOrder] = useState<string | null>(null);

  const handleOrderPlaced = (order: Order, orderType: OrderType) => {
    if (orderType === 'Dine-In') {
        setDineInOrders(prev => [...prev, order]);
    } else {
        setCompletedOrders(prev => [...prev, order]);
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        <div className="flex-1 overflow-y-auto p-6">
          <Tabs defaultValue="current" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 mb-4 h-12">
              <TabsTrigger value="current" className="text-lg">Current</TabsTrigger>
              <TabsTrigger value="completed" className="text-lg">Completed</TabsTrigger>
              <TabsTrigger value="dine-in" className="text-lg">Dine-In</TabsTrigger>
            </TabsList>
            <TabsContent value="current" className="flex-1">
              <CurrentOrderView categories={categories} menuItems={menuItems} searchTerm={searchTerm} />
            </TabsContent>
            <TabsContent value="completed" className="flex-1">
                <CompletedOrdersView orders={completedOrders} />
            </TabsContent>
            <TabsContent value="dine-in" className="flex-1">
                <DineInOrdersView 
                    orders={dineInOrders}
                    activeOrder={activeDineInOrder}
                    onSelectOrder={setActiveDineInOrder}
                />
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <aside className="w-[380px] shrink-0 border-l bg-card shadow-2xl xl:w-[420px]">
        <Cart onOrderPlaced={handleOrderPlaced} />
      </aside>
    </div>
  );
}
