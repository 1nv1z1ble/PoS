
"use client";
import React from 'react';
import type { Order, OrderStatus } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Utensils, ShoppingBag, Truck, CheckCircle, Ban, Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateOrderStatus } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import CompletedOrdersView from './CompletedOrdersView';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface OrdersViewProps {
  orders: Order[];
  onStatusUpdate: (orderId: string, status: OrderStatus) => void;
}

const orderTypeIcons = {
  'Dine-In': Utensils,
  'Collection': ShoppingBag,
  'Delivery': Truck,
};

function OngoingOrdersView({ orders, onStatusUpdate }: { orders: Order[], onStatusUpdate: OrdersViewProps['onStatusUpdate'] }) {
    const { toast } = useToast();

    const handleUpdateStatus = async (e: React.MouseEvent<HTMLButtonElement>, orderId: string, status: OrderStatus) => {
        e.stopPropagation(); // Prevent accordion from toggling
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
    
    return (
    <ScrollArea className="h-full">
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center">No ongoing orders.</p>
          </div>
        ) : (
          <Accordion type="multiple" className="space-y-2">
              {orders.map(order => {
                const Icon = orderTypeIcons[order.orderType] || Hourglass;
                return (
                    <AccordionItem value={order.id} key={order.id} className="bg-card border-none rounded-lg shadow-neumorphic-sm">
                        <AccordionTrigger className="p-4 hover:no-underline rounded-lg">
                            <div className="flex items-center gap-4 w-full">
                                <Icon className="h-8 w-8 text-muted-foreground" />
                                <div className="flex-1 text-left">
                                <p className="font-bold text-lg">Order #{order.id.slice(-6)}</p>
                                <p className="text-sm text-muted-foreground">
                                    {order.orderType} - {new Date(order.createdAt).toLocaleTimeString()}
                                </p>
                                </div>
                                 <div className="flex items-center gap-2 pr-4">
                                    <Button size="sm" variant="destructive" onClick={(e) => handleUpdateStatus(e, order.id, 'Cancelled')}>Cancel</Button>
                                    <Button size="sm" variant="outline" onClick={(e) => handleUpdateStatus(e, order.id, 'Ready')}>Ready</Button>
                                    <Button size="sm" variant="default" onClick={(e) => handleUpdateStatus(e, order.id, 'Completed')}>Done</Button>
                                </div>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0">
                            <div className="border-t pt-4">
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
                        </AccordionContent>
                    </AccordionItem>
                )
              })}
            </Accordion>
        )}
      </div>
    </ScrollArea>
  );
}


export default function OrdersView({ orders, onStatusUpdate }: OrdersViewProps) {
  const ongoingOrders = orders.filter(o => o.status === 'Pending' || o.status === 'Ready');
  const completedOrders = orders.filter(o => o.status === 'Completed' || o.status === 'Cancelled');

  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
      <h1 className="text-3xl font-bold mb-6">Orders</h1>
       <Tabs defaultValue="ongoing" className="flex-grow flex flex-col">
        <TabsList className="mb-4 self-start">
          <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
        <TabsContent value="ongoing" className="flex-grow">
          <OngoingOrdersView orders={ongoingOrders} onStatusUpdate={onStatusUpdate} />
        </TabsContent>
        <TabsContent value="completed" className="flex-grow">
          <CompletedOrdersView orders={completedOrders} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
