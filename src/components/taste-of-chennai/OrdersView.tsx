
"use client";
import React, { useState, useEffect, useRef } from 'react';
import type { Order, OrderStatus, PaymentMethod, CategoryFromDB, MenuItem, CartItem, OrderType } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Utensils, ShoppingBag, Truck, Check, X, Hourglass, CheckCircle, User, Phone, Home, FileX2, Banknote, CreditCard, Loader2, Printer, XCircle, Package, Plus, Minus, Trash2, Pencil, ArrowLeft, ShoppingCart, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateOrderStatus, updateOrderPaymentMethod, updateOrder } from '@/lib/actions';
import { getCategories, getMenuItems } from '@/lib/db';
import CompletedOrdersView from './CompletedOrdersView';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import Keypad from './Keypad';
import StripePayment from './StripePayment';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { printReceipt } from '@/lib/printer';
import { CartProvider, useCart } from '@/contexts/CartContext';
import Image from 'next/image';
import { Textarea } from '../ui/textarea';
import MenuList from './MenuList';
import { useToast } from '@/hooks/use-toast';

interface OrdersViewProps {
  orders: Order[];
  onStatusUpdate: (orderId: string, status: OrderStatus, paymentMethod?: PaymentMethod) => void;
  newOrderId: string | null;
}

const orderTypeIcons: { [key in OrderType]: React.ElementType } = {
  'Dine-In': Utensils,
  'Takeaway': Package,
  'Delivery': Truck,
  'Collection': Briefcase,
};

type PaymentStep = 'none' | 'cashPayment' | 'cardPayment';
type OrderDialogView = 'details' | 'menu';


function OrderItemRow({ item }: { item: CartItem }) {
    const { dispatch: cartDispatch } = useCart();
    const [isCommentOpen, setCommentOpen] = useState(false);
    const [comment, setComment] = useState(item.comment || '');

    const handleSaveComment = () => {
        cartDispatch({ type: 'UPDATE_ITEM_COMMENT', payload: { cartItemId: item.cartItemId!, comment }});
        setCommentOpen(false);
    };

    return (
        <li className="flex items-start gap-3 text-sm py-1">
            <Image src={item.image || 'https://placehold.co/40x40.png'} alt={item.name} width={40} height={40} className="rounded-md" />
            <div className="flex-1">
                <p className="font-semibold">{item.name}</p>
                 {item.comment && <p className="text-xs text-primary/80 italic mt-1 line-clamp-2">Note: {item.comment}</p>}
            </div>
            <div className="flex items-center gap-1">
                <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => cartDispatch({ type: 'DECREMENT_QUANTITY', payload: item.cartItemId! })}>
                    <Minus className="h-3 w-3" />
                </Button>
                <span className="w-5 text-center font-bold">{item.quantity}</span>
                <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => cartDispatch({ type: 'INCREMENT_QUANTITY', payload: item.cartItemId! })}>
                    <Plus className="h-3 w-3" />
                </Button>
                 <Dialog open={isCommentOpen} onOpenChange={setCommentOpen}>
                    <DialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-primary">
                            <Pencil className="h-3 w-3" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Note for {item.name}</DialogTitle>
                        </DialogHeader>
                        <Textarea 
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="e.g., extra spicy, no onions..."
                        />
                        <AlertDialogFooter>
                            <Button variant="ghost" onClick={() => setCommentOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveComment}>Save Note</Button>
                        </AlertDialogFooter>
                    </DialogContent>
                </Dialog>
                <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" onClick={() => cartDispatch({ type: 'REMOVE_ITEM', payload: item.cartItemId! })}>
                    <Trash2 className="h-3 w-3" />
                </Button>
            </div>
        </li>
    )
}

function OngoingOrdersView({ orders, onStatusUpdate, newOrderId }: { orders: Order[], onStatusUpdate: OrdersViewProps['onStatusUpdate'], newOrderId: string | null }) {
    const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);
    const [paymentStep, setPaymentStep] = useState<PaymentStep>('none');
    const [cashGivenString, setCashGivenString] = useState('');
    const [isDialogOpen, setDialogOpen] = useState<{ [key: string]: boolean }>({});
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isBeepingFor, setIsBeepingFor] = useState<string | null>(null);
    const { toast } = useToast();
    
    const [orderDialogView, setOrderDialogView] = useState<OrderDialogView>('details');
    const { state: cartState, dispatch: cartDispatch } = useCart();
    
    const [menuData, setMenuData] = useState<{categories: CategoryFromDB[], menuItems: MenuItem[]}>({categories: [], menuItems: []});

    useEffect(() => {
        if (newOrderId) {
            setIsBeepingFor(newOrderId);
            if (audioRef.current) {
                audioRef.current.loop = true;
                audioRef.current.play().catch(e => console.error("Audio play failed:", e));
            }
        }
        return () => {
            if (audioRef.current && !audioRef.current.paused) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
        };
    }, [newOrderId]);

    useEffect(() => {
        // Fetch categories and menu items when a dialog is opened for editing
        const shouldFetch = Object.values(isDialogOpen).some(isOpen => isOpen);
        if (shouldFetch && menuData.categories.length === 0) {
            const fetchMenuData = async () => {
                const [categories, menuItems] = await Promise.all([getCategories(), getMenuItems()]);
                setMenuData({ categories, menuItems });
            }
            fetchMenuData();
        }
    }, [isDialogOpen, menuData.categories.length]);

    const stopBeeping = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setIsBeepingFor(null);
    };

    const handleUpdateStatus = async (e: React.MouseEvent<HTMLButtonElement>, order: Order, status: OrderStatus) => {
        e.stopPropagation();
        if (isBeepingFor === order.id) { stopBeeping(); }
        
        const result = await updateOrderStatus(order.id, status);
        if (result.success) { 
            onStatusUpdate(order.id, status);
            if(status === 'Accepted') {
                handlePrint(order);
            }
        }
    };
    
    const handleCancelOrder = async (e: React.MouseEvent<HTMLButtonElement>, order: Order) => {
        e.stopPropagation();
        const result = await updateOrderStatus(order.id, 'Rejected');
        if (result.success) { onStatusUpdate(order.id, 'Rejected'); }
    }

    const handleUpdatePayment = async (orderId: string, paymentMethod: PaymentMethod) => {
        const result = await updateOrderPaymentMethod(orderId, paymentMethod);
        if(result.success) {
            const order = orders.find(o => o.id === orderId);
            if (order) {
                onStatusUpdate(orderId, order.status, paymentMethod);
                setSelectedOrderForPayment(prev => prev ? {...prev, paymentMethod: paymentMethod} : null);
            }
            resetPaymentFlow();
        }
    }

    const handleUpdateOrderItems = async () => {
        if (!selectedOrderForPayment) return;
        
        const updatedOrderData: Order = {
            ...selectedOrderForPayment,
            items: cartState.items,
            subtotal: cartState.subtotal,
            total: cartState.total,
        };

        const result = await updateOrder(updatedOrderData);
        if(result.success && result.order) {
            onStatusUpdate(result.order.id, result.order.status, result.order.paymentMethod);
            setSelectedOrderForPayment(result.order);
            setOrderDialogView('details');
        }
    }
    
    const handlePrint = async (order: Order) => {
        try {
            await printReceipt(order);
            toast({ title: 'Printing Receipt...', description: 'Sent to printer successfully.' });
        } catch(e: any) {
            toast({ title: 'Printing Failed', description: e.message || 'Could not connect to the printer.', variant: 'destructive' });
        }
    }

    const resetPaymentFlow = () => {
        setPaymentStep('none');
        setCashGivenString('');
    }
    
    const resetDialogState = () => {
        cartDispatch({ type: 'CLEAR_CART' });
        setSelectedOrderForPayment(null);
        setOrderDialogView('details');
        resetPaymentFlow();
    }

    const handleOpenChange = (isOpen: boolean, orderId: string) => {
        setDialogOpen(prev => ({...prev, [orderId]: isOpen}));
        if (!isOpen) {
            resetDialogState();
        } else {
             const order = orders.find(o => o.id === orderId);
             if (order) {
                 setSelectedOrderForPayment(order);
                 // Ensure every item has a unique cartItemId for the session
                 const itemsWithUniqueIds = order.items.map(item => ({
                     ...item,
                     cartItemId: item.cartItemId || `cart-item-${item.id}-${Date.now()}-${Math.random()}`
                 }));
                 const orderWithUniqueItemIds = { ...order, items: itemsWithUniqueIds };
                 cartDispatch({ type: 'LOAD_CART', payload: orderWithUniqueItemIds });
             }
        }
    }
    
    const cashGiven = parseFloat(cashGivenString) || 0;
    const handleKeypadPress = (value: string) => {
        if (value === '.') { !cashGivenString.includes('.') && setCashGivenString(cashGivenString + '.'); }
        else { setCashGivenString(cashGivenString + value); }
    }
    const handleKeypadDelete = () => { setCashGivenString(str => str.slice(0, -1)); }
    const handleKeypadClear = () => { setCashGivenString(''); }

    const renderPaymentContent = (order: Order) => {
      const isNotPaid = order.paymentMethod === 'Not Paid';
      const changeToGive = cashGiven >= cartState.total ? cashGiven - cartState.total : 0;

      if (orderDialogView === 'menu') {
        return (
          <>
            <DialogHeader>
                <div className="flex justify-between items-center">
                    <DialogTitle>Add Items to Order #{order.displayOrderNumber}</DialogTitle>
                    <Button variant="outline" onClick={() => setOrderDialogView('details')}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Order
                    </Button>
                </div>
            </DialogHeader>
             <div className="grid grid-cols-3 gap-4 h-[60vh]">
                <ScrollArea className="col-span-2">
                    <div className="p-1 pr-4 space-y-6">
                        {menuData.categories.map(category => (
                            <div key={category.id}>
                                <h3 className="text-xl font-bold mb-4">{category.name}</h3>
                                <MenuList 
                                    menuItems={menuData.menuItems}
                                    category={category.id}
                                    searchTerm=""
                                />
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                <div className="col-span-1 border-l pl-4 flex flex-col">
                    <h3 className="font-semibold mb-2">Current Items</h3>
                    <ScrollArea className="flex-grow">
                        {cartState.items.length === 0 ? (
                           <div className="flex flex-col items-center justify-center text-muted-foreground h-full">
                                <ShoppingCart className="w-10 h-10 mb-2" />
                                <p>No items selected.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                               {cartState.items.map((item) => <OrderItemRow key={item.cartItemId} item={item} />)}
                            </ul>
                        )}
                    </ScrollArea>
                    <div className="mt-4 border-t pt-4">
                         <Button onClick={handleUpdateOrderItems} className="w-full">Update Order Items</Button>
                    </div>
                </div>
            </div>
          </>
        )
      }


      if (paymentStep === 'cashPayment') {
        return (
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="col-span-2">
                <DialogHeader><DialogTitle>Cash Payment for Order #{order.displayOrderNumber}</DialogTitle></DialogHeader>
              </div>
              <div className="space-y-4">
                <div className="space-y-2 rounded-lg p-2 shadow-neumorphic-sm-inset">
                    <Label>Amount Received</Label>
                    <Input readOnly value={`£${cashGivenString || '0.00'}`} className="text-2xl h-14 text-right font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0"/>
                </div>
                <div className="text-center bg-transparent p-4 rounded-lg">
                    <p className="text-lg font-medium text-foreground/80">Change to give:</p>
                    <p className="text-4xl font-bold text-primary">£{changeToGive.toFixed(2)}</p>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <Button variant="ghost" onClick={resetPaymentFlow}>Back</Button>
                  <Button onClick={() => handleUpdatePayment(order.id, 'Cash')} disabled={cashGiven < cartState.total} size="lg" className="h-16 text-lg">Complete Payment</Button>
                </div>
              </div>
              <Keypad onKeyPress={handleKeypadPress} onDelete={handleKeypadDelete} onClear={handleKeypadClear}/>
            </div>
        )
      }

      if (paymentStep === 'cardPayment') {
        return <StripePayment amount={cartState.total} onSuccess={() => handleUpdatePayment(order.id, 'Card')} onCancel={resetPaymentFlow} />
      }

      return renderOrderDetails(order);
    }
    
    const renderOrderDetails = (order: Order) => {
        const isNotPaid = order.paymentMethod === 'Not Paid';
        return (
            <>
                <DialogHeader>
                    <DialogTitle>Order #{order.displayOrderNumber}</DialogTitle>
                    <DialogDescription>{order.orderType} - {new Date(order.createdAt).toLocaleString()}</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-6 pt-4">
                    <div className="space-y-4">
                         <div className="flex justify-between items-center">
                            <h4 className="font-semibold">Items</h4>
                             {isNotPaid && (
                                <Button size="sm" variant="outline" onClick={() => setOrderDialogView('menu')}>
                                    <Plus className="mr-2 h-4 w-4" /> Add Items
                                </Button>
                             )}
                         </div>
                        <ScrollArea className="h-60 pr-4">
                            <ul className="text-sm space-y-2">
                            {cartState.items.map((item, index) => (
                                <li key={item.cartItemId || `${item.id}-${index}`}>
                                    <div className="flex justify-between">
                                      <span>{item.quantity}x {item.name}</span>
                                      <span>£{(item.price * item.quantity).toFixed(2)}</span>
                                    </div>
                                    {item.comment && (
                                        <p className="text-xs text-muted-foreground pl-4 italic">Note: {item.comment}</p>
                                    )}
                                </li>
                            ))}
                            </ul>
                        </ScrollArea>
                    </div>
                     <div className="space-y-4">
                        {(order.customerName || order.customerPhone || order.address) && (
                            <div>
                                <h4 className="font-semibold mb-2">Customer Details</h4>
                                <div className="text-sm space-y-1 text-muted-foreground">
                                    {order.customerName && <p className="flex items-center gap-2"><User className="h-4 w-4" /> {order.customerName}</p>}
                                    {order.customerPhone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {order.customerPhone}</p>}
                                    {order.orderType === 'Delivery' && order.address && <p className="flex items-center gap-2"><Home className="h-4 w-4" /> {order.address}</p>}
                                </div>
                            </div>
                        )}
                        <Separator />
                        <p className="text-right font-bold mt-2 text-xl border-t pt-2">Total: £{cartState.total.toFixed(2)}</p>

                         {isNotPaid && (
                            <div>
                                <Separator className="my-4" />
                                <h4 className="font-semibold mb-2 text-center text-destructive">Payment Required</h4>
                                <div className="flex gap-2">
                                    <Button className="w-full" onClick={() => setPaymentStep('cashPayment')}><Banknote className="mr-2 h-4 w-4" /> Cash</Button>
                                    <Button className="w-full" onClick={() => setPaymentStep('cardPayment')}><CreditCard className="mr-2 h-4 w-4" /> Card</Button>
                                </div>
                            </div>
                        )}
                         {!isNotPaid && (
                            <div className="text-center font-semibold text-green-600">
                                Paid with {order.paymentMethod}
                            </div>
                         )}
                    </div>

                </div>
                <AlertDialogFooter className="mt-4 pt-4 border-t">
                    <Button variant="outline" onClick={() => handlePrint(order)}><Printer className="mr-2 h-4 w-4" /> Print</Button>
                </AlertDialogFooter>
            </>
        )
    }

    return (
    <ScrollArea className="h-full">
      <audio ref={audioRef} src="https://firebasestorage.googleapis.com/v0/b/genkit-llm-tools-prod.appspot.com/o/studio-files%2Fbeep.mp3?alt=media&token=557c5597-5a67-4f40-8438-b91c125d75d3" preload="auto" />
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center">No ongoing orders.</p>
          </div>
        ) : (
          <div className="space-y-2">
              {orders.map(order => {
                const Icon = orderTypeIcons[order.orderType] || Hourglass;
                const isFlashing = newOrderId === order.id || isBeepingFor === order.id;
                const isNotPaid = order.paymentMethod === 'Not Paid';

                const renderActionButtons = () => {
                    if (order.orderType === 'Collection' && order.status === 'Pending') {
                        return (
                             <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                                 <AlertDialog>
                                     <AlertDialogTrigger asChild>
                                        <Button size="icon" variant="destructive" onClick={(e) => e.stopPropagation()}><X className="h-5 w-5" /></Button>
                                     </AlertDialogTrigger>
                                     <AlertDialogContent>
                                         <AlertDialogHeader><AlertDialogTitle>Reject Order?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to reject this order? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                         <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={(e) => handleUpdateStatus(e, order, 'Rejected')}>Reject</AlertDialogAction></AlertDialogFooter>
                                     </AlertDialogContent>
                                 </AlertDialog>
                                <Button size="icon" variant="default" onClick={(e) => handleUpdateStatus(e, order, 'Accepted')}><Check className="h-5 w-5" /></Button>
                            </div>
                        )
                    }

                    if (order.status === 'Rejected' || order.status === 'Cancelled') return null;
                    
                    if (order.status === 'Accepted' || order.status === 'Ready' || (order.orderType !== 'Collection' && order.status === 'Pending')) {
                      return (
                          <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild><Button size="sm" variant="destructive" onClick={(e) => e.stopPropagation()}>Cancel</Button></AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Cancel Order?</AlertDialogTitle><AlertDialogDescription>Are you sure you want to cancel this order? The status will be set to 'Rejected'.</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter><AlertDialogCancel>Keep Order</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={(e) => handleCancelOrder(e, order)}>Cancel Order</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <Button size="icon" className="bg-yellow-400 hover:bg-yellow-500 text-black" onClick={(e) => handleUpdateStatus(e, order, 'Ready')} disabled={order.status === 'Ready'}><Hourglass className="h-5 w-5" /></Button>
                            <Button size="icon" className="bg-green-500 hover:bg-green-600 text-white" onClick={(e) => handleUpdateStatus(e, order, 'Completed')} disabled={order.status !== 'Ready' || isNotPaid}><CheckCircle className="h-5 w-5" /></Button>
                        </div>
                      )
                    }
                    return null;
                }

                return (
                  <Dialog key={order.id} open={isDialogOpen[order.id]} onOpenChange={(open) => handleOpenChange(open, order.id)}>
                    <div className={cn("flex items-center gap-2 bg-card border rounded-lg p-2 transition-all duration-300", isFlashing && "animate-flash-red-glow")}>
                      <DialogTrigger asChild>
                        <div className="flex-1 p-2 rounded-lg hover:bg-muted/50 cursor-pointer">
                            <div className="flex items-center gap-4 w-full">
                                <Icon className="h-8 w-8 text-muted-foreground" />
                                <div className="flex-1 text-left">
                                <p className="font-bold text-lg">Order #{order.displayOrderNumber}</p>
                                <p className="text-sm text-muted-foreground">
                                    {order.orderType} - {new Date(order.createdAt).toLocaleTimeString()} - <span className="font-bold">{order.status}</span>
                                    {isNotPaid && <span className="font-bold text-destructive"> - NOT PAID</span>}
                                </p>
                                </div>
                            </div>
                        </div>
                      </DialogTrigger>
                      {renderActionButtons()}
                    </div>
                    <DialogContent className={cn(
                        paymentStep === 'cashPayment' && 'max-w-md',
                        orderDialogView === 'menu' ? '!max-w-5xl' : 'max-w-3xl'
                    )}>
                        {selectedOrderForPayment && selectedOrderForPayment.id === order.id && renderPaymentContent(order)}
                    </DialogContent>
                  </Dialog>
                )
              })}
            </div>
        )}
      </div>
    </ScrollArea>
  );
}

function OrdersViewWrapper({ orders, onStatusUpdate, newOrderId }: OrdersViewProps) {
    const ongoingOrders = orders.filter(o => o.status !== 'Completed' && o.status !== 'Cancelled' && o.status !== 'Rejected');
    const completedOrders = orders.filter(o => o.status === 'Completed' || o.status === 'Cancelled' || o.status === 'Rejected');

    return (
        <div className="p-4 md:p-6 h-full flex flex-col">
            <h1 className="text-3xl font-bold mb-6">Orders</h1>
            <Tabs defaultValue="ongoing" className="flex-grow flex flex-col">
                <TabsList className="mb-4 self-start">
                    <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                    <TabsTrigger value="completed">Completed</TabsTrigger>
                </TabsList>
                <TabsContent value="ongoing" className="flex-grow">
                    <OngoingOrdersView orders={ongoingOrders} onStatusUpdate={onStatusUpdate} newOrderId={newOrderId} />
                </TabsContent>
                <TabsContent value="completed" className="flex-grow">
                    <CompletedOrdersView orders={completedOrders} />
                </TabsContent>
            </Tabs>
        </div>
    );
}


export default function OrdersView(props: OrdersViewProps) {
    return (
        <CartProvider>
            <OrdersViewWrapper {...props} />
        </CartProvider>
    )
}
