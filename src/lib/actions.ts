
'use server';

import type { Order, OrderStatus } from '@/lib/types';
import { addOrder, setOrderStatus } from './db';

export async function createOrder(order: Order) {
  try {
    let dbOrderType = order.orderType;
    if (dbOrderType === 'Collection') {
        dbOrderType = 'takeaway' as any;
    } else {
        dbOrderType = dbOrderType.toLowerCase().replace('-', '_') as any;
    }

    const orderToSave: Order = {
      ...order,
      orderType: dbOrderType,
      status: order.status.toLowerCase() as any,
    };
    
    const newOrderFromDb = await addOrder(orderToSave);
    
    const finalOrder: Order = {
        ...order,
        id: newOrderFromDb.id,
        displayOrderNumber: newOrderFromDb.displayOrderNumber,
        createdAt: newOrderFromDb.createdat,
        status: 'Pending' 
    };

    return { success: true, order: finalOrder };
  } catch (error: any) {
    console.error('Failed to create order:', error);
    return { success: false, error: error.message || 'Failed to save order to the database.' };
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  try {
    const normalizedStatus = status.toLowerCase() as any;
    await setOrderStatus(orderId, normalizedStatus);
    return { success: true };
  } catch (error: any) {
    console.error(`Failed to update order ${orderId} to ${status}:`, error);
    return { success: false, error: error.message || 'Failed to update order status.' };
  }
}

    