import React from 'react';
import type { CategoryFromDB } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CategoryListProps {
  categories: CategoryFromDB[];
  onCategorySelect: (id: string) => void;
}

export default function CategoryList({ categories, onCategorySelect }: CategoryListProps) {
  return (
    <div>
      <h2 className="mb-6 font-headline text-3xl font-bold">Select a Category</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {categories.map((category) => {
          return (
            <button
              key={category.id}
              onClick={() => onCategorySelect(category.id)}
              className={cn(
                "group flex h-20 items-center justify-center rounded-lg border-2 border-border bg-card p-4 text-center font-bold text-card-foreground shadow-sm transition-all duration-200 ease-in-out",
                "hover:border-primary hover:bg-primary/10 hover:text-primary-foreground hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              )}
            >
              <span className="text-base">{category.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  );
}
