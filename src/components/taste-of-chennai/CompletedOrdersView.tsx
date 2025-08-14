
import React from 'react';
import type { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { CheckCircle, Ban, User, Phone, Home, Printer } from 'lucide-react';
import { Separator } from '../ui/separator';
import { Button } from '../ui/button';
import { printReceipt } from '@/lib/printer';
import { useToast } from '@/hooks/use-toast';

interface CompletedOrdersViewProps {
  orders: Order[];
}

export default function CompletedOrdersView({ orders }: CompletedOrdersViewProps) {
    const { toast } = useToast();

    const handlePrint = async (order: Order) => {
        try {
            await printReceipt(order);
            // toast({ title: 'Printing Receipt...', description: 'Sent to printer successfully.' });
        } catch (error: any) {
            // toast({ title: 'Printing Failed', description: error.message || 'Could not connect to the printer.', variant: 'destructive' });
        }
    }

  return (
    <ScrollArea className="h-full">
      <div className="p-1">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[calc(100vh-250px)]">
            <p className="text-muted-foreground text-center mt-10">No completed orders yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
              {orders.map(order => (
                <Dialog key={order.id}>
                  <DialogTrigger asChild>
                    <div className="bg-muted/50 border-none rounded-lg shadow-neumorphic-sm p-4 hover:bg-muted/80 cursor-pointer">
                        <div className="flex items-center gap-4 w-full">
                            {order.status === 'Completed' ? 
                                <CheckCircle className="h-8 w-8 text-green-500" /> : 
                                <Ban className="h-8 w-8 text-destructive" />
                            }
                            <div className="flex-1 text-left">
                                <p className={cn(
                                    "font-bold text-lg",
                                    order.status === 'Cancelled' && 'line-through'
                                )}>Order #{order.displayOrderNumber}</p>
                                <p className="text-sm text-muted-foreground">
                                {order.orderType} - {new Date(order.createdAt).toLocaleTimeString()}
                                </p>
                            </div>
                        </div>
                    </div>
                  </DialogTrigger>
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
                        </div>
                         <Button variant="outline" onClick={() => handlePrint(order)} className="mt-4">
                            <Printer className="mr-2 h-4 w-4" />
                            Print Receipt
                        </Button>
                  </DialogContent>
                </Dialog>
              ))}
            </div>
        )}
      </div>
    </ScrollArea>
  );
}
