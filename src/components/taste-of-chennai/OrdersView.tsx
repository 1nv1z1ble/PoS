
import React from 'react';
import type { Order } from '@/lib/types';
import CompletedOrdersView from './CompletedOrdersView';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface OrdersViewProps {
  orders: Order[];
}

function OngoingOrdersView({ orders }: { orders: Order[] }) {
    return (
    <ScrollArea className="h-full">
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center">No ongoing orders.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {orders.map(order => (
                <Card key={order.id} className="bg-card">
                  <CardHeader className="p-4">
                    <CardTitle className="text-lg">Order #{order.id.slice(-6)}</CardTitle>
                    <CardDescription>
                      {order.orderType} - {order.createdAt.toLocaleTimeString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <ul className="text-sm">
                      {order.items.map(item => (
                        <li key={item.id} className="flex justify-between">
                          <span>{item.quantity}x {item.name}</span>
                          <span>£{(item.price * item.quantity).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-right font-bold mt-2 text-base">Total: £{order.total.toFixed(2)}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
        )}
      </div>
    </ScrollArea>
  );
}


export default function OrdersView({ orders }: OrdersViewProps) {
  const ongoingOrders = orders.filter(o => o.status === 'Pending');
  // In a real app, 'Completed' would be a status you set. 
  // For this demo, we'll assume non-pending takeaway/delivery are completed.
  const completedOrders = orders.filter(o => o.status === 'Completed' || (o.status === 'Pending' && o.orderType !== 'Dine-In'));


  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
      <h1 className="text-3xl font-bold mb-6">Orders</h1>
       <Tabs defaultValue="ongoing" className="flex-grow flex flex-col">
        <TabsList className="mb-4 self-start">
          <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
        <TabsContent value="ongoing" className="flex-grow">
          <OngoingOrdersView orders={ongoingOrders} />
        </TabsContent>
        <TabsContent value="completed" className="flex-grow">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
            <div>
              <h2 className="text-xl font-bold mb-4">Takeaway</h2>
              <CompletedOrdersView orders={completedOrders.filter(o => o.orderType === 'Takeaway')} />
            </div>
            <div>
              <h2 className="text-xl font-bold mb-4">Delivery</h2>
              <CompletedOrdersView orders={completedOrders.filter(o => o.orderType === 'Delivery')} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
