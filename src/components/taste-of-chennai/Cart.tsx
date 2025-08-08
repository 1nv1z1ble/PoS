
"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Minus, Trash2, ShoppingCart, Percent, PoundSterling, X, Pencil, Ticket, Utensils, Truck, ShoppingBag, CreditCard, Banknote } from 'lucide-react';
import type { CartItem, Order, OrderType, DiscountType, PaymentMethod } from '@/lib/types';
import CartViewSelector, { CartView } from './CartViewSelector';
import CompletedOrdersView from './CompletedOrdersView';
import DineInOrdersView from './DineInOrdersView';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import Keypad from './Keypad';
import { cn } from '@/lib/utils';

interface CartProps {
    onOrderPlaced: (order: Order, orderType: OrderType) => void;
    completedOrders: Order[];
    dineInOrders: Order[];
}

type CheckoutStep = 'orderType' | 'paymentMethod' | 'cashPayment';

export default function Cart({ onOrderPlaced, completedOrders, dineInOrders }: CartProps) {
  const { state, dispatch } = useCart();
  const { items, subtotal, total, comment, discountType, discountValue, discountAmount } = state;
  const [cartView, setCartView] = useState<CartView>('ongoing');
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('orderType');
  const [selectedOrderType, setSelectedOrderType] = useState<OrderType | null>(null);
  const [cashGivenString, setCashGivenString] = useState('');

  const handleCheckout = (paymentMethod: PaymentMethod) => {
    if(items.length === 0 || !selectedOrderType) {
      console.error("Cart is empty or order type not selected");
      return;
    }
    
    const newOrder: Order = {
        id: `order-${Date.now()}`,
        items: items,
        subtotal: subtotal,
        total: total,
        status: 'Pending',
        orderType: selectedOrderType,
        createdAt: new Date(),
        comment: comment,
        discount: discountAmount,
        paymentMethod: paymentMethod,
    };

    onOrderPlaced(newOrder, selectedOrderType);
    dispatch({ type: 'CLEAR_CART' });
    resetCheckout();
  };
  
  const handleDiscountTypeChange = (checked: boolean) => {
    const type = checked ? 'percentage' : 'fixed';
    dispatch({ type: 'SET_DISCOUNT', payload: { value: discountValue, type: type as DiscountType } });
  }

  const handleDiscountValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    dispatch({ type: 'SET_DISCOUNT', payload: { value, type: discountType } });
  }

  const handleOrderTypeSelect = (orderType: OrderType) => {
    setSelectedOrderType(orderType);
    setCheckoutStep('paymentMethod');
  }
  
  const handlePaymentMethodSelect = (paymentMethod: PaymentMethod) => {
    if (paymentMethod === 'Cash') {
      setCheckoutStep('cashPayment');
    } else {
      handleCheckout('Card');
    }
  }
  
  const resetCheckout = () => {
    setCheckoutOpen(false);
    setCheckoutStep('orderType');
    setSelectedOrderType(null);
    setCashGivenString('');
  }
  
  const cashGiven = parseFloat(cashGivenString) || 0;
  const changeToGive = cashGiven !== null && cashGiven >= total ? cashGiven - total : 0;
  
  const handleKeypadPress = (value: string) => {
    if (value === '.') {
      if (!cashGivenString.includes('.')) {
        setCashGivenString(cashGivenString + '.');
      }
    } else {
      setCashGivenString(cashGivenString + value);
    }
  }
  
  const handleKeypadDelete = () => {
    setCashGivenString(str => str.slice(0, -1));
  }

  const handleKeypadClear = () => {
    setCashGivenString('');
  }

  return (
    <div className="flex h-full flex-col">
      <CartViewSelector selectedView={cartView} onSelectView={setCartView} />

      {cartView === 'ongoing' && (
        <>
          <ScrollArea className="flex-1">
            <div className="p-4">
              {items.length === 0 ? (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center text-muted-foreground">
                  <ShoppingCart className="h-16 w-16" />
                  <p className="mt-4 text-lg font-semibold">Your cart is empty</p>
                  <p className="text-sm">Add items from the menu to get started.</p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => <CartItemRow key={item.id} item={item} />)}
                </ul>
              )}
            </div>
          </ScrollArea>

          {items.length > 0 && (
            <div className="mt-auto border-t p-4">
               <div className="grid grid-cols-2 gap-2 mb-4">
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm"><Pencil className="mr-2 h-3 w-3" /> Comment</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Order Comment</DialogTitle>
                        </DialogHeader>
                        <Textarea 
                            id="comments"
                            placeholder="Add any special instructions..."
                            value={comment}
                            onChange={(e) => dispatch({ type: 'SET_COMMENT', payload: e.target.value })}
                            className="mt-1 min-h-[100px]"
                        />
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button>Save</Button>
                          </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                 </Dialog>
                 <Dialog>
                    <DialogTrigger asChild>
                         <Button variant="outline" size="sm"><Ticket className="mr-2 h-3 w-3" /> Discount</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Apply Discount</DialogTitle>
                        </DialogHeader>
                         <div>
                            <Label>Discount Type</Label>
                            <div className="flex items-center justify-center space-x-2 mt-2">
                                <Label htmlFor="discount-type" className="flex items-center gap-1 text-sm"><PoundSterling className="h-4 w-4" /> Fixed</Label>
                                <Switch
                                    id="discount-type"
                                    checked={discountType === 'percentage'}
                                    onCheckedChange={handleDiscountTypeChange}
                                />
                                <Label htmlFor="discount-type" className="flex items-center gap-1 text-sm"><Percent className="h-4 w-4" /> Percent</Label>
                            </div>
                         </div>
                         <div>
                            <Label>Value</Label>
                             <Input 
                                type="number" 
                                placeholder="0"
                                value={discountValue || ''}
                                onChange={handleDiscountValueChange}
                                className="mt-1"
                            />
                         </div>
                        <DialogFooter>
                          <Button variant="ghost" onClick={() => dispatch({type: 'CLEAR_DISCOUNT'})}>
                            Clear Discount
                          </Button>
                           <DialogClose asChild>
                              <Button>Apply</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                 </Dialog>
              </div>
              
               {comment && <p className="text-xs text-muted-foreground p-2 border rounded-md mb-2"><b>Comment:</b> {comment}</p>}
              
              <Separator className="my-2" />

              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium">£{subtotal.toFixed(2)}</span>
                </div>
                 {discountAmount > 0 && (
                    <div className="flex justify-between text-destructive text-xs">
                        <span>Discount ({discountType === 'percentage' ? `${discountValue}%` : `£${discountValue.toFixed(2)}`})</span>
                        <span className="font-medium">-£{discountAmount.toFixed(2)}</span>
                    </div>
                )}
                <Separator className="my-1 bg-border/50" />
                <div className="flex justify-between text-lg font-bold text-foreground">
                  <span>Total</span>
                  <span>£{total.toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4">
                <Dialog open={isCheckoutOpen} onOpenChange={(open) => {
                  if (!open) resetCheckout();
                  setCheckoutOpen(open);
                }}>
                  <DialogTrigger asChild>
                    <Button size="lg" className="h-12 text-base font-bold">Checkout</Button>
                  </DialogTrigger>
                  <DialogContent className={cn("shadow-neumorphic-lg", checkoutStep === 'cashPayment' ? 'max-w-md' : 'max-w-lg')}>
                      {checkoutStep === 'orderType' && (
                          <>
                            <DialogHeader>
                                <DialogTitle>Select Order Type</DialogTitle>
                            </DialogHeader>
                            <div className="grid grid-cols-3 gap-4 py-4">
                            <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Dine-In')}>
                                <Utensils className="h-8 w-8" />
                                Dine-In
                            </Button>
                            <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Takeaway')}>
                                <ShoppingBag className="h-8 w-8" />
                                Takeaway
                            </Button>
                            <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Delivery')}>
                                <Truck className="h-8 w-8" />
                                Delivery
                            </Button>
                            </div>
                         </>
                      )}
                       {checkoutStep === 'paymentMethod' && (
                          <>
                            <DialogHeader>
                                <DialogTitle>Select Payment Method</DialogTitle>
                            </DialogHeader>
                            <div className="grid grid-cols-2 gap-4 py-4">
                            <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handlePaymentMethodSelect('Cash')}>
                                <Banknote className="h-8 w-8" />
                                Cash
                            </Button>
                            <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handlePaymentMethodSelect('Card')}>
                                <CreditCard className="h-8 w-8" />
                                Card
                            </Button>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setCheckoutStep('orderType')}>Back</Button>
                            </DialogFooter>
                         </>
                      )}
                      {checkoutStep === 'cashPayment' && (
                        <div className="grid grid-cols-2 gap-4">
                           <div className="col-span-2">
                             <DialogHeader>
                                <DialogTitle>Cash Payment</DialogTitle>
                            </DialogHeader>
                           </div>
                           
                           <div className="space-y-4">
                             <div className="space-y-2 rounded-lg p-2 shadow-neumorphic-sm-inset">
                                <Label>Amount Received</Label>
                                <Input 
                                    readOnly
                                    value={`£${cashGivenString || '0.00'}`}
                                    className="text-2xl h-14 text-right font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                />
                             </div>
                             <div className="text-center bg-transparent p-4 rounded-lg">
                                <p className="text-lg font-medium text-foreground/80">Change to give:</p>
                                <p className="text-4xl font-bold text-primary-foreground">£{changeToGive.toFixed(2)}</p>
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                               <Button variant="ghost" onClick={() => setCheckoutStep('paymentMethod')}>Back</Button>
                               <Button 
                                    onClick={() => handleCheckout('Cash')} 
                                    disabled={cashGiven === null || cashGiven < total}
                                    size="lg"
                                    className="h-16 text-lg"
                                >
                                    Complete Order
                                </Button>
                            </div>
                           </div>

                           <Keypad
                              onKeyPress={handleKeypadPress}
                              onDelete={handleKeypadDelete}
                              onClear={handleKeypadClear}
                            />
                        </div>
                      )}
                  </DialogContent>
                </Dialog>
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
    <li className="flex items-center gap-3">
      <div className="relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-md shadow-neumorphic-sm">
        <Image 
          src={item.image} 
          alt={item.name} 
          fill
          className="object-cover rounded-md" 
          sizes="56px"
        />
      </div>
      <div className="flex-1">
        <p className="font-semibold text-sm">{item.name}</p>
        <p className="text-muted-foreground text-xs">£{item.price.toFixed(2)}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => dispatch({ type: 'DECREMENT_QUANTITY', payload: item.id })}>
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-5 text-center font-bold text-sm">{item.quantity}</span>
        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => dispatch({ type: 'INCREMENT_QUANTITY', payload: item.id })}>
          <Plus className="h-3 w-3" />
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" onClick={() => dispatch({ type: 'REMOVE_ITEM', payload: item.id })}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </li>
  )
}
