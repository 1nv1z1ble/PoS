"use client";

import { useState } from 'react';
import { CartProvider } from '@/contexts/CartContext';
import Header from '@/components/taste-of-chennai/Header';
import CategoryList from '@/components/taste-of-chennai/CategoryList';
import MenuList from '@/components/taste-of-chennai/MenuList';
import Cart from '@/components/taste-of-chennai/Cart';
import { categories } from '@/lib/data';

export default function PosPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0].id);
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <CartProvider>
      <div className="flex h-screen flex-col bg-background">
        <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto p-6">
            <CategoryList
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
            />
            <MenuList category={selectedCategory} searchTerm={searchTerm} />
          </main>
          <aside className="w-[380px] shrink-0 border-l-4 border-border bg-card shadow-2xl xl:w-[420px]">
            <Cart />
          </aside>
        </div>
      </div>
    </CartProvider>
  );
}
