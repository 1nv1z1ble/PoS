import React from 'react';
import type { CategoryFromDB } from '@/lib/types';
import { cn } from '@/lib/utils';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles } from 'lucide-react';

const iconMap: { [key: string]: React.ElementType } = {
  'starters': Sparkles,
  'main-course': UtensilsCrossed,
  'tandoor': Flame,
  'seafood': Fish,
  'desserts': CakeSlice,
  'beverages': CupSoda,
  'default': UtensilsCrossed,
};


interface CategoryListProps {
  categories: CategoryFromDB[];
  onCategorySelect: (id: string) => void;
}

export default function CategoryList({ categories, onCategorySelect }: CategoryListProps) {
  return (
    <div>
      <h2 className="mb-6 font-headline text-3xl font-bold">Select a Category</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => {
          const Icon = iconMap[category.iconName] || iconMap.default;
          return (
            <button
              key={category.id}
              onClick={() => onCategorySelect(category.id)}
              className={cn(
                "group flex h-24 items-center justify-start gap-4 rounded-md border bg-card p-6 text-left text-xl font-bold text-card-foreground shadow-sm transition-all hover:bg-secondary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              )}
            >
              <Icon className="h-8 w-8 text-muted-foreground transition-transform group-hover:scale-110" />
              <span>{category.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  );
}
