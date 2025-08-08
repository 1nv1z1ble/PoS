
"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Minus, Trash2, ShoppingCart } from 'lucide-react';
import type { CartItem, Order, OrderType } from '@/lib/types';
import CartViewSelector, { CartView } from './CartViewSelector';
import CompletedOrdersView from './CompletedOrdersView';
import DineInOrdersView from './DineInOrdersView';

interface CartProps {
    onOrderPlaced: (order: Order, orderType: OrderType) => void;
    completedOrders: Order[];
    dineInOrders: Order[];
}

export default function Cart({ onOrderPlaced, completedOrders, dineInOrders }: CartProps) {
  const { state, dispatch } = useCart();
  const { items, subtotal, total, orderType } = state;
  const [cartView, setCartView] = useState<CartView>('current');

  const handleCheckout = () => {
    if(items.length === 0) {
      console.error("Cart is empty");
      return;
    }
    
    const newOrder: Order = {
        id: `order-${Date.now()}`,
        items: items,
        subtotal: subtotal,
        total: total,
        status: 'Pending',
        orderType: orderType,
        createdAt: new Date(),
    };

    onOrderPlaced(newOrder, orderType);
    dispatch({ type: 'CLEAR_CART' });
  };

  return (
    <div className="flex h-full flex-col">
      <CartViewSelector selectedView={cartView} onSelectView={setCartView} />

      {cartView === 'current' && (
        <>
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
            <div className="mt-auto border-t bg-card p-6">
              <div className="space-y-2 text-lg">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold">£{subtotal.toFixed(2)}</span>
                </div>
                <Separator className="my-2 bg-border/50" />
                <div className="flex justify-between text-2xl font-bold text-foreground">
                  <span>Total</span>
                  <span>£{total.toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4">
                <Button onClick={handleCheckout} size="lg" className="h-14 text-xl font-bold" variant="destructive">
                  Proceed to Payment
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {cartView === 'completed' && <CompletedOrdersView orders={completedOrders} />}
      {cartView === 'dine-in' && <DineInOrdersView orders={dineInOrders} activeOrder={null} onSelectOrder={() => {}} />}
    </div>
  );
}

function CartItemRow({ item }: { item: CartItem }) {
  const { dispatch } = useCart();
  return (
    <li className="flex items-center gap-4">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 border-border/50">
        <Image 
          src={item.image} 
          alt={item.name} 
          fill
          className="object-cover" 
          sizes="64px"
        />
      </div>
      <div className="flex-1">
        <p className="font-semibold">{item.name}</p>
        <p className="text-muted-foreground">£{item.price.toFixed(2)}</p>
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
