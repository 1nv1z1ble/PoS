"use client";

import React from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Minus, Trash2, ShoppingCart } from 'lucide-react';
import type { OrderType, CartItem } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import OrderTypeSelector from './OrderTypeSelector';

export default function Cart() {
  const { state, dispatch } = useCart();
  const { items, subtotal, tax, total, orderType } = state;
  const { toast } = useToast();

  const handleCheckout = () => {
    if(items.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to your cart before checking out.",
        variant: "destructive",
      });
      return;
    }
    
    // Simulate checkout
    console.log('Creating order:', {
      orderType,
      items,
      total
    });

    toast({
      title: "Order Placed!",
      description: `Your ${orderType} order for $${total.toFixed(2)} has been successfully placed.`,
    });

    dispatch({ type: 'CLEAR_CART' });
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-20 shrink-0 items-center justify-between border-b-4 border-border px-6">
        <h2 className="font-headline text-2xl font-bold">Current Order</h2>
        <div className="relative">
          <ShoppingCart className="h-8 w-8 text-primary" />
          {totalItems > 0 && (
            <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {totalItems}
            </span>
          )}
        </div>
      </div>

      <OrderTypeSelector 
        selectedType={orderType} 
        onSelectType={(type) => dispatch({ type: 'SET_ORDER_TYPE', payload: type})}
      />

      <ScrollArea className="flex-1">
        <div className="p-4">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center text-muted-foreground">
              <ShoppingCart className="h-16 w-16" />
              <p className="mt-4 text-lg font-semibold">Your cart is empty</p>
              <p>Add items from the menu to get started.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => <CartItemRow key={item.id} item={item} />)}
            </ul>
          )}
        </div>
      </ScrollArea>

      {items.length > 0 && (
        <div className="mt-auto border-t-4 border-border bg-card p-6">
          <div className="space-y-2 text-lg">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax (8%)</span>
              <span className="font-semibold">${tax.toFixed(2)}</span>
            </div>
            <Separator className="my-2 bg-border/50" />
            <div className="flex justify-between text-2xl font-bold text-primary">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
          <Button onClick={handleCheckout} size="lg" className="mt-6 w-full h-14 text-xl font-bold" variant="destructive">
            Proceed to Payment
          </Button>
        </div>
      )}
    </div>
  );
}

function CartItemRow({ item }: { item: CartItem }) {
  const { dispatch } = useCart();
  return (
    <li className="flex items-center gap-4">
      <Image src={item.image} alt={item.name} width={64} height={64} className="rounded-md border-2 border-border/50" />
      <div className="flex-1">
        <p className="font-semibold">{item.name}</p>
        <p className="text-primary">${item.price.toFixed(2)}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => dispatch({ type: 'DECREMENT_QUANTITY', payload: item.id })}>
          <Minus className="h-4 w-4" />
        </Button>
        <span className="w-6 text-center font-bold">{item.quantity}</span>
        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => dispatch({ type: 'INCREMENT_QUANTITY', payload: item.id })}>
          <Plus className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" onClick={() => dispatch({ type: 'REMOVE_ITEM', payload: item.id })}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  )
}
