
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
    <div className="flex-1 p-4">
        <h2 className="text-xl font-bold mb-4">Dine-In Orders</h2>
        {orders.length === 0 ? (
            <p className="text-muted-foreground text-center mt-10">No active dine-in orders.</p>
        ) : (
            <ScrollArea className="h-[calc(100vh-150px)]">
                <div className="space-y-4">
                    {orders.map(order => (
                    <Card 
                        key={order.id} 
                        className={cn(
                            "cursor-pointer hover:shadow-lg transition-shadow",
                            activeOrder === order.id && "ring-2 ring-primary"
                        )}
                        onClick={() => onSelectOrder(activeOrder === order.id ? null : order.id)}
                    >
                        <CardHeader className="p-4">
                            <CardTitle>Table {order.table || order.id.slice(-4)}</CardTitle>
                            <CardDescription>
                                {order.items.length} items
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <p className="font-bold text-lg">£{order.total.toFixed(2)}</p>
                        </CardContent>
                    </Card>
                    ))}
                </div>
            </ScrollArea>
        )}
    </div>
  );
}
