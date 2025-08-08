import React from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import type { MenuItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";

interface MenuItemCardProps {
  item: MenuItem;
}

export default function MenuItemCard({ item }: MenuItemCardProps) {
  const { dispatch } = useCart();
  const { toast } = useToast();
  const { name, price, image, isAvailable, dataAiHint } = item;

  const handleAddItem = () => {
    if (!isAvailable) return;
    dispatch({ type: 'ADD_ITEM', payload: item });
    toast({
        title: "Added to cart",
        description: `${name} has been added to your order.`,
    });
  };

  return (
    <button
      onClick={handleAddItem}
      disabled={!isAvailable}
      className={cn(
        "group relative block aspect-square w-full overflow-hidden rounded-lg shadow-md transition-all duration-300 ease-in-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isAvailable ? "hover:scale-105 hover:shadow-xl" : "opacity-50 grayscale cursor-not-allowed"
      )}
      aria-label={`Add ${name} to cart`}
    >
      <Image
        src={image}
        alt={name}
        fill
        className="object-cover transition-transform duration-300 group-hover:scale-110"
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        data-ai-hint={dataAiHint}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
      
      {!isAvailable && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <span className="rounded-full bg-secondary-foreground/80 px-4 py-1.5 text-sm font-bold text-secondary">Unavailable</span>
        </div>
      )}

      <div className="absolute inset-0 flex flex-col justify-end p-4 text-primary-foreground">
        <h3 className="font-headline text-xl font-bold leading-tight">{name}</h3>
        <p className="self-end text-2xl font-bold">£{price.toFixed(2)}</p>
      </div>
    </button>
  );
}
