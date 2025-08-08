'use server';

import type { Order } from '@/lib/types';
import { addOrder } from './db';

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
        createdAt: newOrderFromDb.created_at,
        // The status in the UI flow is 'Pending', not 'pending'.
        // The db now handles 'pending'. We pass back what the UI expects.
        status: 'Pending' 
    };

    return { success: true, order: finalOrder };
  } catch (error) {
    console.error('Failed to create order:', error);
    // In a real app, you might want to return a more user-friendly error
    return { success: false, error: 'Failed to save order to the database.' };
  }
}

    