import React from 'react';
import type { CategoryFromDB } from '@/lib/types';
import { Button } from '@/components/ui/button';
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
  selectedCategory: string;
  setSelectedCategory: (id: string) => void;
}

export default function CategoryList({ categories, selectedCategory, setSelectedCategory }: CategoryListProps) {
  return (
    <div className="mb-6 flex flex-wrap gap-3">
      {categories.map((category) => {
        const Icon = iconMap[category.iconName] || iconMap.default;
        return (
          <Button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            variant={selectedCategory === category.id ? "secondary" : "ghost"}
            className={cn(
              "h-12 rounded-lg text-base font-semibold transition-all duration-200 ease-in-out",
            )}
          >
            <Icon className="mr-2 h-5 w-5" />
            {category.name}
          </Button>
        )
      })}
    </div>
  );
}
