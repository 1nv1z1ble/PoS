
import React from 'react';
import type { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CompletedOrdersViewProps {
  orders: Order[];
}

export default function CompletedOrdersView({ orders }: CompletedOrdersViewProps) {
  return (
    <ScrollArea className="h-full">
      <div className="p-4 md:p-6">
        <h2 className="text-2xl font-bold mb-4">Completed Orders</h2>
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <p className="text-muted-foreground text-center mt-10">No completed orders yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {orders.map(order => (
                <Card key={order.id} className="bg-muted/30">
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
