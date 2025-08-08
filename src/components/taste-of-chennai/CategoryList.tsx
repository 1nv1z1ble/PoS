import React from 'react';
import { categories } from '@/lib/data';
import type { Category } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CategoryListProps {
  selectedCategory: string;
  setSelectedCategory: (id: string) => void;
}

export default function CategoryList({ selectedCategory, setSelectedCategory }: CategoryListProps) {
  return (
    <div className="mb-6 flex flex-wrap gap-3">
      {categories.map((category: Category) => (
        <Button
          key={category.id}
          onClick={() => setSelectedCategory(category.id)}
          variant="outline"
          className={cn(
            "h-12 rounded-lg border-2 text-base font-semibold transition-all duration-200 ease-in-out border-border/50 text-foreground hover:bg-accent",
            {
              'bg-[hsl(198,100%,65%)] text-primary-foreground border-transparent hover:bg-[hsl(198,100%,70%)]': selectedCategory === category.id,
            }
          )}
        >
          <category.icon className="mr-2 h-5 w-5" />
          {category.name}
        </Button>
      ))}
    </div>
  );
}
