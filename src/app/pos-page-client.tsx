"use client";

import { useState } from 'react';
import Header from '@/components/taste-of-chennai/Header';
import CategoryList from '@/components/taste-of-chennai/CategoryList';
import MenuList from '@/components/taste-of-chennai/MenuList';
import Cart from '@/components/taste-of-chennai/Cart';
import type { CategoryFromDB, MenuItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface PosPageClientProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
}

export default function PosPageClient({ categories, menuItems }: PosPageClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setSearchTerm(''); // Reset search when changing category
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
  };
  
  const currentCategory = categories.find(c => c.id === selectedCategory);

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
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
                {currentCategory?.name}
              </h2>
              <MenuList 
                menuItems={menuItems}
                category={selectedCategory} 
                searchTerm={searchTerm} 
              />
            </div>
          )}
        </main>
        <aside className="w-[380px] shrink-0 border-l bg-card shadow-2xl xl:w-[420px]">
          <Cart />
        </aside>
      </div>
    </div>
  );
}
