
"use client";
import React, { useState, useEffect, useRef } from 'react';
import type { Order, OrderStatus, PaymentMethod } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Utensils, ShoppingBag, Truck, Check, X, Hourglass, CheckCircle, User, Phone, Home, FileX2, Banknote, CreditCard, Loader2, Printer, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateOrderStatus, updateOrderPaymentMethod, deleteOrder } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import CompletedOrdersView from './CompletedOrdersView';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import Keypad from './Keypad';
import StripePayment from './StripePayment';
import { printReceipt } from '@/lib/printer';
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

interface OrdersViewProps {
  orders: Order[];
  onStatusUpdate: (orderId: string, status: OrderStatus, paymentMethod?: PaymentMethod) => void;
  newOrderId: string | null;
}

const orderTypeIcons = {
  'Dine-In': Utensils,
  'Collection': ShoppingBag,
  'Delivery': Truck,
};

type PaymentStep = 'none' | 'cashPayment' | 'cardPayment';

function OngoingOrdersView({ orders, onStatusUpdate, newOrderId }: { orders: Order[], onStatusUpdate: OrdersViewProps['onStatusUpdate'], newOrderId: string | null }) {
    const { toast } = useToast();
    const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);
    const [paymentStep, setPaymentStep] = useState<PaymentStep>('none');
    const [cashGivenString, setCashGivenString] = useState('');
    const [isDialogOpen, setDialogOpen] = useState<{ [key: string]: boolean }>({});
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isBeepingFor, setIsBeepingFor] = useState<string | null>(null);


    useEffect(() => {
        if (newOrderId) {
            setIsBeepingFor(newOrderId);
            if (audioRef.current) {
                audioRef.current.loop = true;
                audioRef.current.play().catch(e => console.error("Audio play failed:", e));
            }
        }
        // Stop beeping for old order if a new one comes in
        return () => {
            if (audioRef.current && !audioRef.current.paused) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
        };
    }, [newOrderId]);


    const stopBeeping = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setIsBeepingFor(null);
    };
    
    const handleDeleteOrder = async (e: React.MouseEvent<HTMLButtonElement>, orderId: string) => {
        e.stopPropagation();
        const result = await deleteOrder(orderId);
        if (result.success) {
            // A bit of a hack to refresh the list by "updating" a status that gets filtered out
            onStatusUpdate(orderId, 'Cancelled'); 
            // toast({ title: "Order Deleted", description: "The order has been removed.", variant: "destructive" });
        } else {
            // toast({ title: "Error", description: "Failed to delete order.", variant: "destructive" });
        }
    };


    const handleUpdateStatus = async (e: React.MouseEvent<HTMLButtonElement>, order: Order, status: OrderStatus) => {
        e.stopPropagation(); // Prevent dialog from opening
        
        if (isBeepingFor === order.id) {
            stopBeeping();
        }

        const result = await updateOrderStatus(order.id, status);
        if (result.success) {
            onStatusUpdate(order.id, status);
            if (status === 'Accepted') {
                try {
                    await printReceipt(order);
                    // toast({ title: 'Printing Receipt...', description: 'Order accepted and sent to printer.' });
                } catch (error: any) {
                    // toast({ title: 'Printing Failed', description: error.message || 'Could not connect to the printer.', variant: 'destructive' });
                }
            }
        } else {
            console.error(result.error);
        }
    };

    const handleUpdatePayment = async (orderId: string, paymentMethod: PaymentMethod) => {
        const result = await updateOrderPaymentMethod(orderId, paymentMethod);
        if(result.success) {
            onStatusUpdate(orderId, 'Pending', paymentMethod);
            resetPaymentFlow();
            closeDialog(orderId);
        } else {
             console.error(result.error);
        }
    }
    
    const handlePrint = async (order: Order) => {
        try {
            await printReceipt(order);
            // toast({ title: 'Printing Receipt...', description: 'Sent to printer successfully.' });
        } catch (error: any) {
            // toast({ title: 'Printing Failed', description: error.message || 'Could not connect to the printer.', variant: 'destructive' });
        }
    }

    const resetPaymentFlow = () => {
        setSelectedOrderForPayment(null);
        setPaymentStep('none');
        setCashGivenString('');
    }

    const handleOpenChange = (isOpen: boolean, orderId: string) => {
        setDialogOpen(prev => ({...prev, [orderId]: isOpen}));
        if (!isOpen) {
            resetPaymentFlow();
        }
    }
    
    const closeDialog = (orderId: string) => {
        setDialogOpen(prev => ({...prev, [orderId]: false}));
    }

    const cashGiven = parseFloat(cashGivenString) || 0;
  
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

    const renderPaymentContent = (order: Order) => {
      if (paymentStep === 'cashPayment') {
        const changeToGive = cashGiven >= order.total ? cashGiven - order.total : 0;
        return (
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="col-span-2">
                <DialogHeader>
                    <DialogTitle>Cash Payment for Order #{order.displayOrderNumber}</DialogTitle>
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
                  <Button variant="ghost" onClick={resetPaymentFlow}>Back</Button>
                  <Button 
                        onClick={() => handleUpdatePayment(order.id, 'Cash')} 
                        disabled={cashGiven < order.total}
                        size="lg"
                        className="h-16 text-lg"
                    >
                        Complete Payment
                    </Button>
                </div>
              </div>

              <Keypad
                  onKeyPress={handleKeypadPress}
                  onDelete={handleKeypadDelete}
                  onClear={handleKeypadClear}
                />
            </div>
        )
      }

      if (paymentStep === 'cardPayment') {
        return <StripePayment 
            amount={order.total} 
            onSuccess={() => handleUpdatePayment(order.id, 'Card')}
            onCancel={resetPaymentFlow}
        />
      }

      return renderOrderDetails(order);
    }
    
    const renderOrderDetails = (order: Order) => {
        const isNotPaid = order.paymentMethod === 'Not Paid';
        return (
            <>
                <DialogHeader>
                    <DialogTitle>Order #{order.displayOrderNumber}</DialogTitle>
                </DialogHeader>
                <div className="border-t pt-4 space-y-4">
                    {(order.customerName || order.customerPhone || order.address) && (
                        <div>
                            <h4 className="font-semibold mb-2">Customer Details</h4>
                            <div className="text-sm space-y-1 text-muted-foreground">
                                {order.customerName && <p className="flex items-center gap-2"><User className="h-4 w-4" /> {order.customerName}</p>}
                                {order.customerPhone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {order.customerPhone}</p>}
                                {order.orderType === 'Delivery' && order.address && <p className="flex items-center gap-2"><Home className="h-4 w-4" /> {order.address}</p>}
                            </div>
                            <Separator className="my-4" />
                        </div>
                    )}

                    <div>
                      <h4 className="font-semibold mb-2">Order Items</h4>
                        <ul className="text-sm space-y-1">
                        {order.items.map(item => (
                            <li key={item.cartItemId} className="flex justify-between">
                            <span>{item.quantity}x {item.name}</span>
                            <span>£{(item.price * item.quantity).toFixed(2)}</span>
                            </li>
                        ))}
                        </ul>
                        <p className="text-right font-bold mt-2 text-base border-t pt-2">Total: £{order.total.toFixed(2)}</p>
                    </div>

                    {isNotPaid && (
                        <div>
                            <Separator className="my-4" />
                            <h4 className="font-semibold mb-2">Update Payment</h4>
                            <div className="flex gap-2">
                                <Button className="w-full" onClick={() => setPaymentStep('cashPayment')}>
                                    <Banknote className="mr-2 h-4 w-4" /> Pay with Cash
                                </Button>
                                <Button className="w-full" onClick={() => setPaymentStep('cardPayment')}>
                                    <CreditCard className="mr-2 h-4 w-4" /> Pay with Card
                                </Button>
                            </div>
                        </div>
                    )}
                    
                    <Button variant="outline" onClick={() => handlePrint(order)} className="w-full">
                        <Printer className="mr-2 h-4 w-4" />
                        Print Receipt
                    </Button>
                </div>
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
                                         <AlertDialogHeader>
                                             <AlertDialogTitle>Reject Order?</AlertDialogTitle>
                                             <AlertDialogDescription>
                                                 Are you sure you want to reject this order? This action cannot be undone.
                                             </AlertDialogDescription>
                                         </AlertDialogHeader>
                                         <AlertDialogFooter>
                                             <AlertDialogCancel>Cancel</AlertDialogCancel>
                                             <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={(e) => handleUpdateStatus(e, order, 'Rejected')}>Reject</AlertDialogAction>
                                         </AlertDialogFooter>
                                     </AlertDialogContent>
                                 </AlertDialog>
                                <Button size="icon" variant="default" onClick={(e) => handleUpdateStatus(e, order, 'Accepted')}>
                                    <Check className="h-5 w-5" />
                                </Button>
                            </div>
                        )
                    }

                    if (order.status === 'Rejected' || order.status === 'Cancelled') {
                        return null; // No actions for rejected/cancelled orders in this view
                    }
                    
                    if (order.status === 'Accepted' || order.status === 'Ready' || (order.orderType !== 'Collection' && order.status === 'Pending')) {
                      return (
                          <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button size="sm" variant="destructive" onClick={(e) => e.stopPropagation()}>Cancel</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Order?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Are you sure you want to delete this order? This action is permanent.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Keep Order</AlertDialogCancel>
                                        <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={(e) => handleDeleteOrder(e, order.id)}>Delete Permanently</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <Button size="icon" className="bg-yellow-400 hover:bg-yellow-500 text-black" onClick={(e) => handleUpdateStatus(e, order, 'Ready')} disabled={order.status === 'Ready'}>
                              <Hourglass className="h-5 w-5" />
                            </Button>
                            <Button size="icon" className="bg-green-500 hover:bg-green-600 text-white" onClick={(e) => handleUpdateStatus(e, order, 'Completed')} disabled={order.status !== 'Ready' || isNotPaid}>
                              <CheckCircle className="h-5 w-5" />
                            </Button>
                        </div>
                      )
                    }

                    return null;
                }

                return (
                  <Dialog key={order.id} open={isDialogOpen[order.id]} onOpenChange={(open) => handleOpenChange(open, order.id)}>
                    <div className={cn(
                        "flex items-center gap-2 bg-card border rounded-lg p-2 transition-all duration-300",
                        isFlashing && "animate-flash-red-glow"
                        )}>
                      <DialogTrigger asChild>
                        <div className="flex-1 p-2 rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => setSelectedOrderForPayment(order)}>
                            <div className="flex items-center gap-4 w-full">
                                <Icon className="h-8 w-8 text-muted-foreground" />
                                <div className="flex-1 text-left">
                                <p className="font-bold text-lg">Order #{order.displayOrderNumber}</p>
                                <p className="text-sm text-muted-foreground">
                                    {order.orderType} - {new Date(order.createdAt).toLocaleTimeString()} - <span className="font-bold">{order.status}</span>
                                </p>
                                </div>
                            </div>
                        </div>
                      </DialogTrigger>
                      {renderActionButtons()}
                    </div>
                    <DialogContent className={cn(
                        paymentStep === 'cashPayment' && 'max-w-md'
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


export default function OrdersView({ orders, onStatusUpdate, newOrderId }: OrdersViewProps) {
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

    
