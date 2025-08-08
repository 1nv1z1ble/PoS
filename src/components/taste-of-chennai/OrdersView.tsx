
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

    const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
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
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {orders.map(order => {
                const Icon = orderTypeIcons[order.orderType] || Hourglass;
                return (
                    <Card key={order.id} className="bg-card flex flex-col">
                    <CardHeader className="p-4 flex flex-row items-center gap-4">
                        <Icon className="h-8 w-8 text-muted-foreground" />
                        <div>
                        <CardTitle className="text-lg">Order #{order.id.slice(-6)}</CardTitle>
                        <CardDescription>
                            {order.orderType} - {new Date(order.createdAt).toLocaleTimeString()}
                        </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 flex-grow">
                        <ul className="text-sm space-y-1">
                        {order.items.map(item => (
                            <li key={item.id} className="flex justify-between">
                            <span>{item.quantity}x {item.name}</span>
                            <span>£{(item.price * item.quantity).toFixed(2)}</span>
                            </li>
                        ))}
                        </ul>
                    </CardContent>
                    <div className="p-4 pt-0 mt-auto">
                        <p className="text-right font-bold mt-2 text-base border-t pt-2">Total: £{order.total.toFixed(2)}</p>
                        <div className="grid grid-cols-3 gap-2 mt-4">
                            <Button size="sm" variant="destructive" onClick={() => handleUpdateStatus(order.id, 'Cancelled')}>Cancel</Button>
                            <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(order.id, 'Ready')}>Ready</Button>
                            <Button size="sm" variant="default" onClick={() => handleUpdateStatus(order.id, 'Completed')}>Done</Button>
                        </div>
                    </div>
                    </Card>
                )
              })}
            </div>
        )}
      </div>
    </ScrollArea>
  );
}


export default function OrdersView({ orders, onStatusUpdate }: OrdersViewProps) {
  const ongoingOrders = orders.filter(o => o.status === 'Pending');
  const completedOrders = orders.filter(o => o.status === 'Completed' || o.status === 'Cancelled' || o.status === 'Ready');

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
