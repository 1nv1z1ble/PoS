
"use client";

import { useState } from 'react';
import Header from '@/components/taste-of-chennai/Header';
import Cart from '@/components/taste-of-chennai/Cart';
import type { CategoryFromDB, MenuItem, Order, OrderType } from '@/lib/types';
import CategoryList from '@/components/taste-of-chennai/CategoryList';
import MenuList from '@/components/taste-of-chennai/MenuList';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
}

export default function PosPageClient({ categories, menuItems }: PosPageClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [dineInOrders, setDineInOrders] = useState<Order[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleOrderPlaced = (order: Order, orderType: OrderType) => {
    if (orderType === 'Dine-In') {
        setDineInOrders(prev => [...prev, order]);
    } else {
        setCompletedOrders(prev => [...prev, order]);
    }
  };

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
  };
  
  const currentCategoryInfo = categories.find(c => c.id === selectedCategory);

  return (
    <div className="flex h-screen bg-background">
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        <div className="flex-1 overflow-y-auto p-6">
            {!selectedCategory ? (
            <CategoryList
              categories={categories}
              onCategorySelect={handleCategorySelect}
            />
          ) : (
            <div>
              <Button 
                onClick={handleBackToCategories} 
                variant="ghost" 
                className="mb-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Categories
              </Button>
              <h2 className="mb-6 font-headline text-3xl font-bold">
                {currentCategoryInfo?.name}
              </h2>
              <MenuList 
                menuItems={menuItems}
                category={selectedCategory} 
                searchTerm={searchTerm} 
              />
            </div>
          )}
        </div>
      </main>
      <aside className="w-[380px] shrink-0 border-l bg-card shadow-2xl xl:w-[420px]">
        <Cart 
          onOrderPlaced={handleOrderPlaced} 
          completedOrders={completedOrders}
          dineInOrders={dineInOrders}
        />
      </aside>
    </div>
  );
}
