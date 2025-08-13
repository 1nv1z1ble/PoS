
"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Minus, Trash2, ShoppingCart, Percent, PoundSterling, X, Pencil, Ticket, Utensils, Truck, ShoppingBag, CreditCard, Banknote, CheckCircle, XCircle, Loader2, FileX2 } from 'lucide-react';
import type { CartItem, Order, OrderType, DiscountType, PaymentMethod, Table } from '@/lib/types';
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
import StripePayment from './StripePayment';
import { cn } from '@/lib/utils';
import { getDistanceAndFee, type DistanceFeeOutput } from '@/ai/flows/distance-flow';
import { useDebounce } from '@/hooks/use-debounce';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { createOrder } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import SeatingMapView from './SeatingMapView';
import { getTables } from '@/lib/db';
import { printReceipt } from '@/lib/printer';


interface CartProps {
    onOrderPlaced: (order: Order) => void;
    dineInOrders: Order[];
}

type CheckoutStep = 'orderType' | 'deliveryAddress' | 'tableSelection' | 'paymentMethod' | 'cashPayment' | 'cardPayment';
type AddressStatus = 'idle' | 'loading' | 'valid' | 'invalid';


export default function Cart({ onOrderPlaced, dineInOrders }: CartProps) {
  const { state, dispatch } = useCart();
  const { items, subtotal, total, comment, discountType, discountValue, discountAmount, deliveryFee } = state;
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('orderType');
  const [selectedOrderType, setSelectedOrderType] = useState<OrderType | null>(null);
  const [cashGivenString, setCashGivenString] = useState('');
  
  const [address, setAddress] = useState('');
  const [postcode, setPostcode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);


  const debouncedAddress = useDebounce(address, 500);
  const debouncedPostcode = useDebounce(postcode, 500);

  const [addressStatus, setAddressStatus] = useState<AddressStatus>('idle');
  const [validationResult, setValidationResult] = useState<DistanceFeeOutput | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (debouncedAddress && debouncedPostcode) {
      handleAddressCheck();
    }
  }, [debouncedAddress, debouncedPostcode]);
  
  useEffect(() => {
    if (checkoutStep === 'tableSelection') {
        const fetchTables = async () => {
            const dbTables = await getTables();
            setTables(dbTables);
        }
        fetchTables();
    }
  }, [checkoutStep]);


  const handleCheckout = async (paymentMethod: PaymentMethod) => {
    if(items.length === 0 || !selectedOrderType) {
      console.error("Cart is empty or order type not selected");
      return;
    }
    
    const newOrder: Order = {
        id: `order-${Date.now()}`,
        displayOrderNumber: 0, // temp value
        items: items,
        subtotal: subtotal,
        total: total,
        status: 'Pending',
        orderType: selectedOrderType,
        createdAt: new Date(),
        comment: comment,
        discount: discountAmount,
        paymentMethod: paymentMethod,
        address: selectedOrderType === 'Delivery' ? `${address}, ${postcode}` : undefined,
        deliveryFee: deliveryFee,
        customerName: customerName,
        customerPhone: customerPhone,
        tableNumber: selectedTable ?? undefined,
    };

    const result = await createOrder(newOrder);

    if (result.success && result.order) {
        const finalOrder = result.order;
        onOrderPlaced(finalOrder);
        
        try {
            await printReceipt(finalOrder);
            toast({ title: 'Printing Receipt...', description: 'Sent to printer successfully.' });
        } catch (error: any) {
            toast({ title: 'Printing Failed', description: error.message || 'Could not connect to the printer.', variant: 'destructive' });
        }
        
        dispatch({ type: 'CLEAR_CART' });
        resetCheckout();
    } else {
        console.error("Failed to save order", result.error);
        toast({
            title: "Order Failed",
            description: result.error || "There was a problem creating the order.",
            variant: "destructive"
        });
    }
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
    dispatch({ type: 'SET_ORDER_TYPE', payload: orderType });
    if (orderType === 'Delivery') {
      setCheckoutStep('deliveryAddress');
    } else if (orderType === 'Dine-In') {
        setCheckoutStep('tableSelection');
    } else {
      setCheckoutStep('paymentMethod');
    }
  }

  const handleAddressCheck = async () => {
    if (!debouncedAddress || !debouncedPostcode) return;

    setAddressStatus('loading');
    setValidationResult(null);
    dispatch({ type: 'SET_DELIVERY_FEE', payload: 0 });

    try {
      const result = await getDistanceAndFee({ address: debouncedAddress, postcode: debouncedPostcode });
      setValidationResult(result);
      if (result.error || !result.deliveryFee) {
        setAddressStatus('invalid');
      } else {
        setAddressStatus('valid');
        dispatch({ type: 'SET_DELIVERY_FEE', payload: result.deliveryFee });
      }
    } catch (error) {
      console.error("Address validation failed", error);
      setValidationResult({ error: 'Failed to validate address.' });
      setAddressStatus('invalid');
    }
  };
  
  const handlePaymentMethodSelect = (paymentMethod: PaymentMethod) => {
    if (paymentMethod === 'Cash') {
      setCheckoutStep('cashPayment');
    } else if (paymentMethod === 'Card') {
      setCheckoutStep('cardPayment');
    } else if (paymentMethod === 'Not Paid') {
        handleCheckout('Not Paid');
    }
  }

    const handleTableSelect = (tableNumber: number) => {
        setSelectedTable(tableNumber);
    };

    const confirmTableSelection = () => {
        if(selectedTable) {
            handleCheckout('Not Paid');
        } else {
            toast({
                title: "No Table Selected",
                description: "Please select a table to proceed.",
                variant: "destructive"
            })
        }
    }

  const resetCheckout = () => {
    setCheckoutOpen(false);
    setTimeout(() => {
        setCheckoutStep('orderType');
        setSelectedOrderType(null);
        setCashGivenString('');
        setAddress('');
        setPostcode('');
        setCustomerName('');
        setCustomerPhone('');
        setAddressStatus('idle');
        setValidationResult(null);
        setSelectedTable(null);
        dispatch({type: 'SET_DELIVERY_FEE', payload: 0});
        dispatch({ type: 'SET_ORDER_TYPE', payload: 'Dine-In' }); // Reset to default
    }, 300);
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
  
  const resetAddressCheck = () => {
    setAddressStatus('idle');
    setValidationResult(null);
    setAddress('');
    setPostcode('');
    dispatch({ type: 'SET_DELIVERY_FEE', payload: 0 });
  };

  const getDialogContent = () => {
    switch (checkoutStep) {
        case 'orderType':
            return (
                 <>
                    <DialogHeader>
                        <DialogTitle>Select Order Type</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-3 gap-4 py-4">
                    <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Dine-In')}>
                        <Utensils className="h-8 w-8" />
                        Dine-In
                    </Button>
                    <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Collection')}>
                        <ShoppingBag className="h-8 w-8" />
                        Collection
                    </Button>
                    <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => handleOrderTypeSelect('Delivery')}>
                        <Truck className="h-8 w-8" />
                        Delivery
                    </Button>
                    </div>
                </>
            );
        case 'tableSelection':
            return (
                <div className="!max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Select a Table</DialogTitle>
                    </DialogHeader>
                    <div className="h-[65vh] w-full p-4">
                       <SeatingMapView 
                            orders={dineInOrders} 
                            tables={tables} 
                            isEditMode={false} 
                            onLayoutChange={() => {}} 
                            onTableSelect={handleTableSelect}
                            selectedTableNumber={selectedTable}
                       />
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => { setCheckoutStep('orderType'); setSelectedTable(null) }}>Back</Button>
                        <Button onClick={confirmTableSelection} disabled={!selectedTable}>
                            Confirm Table & Place Order
                        </Button>
                    </DialogFooter>
                </div>
            );
        case 'deliveryAddress':
            return (
                <>
                    <DialogHeader>
                        <DialogTitle>Delivery Details</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                         <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <Label htmlFor="name">Name</Label>
                                <Input 
                                    id="name"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    placeholder="e.g., John Doe"
                                />
                             </div>
                             <div className="space-y-2">
                                <Label htmlFor="phone">Phone</Label>
                                <Input 
                                    id="phone"
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value)}
                                    placeholder="e.g., 07123456789"
                                />
                             </div>
                         </div>
                         <div className="space-y-2">
                            <Label htmlFor="street">Street Address</Label>
                            <Input 
                                id="street"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="e.g., 10 Downing Street"
                            />
                         </div>
                          <div className="space-y-2">
                            <Label htmlFor="postcode">Postcode</Label>
                            <Input 
                                id="postcode"
                                value={postcode}
                                onChange={(e) => setPostcode(e.target.value)}
                                placeholder="e.g., SW1A 2AA"
                            />
                         </div>
                         
                         {addressStatus === 'loading' && (
                            <div className="flex items-center justify-center p-4">
                               <Loader2 className="mr-2 h-6 w-6 animate-spin text-muted-foreground" />
                               <span className="text-muted-foreground">Checking address...</span>
                            </div>
                         )}

                         {validationResult?.error && addressStatus === 'invalid' && (
                             <Alert variant="destructive">
                                <XCircle className="h-4 w-4" />
                                <AlertTitle>Validation Failed</AlertTitle>
                                <AlertDescription>
                                    {validationResult.error}
                                </AlertDescription>
                            </Alert>
                         )}

                         {validationResult?.deliveryFee && addressStatus === 'valid' && (
                             <Alert variant="default" className="border-green-500 bg-green-50 text-green-800">
                                <CheckCircle className="h-4 w-4 !text-green-600" />
                                <AlertTitle>Delivery is available!</AlertTitle>
                                <AlertDescription>
                                    Fee: £{validationResult.deliveryFee.toFixed(2)}. Distance: {validationResult.distanceMiles?.toFixed(2)} miles.
                                </AlertDescription>
                            </Alert>
                         )}
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => { setCheckoutStep('orderType'); resetAddressCheck(); }}>Back</Button>
                        <Button onClick={() => setCheckoutStep('paymentMethod')} disabled={addressStatus !== 'valid'}>
                            Continue to Payment
                        </Button>
                    </DialogFooter>
                </>
            );
        case 'paymentMethod':
            return (
                <>
                    <DialogHeader>
                        <DialogTitle>Select Payment Method</DialogTitle>
                    </DialogHeader>
                    <div className={`grid grid-cols-2 gap-4 py-4`}>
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
                        <Button variant="ghost" onClick={() => setCheckoutStep(selectedOrderType === 'Delivery' ? 'deliveryAddress' : 'orderType')}>Back</Button>
                    </DialogFooter>
                </>
            );
        case 'cashPayment':
            return (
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
                        <p className="text-4xl font-bold text-primary">£{changeToGive.toFixed(2)}</p>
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
            );
        case 'cardPayment':
             return (
                <StripePayment
                    amount={total}
                    onSuccess={() => handleCheckout('Card')}
                    onCancel={() => setCheckoutStep('paymentMethod')}
                />
            );
    }
  }


  return (
    <div className="flex h-full flex-col bg-background border-l">
        <div className="p-4 border-b">
            <h2 className="text-2xl font-bold text-center">Current Order</h2>
        </div>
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
                {items.map((item) => <CartItemRow key={item.cartItemId} item={item} />)}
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
            {deliveryFee > 0 && (
                <div className="flex justify-between text-sky-600 text-xs">
                    <span>Delivery Fee</span>
                    <span className="font-medium">+£{deliveryFee.toFixed(2)}</span>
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
                <DialogContent 
                className={cn(
                    "shadow-neumorphic-lg transition-all duration-300", 
                    checkoutStep === 'cashPayment' ? 'max-w-md' : 'max-w-lg',
                    checkoutStep === 'tableSelection' && '!max-w-4xl',
                    addressStatus === 'valid' && 'shadow-[0_0_30px_5px] shadow-green-500/50',
                    addressStatus === 'invalid' && validationResult?.error && 'shadow-[0_0_30px_5px] shadow-red-500/50',
                )}>
                    {getDialogContent()}
                </DialogContent>
            </Dialog>
            </div>
        </div>
        )}
    </div>
  );
}

function CartItemRow({ item }: { item: CartItem }) {
  const { dispatch } = useCart();
  const [isCommentOpen, setCommentOpen] = useState(false);
  const [comment, setComment] = useState(item.comment || '');

  const handleSaveComment = () => {
    dispatch({ type: 'SET_ITEM_COMMENT', payload: { cartItemId: item.cartItemId, comment } });
    setCommentOpen(false);
  }

  return (
    <li className="flex items-start gap-3">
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
        {item.comment && <p className="text-xs text-sky-600 mt-1 pl-2 border-l-2 border-sky-600">Note: {item.comment}</p>}
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => dispatch({ type: 'DECREMENT_QUANTITY', payload: item.cartItemId })}>
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-5 text-center font-bold text-sm">{item.quantity}</span>
        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => dispatch({ type: 'INCREMENT_QUANTITY', payload: item.cartItemId })}>
          <Plus className="h-3 w-3" />
        </Button>
        
        <Dialog open={isCommentOpen} onOpenChange={setCommentOpen}>
            <DialogTrigger asChild>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground">
                    <Pencil className="h-3 w-3" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add item comment</DialogTitle>
                </DialogHeader>
                <Textarea 
                    placeholder="e.g. Extra spicy, no nuts..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />
                <DialogFooter>
                    <Button variant="ghost" onClick={() => setCommentOpen(false)}>Cancel</Button>
                    <Button onClick={handleSaveComment}>Save</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" onClick={() => dispatch({ type: 'REMOVE_ITEM', payload: item.cartItemId })}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </li>
  )
}
