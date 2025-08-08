
import React from 'react';
import type { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DineInOrdersViewProps {
  orders: Order[];
  activeOrder: string | null;
  onSelectOrder: (orderId: string | null) => void;
}

export default function DineInOrdersView({ orders, activeOrder, onSelectOrder }: DineInOrdersViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dine-In Orders</CardTitle>
        <CardDescription>Manage active tables.</CardDescription>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="text-muted-foreground">No active dine-in orders.</p>
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {orders.map(order => (
              <Card 
                key={order.id} 
                className={cn(
                    "cursor-pointer hover:shadow-lg transition-shadow",
                    activeOrder === order.id && "ring-2 ring-primary"
                )}
                onClick={() => onSelectOrder(activeOrder === order.id ? null : order.id)}
              >
                <CardHeader>
                  <CardTitle>Table {order.table || order.id.slice(-4)}</CardTitle>
                  <CardDescription>
                    {order.items.length} items
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="font-bold text-lg">£{order.total.toFixed(2)}</p>
                  <Button className="w-full mt-4">Print for Kitchen</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
