'use server';

import type { Order } from '@/lib/types';
import { addOrder } from './db';

export async function createOrder(order: Order) {
  try {
    const orderToSave: Order = {
      ...order,
      // The order type is already title-cased ('Dine-In') in the UI state.
      // The database expects lowercase ('dine-in').
      orderType: order.orderType.toLowerCase() as 'dine-in' | 'takeaway' | 'delivery',
      // The status from the UI is 'Pending', which needs to be 'pending' for the db.
      status: order.status.toLowerCase() as 'pending' | 'completed' | 'cancelled',
    };
    
    const newOrderFromDb = await addOrder(orderToSave as any);
    
    // Return the original order shape with the new ID and DB-provided creation date
    // to maintain consistency with the frontend types.
    const finalOrder: Order = {
        ...order,
        id: newOrderFromDb.id,
        createdAt: newOrderFromDb.created_at,
        // The status in the UI flow is 'Pending', not 'pending' or 'accepted'.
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
