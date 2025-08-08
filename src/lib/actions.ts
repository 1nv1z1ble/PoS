'use server';

import type { Order, OrderStatus } from '@/lib/types';
import { addOrder, setOrderStatus } from './db';

export async function createOrder(order: Order) {
  try {
    const orderToSave: Order = {
      ...order,
      // The order type from the UI needs to be mapped to the DB enum values.
      orderType: order.orderType.toLowerCase().replace('-', '_') as any,
      // The status from the UI needs to be mapped to the DB enum values.
      status: order.status.toLowerCase() as any,
    };
    
    const newOrderFromDb = await addOrder(orderToSave);
    
    // Return the original order shape with the new ID and DB-provided creation date
    // to maintain consistency with the frontend types.
    const finalOrder: Order = {
        ...order,
        id: newOrderFromDb.id,
        createdAt: newOrderFromDb.createdat,
        // The status in the UI flow is 'Pending', not 'pending'.
        // The db now handles 'pending'. We pass back what the UI expects.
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
