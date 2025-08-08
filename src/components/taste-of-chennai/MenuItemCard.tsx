import React from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import type { MenuItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PlusCircle, Leaf } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

interface MenuItemCardProps {
  item: MenuItem;
}

export default function MenuItemCard({ item }: MenuItemCardProps) {
  const { dispatch } = useCart();
  const { toast } = useToast();
  const { name, price, image, isAvailable, isVegetarian, dataAiHint } = item;

  const handleAddItem = () => {
    dispatch({ type: 'ADD_ITEM', payload: item });
    toast({
        title: "Added to cart",
        description: `${name} has been added to your order.`,
    });
  };

  return (
    <div className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border-2 border-border/50 bg-card shadow-sm transition-all duration-300 hover:shadow-lg hover:border-border",
        !isAvailable && "opacity-50 grayscale"
    )}>
      <div className="relative aspect-[3/2] w-full">
        <Image
          src={image}
          alt={name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          data-ai-hint={dataAiHint}
        />
        {!isAvailable && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="rounded-full bg-secondary-foreground/80 px-4 py-1 font-bold text-secondary">Unavailable</span>
            </div>
        )}
         {isVegetarian && <Badge variant="destructive" className="absolute top-2 right-2 border-2 border-background/50"><Leaf className="mr-1 h-3 w-3" /> Vegetarian</Badge>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="flex-1 font-headline font-bold text-lg">{name}</h3>
        
        <div className="mt-4 flex items-center justify-between">
            <p className="text-xl font-bold text-primary">${price.toFixed(2)}</p>
            <Button
                onClick={handleAddItem}
                disabled={!isAvailable}
                size="sm"
                className="rounded-full font-bold"
                aria-label={`Add ${name} to cart`}
            >
                <PlusCircle className="mr-2 h-5 w-5" />
                Add
            </Button>
        </div>
      </div>
    </div>
  );
}
