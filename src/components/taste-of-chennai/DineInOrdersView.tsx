
import React from 'react';
import type { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DineInOrdersViewProps {
  orders: Order[];
}

export default function DineInOrdersView({ orders }: DineInOrdersViewProps) {
    const [activeOrder, setActiveOrder] = React.useState<string | null>(null);

    const onSelectOrder = (orderId: string | null) => {
        setActiveOrder(orderId);
    }

  return (
    <ScrollArea className="h-full">
        <div className="p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-4">Dine-In Tables</h2>
            {orders.length === 0 ? (
                <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                    <p className="text-muted-foreground text-center mt-10">No active dine-in orders.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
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
                            <CardTitle>Table {order.tableNumber || order.displayOrderNumber}</CardTitle>
                            <CardDescription>
                                Order #{order.displayOrderNumber} - {order.items.length} items
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <p className="font-bold text-lg">£{order.total.toFixed(2)}</p>
                        </CardContent>
                    </Card>
                    ))}
                </div>
            )}
        </div>
    </ScrollArea>
  );
}
