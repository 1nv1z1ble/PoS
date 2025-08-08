"use client";

import { useState } from 'react';
import Header from '@/components/taste-of-chennai/Header';
import CategoryList from '@/components/taste-of-chennai/CategoryList';
import MenuList from '@/components/taste-of-chennai/MenuList';
import Cart from '@/components/taste-of-chennai/Cart';
import type { CategoryFromDB, MenuItem } from '@/lib/types';

interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
}

export default function PosPageClient({ categories, menuItems }: PosPageClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]?.id ?? '');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
          <CategoryList
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
          />
          <MenuList 
            menuItems={menuItems}
            category={selectedCategory} 
            searchTerm={searchTerm} 
          />
        </main>
        <aside className="w-[380px] shrink-0 border-l bg-card shadow-2xl xl:w-[420px]">
          <Cart />
        </aside>
      </div>
    </div>
  );
}
