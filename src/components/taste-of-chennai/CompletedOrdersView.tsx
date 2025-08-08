
import React from 'react';
import type { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { CheckCircle, Ban } from 'lucide-react';

interface CompletedOrdersViewProps {
  orders: Order[];
}

export default function CompletedOrdersView({ orders }: CompletedOrdersViewProps) {
  return (
    <ScrollArea className="h-full">
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center mt-10">No completed orders yet.</p>
          </div>
        ) : (
          <Accordion type="multiple" className="space-y-2">
              {orders.map(order => (
                <AccordionItem value={order.id} key={order.id} className="bg-muted/50 border-none rounded-lg shadow-neumorphic-sm">
                    <AccordionTrigger className="p-4 hover:no-underline rounded-lg">
                        <div className="flex items-center gap-4 w-full">
                            {order.status === 'Completed' ? 
                                <CheckCircle className="h-8 w-8 text-green-500" /> : 
                                <Ban className="h-8 w-8 text-destructive" />
                            }
                            <div className="flex-1 text-left">
                                <p className={cn(
                                    "font-bold text-lg",
                                    order.status === 'Cancelled' && 'line-through'
                                )}>Order #{order.id.slice(-6)}</p>
                                <p className="text-sm text-muted-foreground">
                                {order.orderType} - {order.createdAt.toLocaleTimeString()}
                                </p>
                            </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0">
                       <div className="border-t pt-4">
                            <ul className="text-sm">
                            {order.items.map(item => (
                                <li key={item.id} className="flex justify-between">
                                <span>{item.quantity}x {item.name}</span>
                                <span>£{(item.price * item.quantity).toFixed(2)}</span>
                                </li>
                            ))}
                            </ul>
                            <p className="text-right font-bold mt-2 text-base">Total: £{order.total.toFixed(2)}</p>
                        </div>
                    </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
        )}
      </div>
    </ScrollArea>
  );
}
