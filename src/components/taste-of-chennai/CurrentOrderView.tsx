
"use client";

import { useState } from 'react';
import CategoryList from '@/components/taste-of-chennai/CategoryList';
import MenuList from '@/components/taste-of-chennai/MenuList';
import type { CategoryFromDB, MenuItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface CurrentOrderViewProps {
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
  searchTerm: string;
}

export default function CurrentOrderView({ categories, menuItems, searchTerm }: CurrentOrderViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
  };
  
  const currentCategoryInfo = categories.find(c => c.id === selectedCategory);

  return (
    <>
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
    </>
  );
}
