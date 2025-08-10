
"use client";
import React from 'react';
import type { Order, OrderStatus, PaymentMethod } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Utensils, ShoppingBag, Truck, Check, X, Hourglass, CheckCircle, User, Phone, Home, FileX2, Banknote, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateOrderStatus, updateOrderPaymentMethod } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import CompletedOrdersView from './CompletedOrdersView';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';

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

function OngoingOrdersView({ orders, onStatusUpdate, newOrderId }: { orders: Order[], onStatusUpdate: OrdersViewProps['onStatusUpdate'], newOrderId: string | null }) {
    const { toast } = useToast();

    const handleUpdateStatus = async (e: React.MouseEvent<HTMLButtonElement>, orderId: string, status: OrderStatus) => {
        e.stopPropagation(); // Prevent dialog from opening
        const result = await updateOrderStatus(orderId, status);
        if (result.success) {
            onStatusUpdate(orderId, status);
            toast({
                title: 'Order Updated',
                description: `Order #${orderId.slice(-6)} marked as ${status}.`,
            });
        } else {
            toast({
                title: 'Update Failed',
                description: result.error,
                variant: 'destructive',
            });
        }
    };

    const handleUpdatePayment = async (orderId: string, paymentMethod: PaymentMethod) => {
        const result = await updateOrderPaymentMethod(orderId, paymentMethod);
        if(result.success) {
            onStatusUpdate(orderId, 'Pending', paymentMethod);
             toast({
                title: 'Payment Updated',
                description: `Order #${orderId.slice(-6)} marked as ${paymentMethod}.`,
            });
        } else {
             toast({
                title: 'Update Failed',
                description: result.error,
                variant: 'destructive',
            });
        }
    }
    
    return (
    <ScrollArea className="h-full">
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center">No ongoing orders.</p>
          </div>
        ) : (
          <div className="space-y-2">
              {orders.map(order => {
                const Icon = orderTypeIcons[order.orderType] || Hourglass;
                const isNewCollectionOrder = newOrderId === order.id;
                const isNotPaid = order.paymentMethod === 'Not Paid';

                const renderActionButtons = () => {
                    if (order.orderType === 'Collection' && order.status === 'Pending') {
                        return (
                             <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                                <Button size="icon" variant="destructive" onClick={(e) => handleUpdateStatus(e, order.id, 'Rejected')}>
                                    <X className="h-5 w-5" />
                                </Button>
                                <Button size="icon" variant="default" onClick={(e) => handleUpdateStatus(e, order.id, 'Accepted')}>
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
                            <Button size="sm" variant="destructive" onClick={(e) => handleUpdateStatus(e, order.id, 'Cancelled')}>Cancel</Button>
                            <Button size="icon" className="bg-yellow-400 hover:bg-yellow-500 text-black" onClick={(e) => handleUpdateStatus(e, order.id, 'Ready')} disabled={order.status === 'Ready'}>
                              <Hourglass className="h-5 w-5" />
                            </Button>
                            <Button size="icon" className="bg-green-500 hover:bg-green-600 text-white" onClick={(e) => handleUpdateStatus(e, order.id, 'Completed')} disabled={order.status !== 'Ready' || isNotPaid}>
                              <CheckCircle className="h-5 w-5" />
                            </Button>
                        </div>
                      )
                    }

                    return null;
                }

                return (
                  <Dialog key={order.id}>
                    <div className={cn(
                        "flex items-center gap-2 bg-card border rounded-lg p-2 transition-all duration-300",
                        isNewCollectionOrder && "animate-flash-red-glow",
                        isNotPaid && "animate-flash-black-glow"
                        )}>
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
                    <DialogContent>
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
                                    <li key={item.id} className="flex justify-between">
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
                                        <Button className="w-full" onClick={() => handleUpdatePayment(order.id, 'Cash')}>
                                            <Banknote className="mr-2 h-4 w-4" /> Pay with Cash
                                        </Button>
                                        <Button className="w-full" onClick={() => handleUpdatePayment(order.id, 'Card')}>
                                            <CreditCard className="mr-2 h-4 w-4" /> Pay with Card
                                        </Button>
                                    </div>
                                </div>
                            )}
                       </div>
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
