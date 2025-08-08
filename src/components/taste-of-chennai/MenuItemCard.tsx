import React from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import type { MenuItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface MenuItemCardProps {
  item: MenuItem;
}

export default function MenuItemCard({ item }: MenuItemCardProps) {
  const { dispatch } = useCart();
  const { name, price, image, isAvailable, dataAiHint } = item;

  const handleAddItem = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // prevent card click when button is clicked
    if (!isAvailable) return;
    dispatch({ type: 'ADD_ITEM', payload: item });
  };
  
  const handleCardClick = () => {
    if (!isAvailable) return;
    dispatch({ type: 'ADD_ITEM', payload: item });
  }

  return (
    <div
      onClick={handleCardClick}
      className={cn(
        "group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-lg bg-card text-card-foreground shadow-neumorphic transition-all duration-200 ease-in-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isAvailable ? "hover:shadow-neumorphic-inset" : "opacity-60 grayscale cursor-not-allowed"
      )}
      aria-label={`Add ${name} to cart`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-t-lg">
        <Image
          src={image}
          alt={name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          data-ai-hint={dataAiHint}
        />
        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
              <span className="rounded-full border bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">Unavailable</span>
          </div>
        )}
      </div>
      
      <div className="flex flex-1 flex-col p-4">
        <h3 className="flex-1 font-headline text-lg font-bold">{name}</h3>
        <div className="mt-2 flex items-end justify-between">
            <span className="text-2xl font-bold">£{price.toFixed(2)}</span>
            <Button 
              onClick={handleAddItem} 
              disabled={!isAvailable} 
              size="sm"
              className="shadow-neumorphic-sm hover:shadow-neumorphic-sm-inset active:shadow-neumorphic-sm-inset"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add
            </Button>
        </div>
      </div>
    </div>
  );
}
