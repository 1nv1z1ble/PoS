
import React from 'react';
import type { MenuItem } from '@/lib/types';
import MenuItemCard from './MenuItemCard';

interface MenuListProps {
  menuItems: MenuItem[];
  category: string;
  searchTerm: string;
}

export default function MenuList({ menuItems, category, searchTerm }: MenuListProps) {
  const filteredItems = menuItems.filter(item => {
    const matchesCategory = item.category === category;
    const matchesSearch = searchTerm.trim() === '' || item.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (filteredItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border/50 bg-card p-12 text-center text-muted-foreground">
        <h3 className="text-xl font-semibold">No Dishes Found</h3>
        <p>Try changing the category or your search term.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5">
      {filteredItems.map(item => (
        <MenuItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
