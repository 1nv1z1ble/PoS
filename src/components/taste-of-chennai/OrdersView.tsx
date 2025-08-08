
import React from 'react';
import type { Order } from '@/lib/types';
import CompletedOrdersView from './CompletedOrdersView';

interface OrdersViewProps {
  orders: Order[];
}

export default function OrdersView({ orders }: OrdersViewProps) {
  const takeawayOrders = orders.filter(o => o.orderType === 'Takeaway');
  const deliveryOrders = orders.filter(o => o.orderType === 'Delivery');

  return (
    <div className="p-4 md:p-6 h-full">
      <h1 className="text-3xl font-bold mb-6">Completed Orders</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-bold mb-4">Takeaway</h2>
          <CompletedOrdersView orders={takeawayOrders} />
        </div>
        <div>
          <h2 className="text-xl font-bold mb-4">Delivery</h2>
          <CompletedOrdersView orders={deliveryOrders} />
        </div>
      </div>
    </div>
  );
}
