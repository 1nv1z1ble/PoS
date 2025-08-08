'use server';

import type { Order } from '@/lib/types';
import { addOrder } from './db';

export async function createOrder(order: Order) {
  try {
    const newOrder = await addOrder(order);
    return { success: true, order: newOrder };
  } catch (error) {
    console.error('Failed to create order:', error);
    // In a real app, you might want to return a more user-friendly error
    return { success: false, error: 'Failed to save order to the database.' };
  }
}
