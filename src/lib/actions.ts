

'use server';

import type { Order, OrderStatus, PaymentMethod, Table, MenuItem, CategoryFromDB, CartItem } from '@/lib/types';
import { 
    addOrder as dbAddOrder, 
    addTable as dbAddTable, 
    deleteTable as dbDeleteTable, 
    updateSingleTable as dbUpdateSingleTable, 
    setOrderStatus, 
    updatePaymentMethod, 
    updateTableLayout as dbUpdateTableLayout, 
    updateOrder as dbUpdateOrder,
    deleteOrder as dbDeleteOrder,
    addCategory as dbAddCategory,
    updateCategory as dbUpdateCategory,
    deleteCategory as dbDeleteCategory,
    addMenuItem as dbAddMenuItem,
    updateMenuItem as dbUpdateMenuItem,
    deleteMenuItem as dbDeleteMenuItem,
    updateStockStatus as dbUpdateStockStatus,
} from './db';


export async function createOrder(order: Order) {
  try {
    const itemsWithComments = order.items.filter(item => item.comment);
    const comments = itemsWithComments.map(item => `${item.name}: ${item.comment}`).join('\n');
    
    const orderToSave: Order = {
      ...order,
      status: order.status.toLowerCase() as any,
      paymentMethod: order.paymentMethod,
      comment: [order.comment, comments].filter(Boolean).join('\n'),
    };
    
    const newOrderFromDb = await dbAddOrder(orderToSave);
    
    return { success: true, order: newOrderFromDb };
  } catch (error: any) {
    console.error('Failed to create order:', error);
    return { success: false, error: error.message || 'Failed to save order to the database.' };
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  try {
    const normalizedStatus = status.toLowerCase() as any;
    if (normalizedStatus === 'rejected' || normalizedStatus === 'cancelled') {
      await setOrderStatus(orderId, 'rejected');
    } else {
      await setOrderStatus(orderId, normalizedStatus);
    }
    return { success: true };
  } catch (error: any) {
    console.error(`Failed to update order ${orderId} to ${status}:`, error);
    return { success: false, error: error.message || 'Failed to update order status.' };
  }
}

export async function updateOrderPaymentMethod(orderId: string, paymentMethod: PaymentMethod) {
  try {
    await updatePaymentMethod(orderId, paymentMethod);
    return { success: true };
  } catch (error: any) {
    console.error(`Failed to update payment method for order ${orderId}:`, error);
    return { success: false, error: error.message || 'Failed to update payment method.' };
  }
}

export async function updateTableLayout(tables: Pick<Table, 'id' | 'x' | 'y'>[]) {
    try {
        await dbUpdateTableLayout(tables);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to update table layout:', error);
        return { success: false, error: error.message || 'Failed to update table layout.' };
    }
}

export async function addTable(tableData: Omit<Table, 'id' | 'x' | 'y' | 'seats'>) {
    try {
        const newTable = await dbAddTable(tableData);
        return { success: true, table: newTable };
    } catch (error: any) {
        console.error('Failed to add table:', error);
        return { success: false, error: error.message || 'Failed to add table.' };
    }
}

export async function deleteTable(id: string) {
    try {
        await dbDeleteTable(id);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to delete table:', error);
        return { success: false, error: error.message || 'Failed to delete table.' };
    }
}

export async function updateTable(table: Table) {
    try {
        await dbUpdateSingleTable(table);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to update table:', error);
        return { success: false, error: error.message || 'Failed to update table.' };
    }
}

export async function updateOrder(order: Order) {
    try {
        const itemsWithComments = order.items.filter(item => item.comment);
        const comments = itemsWithComments.map(item => `${item.name}: ${item.comment}`).join('\n');
        
        const updatedOrderData: Order = {
          ...order,
          comment: [order.comment, comments].filter(Boolean).join('\n'),
        };

        const updatedOrder = await dbUpdateOrder(updatedOrderData);
        return { success: true, order: updatedOrder };
    } catch (error: any) {
        console.error('Failed to update order:', error);
        return { success: false, error: error.message || 'Failed to update order.' };
    }
}

export async function deleteOrder(orderId: string) {
    try {
        await dbDeleteOrder(orderId);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to delete order:', error);
        return { success: false, error: error.message || 'Failed to delete order.' };
    }
}


// Category Actions
export async function addCategory(name: string) {
    try {
        const newCategory = await dbAddCategory(name);
        return { success: true, category: newCategory };
    } catch (error: any) {
        console.error('Failed to add category:', error);
        return { success: false, error: error.message || 'Failed to add category.' };
    }
}

export async function updateCategory(id: string, name: string) {
    try {
        const updatedCategory = await dbUpdateCategory(id, name);
        return { success: true, category: updatedCategory };
    } catch (error: any) {
        console.error('Failed to update category:', error);
        return { success: false, error: error.message || 'Failed to update category.' };
    }
}

export async function deleteCategory(id: string) {
    try {
        await dbDeleteCategory(id);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to delete category:', error);
        return { success: false, error: error.message || 'Failed to delete category.' };
    }
}

// Menu Item Actions
export async function addMenuItem(item: Omit<MenuItem, 'id' | 'image' | 'isVegetarian'>) {
    try {
        const newMenuItem = await dbAddMenuItem(item);
        return { success: true, menuItem: newMenuItem };
    } catch (error: any) {
        console.error('Failed to add menu item:', error);
        return { success: false, error: error.message || 'Failed to add menu item.' };
    }
}

export async function updateMenuItem(item: MenuItem) {
    try {
        const updatedMenuItem = await dbUpdateMenuItem(item);
        return { success: true, menuItem: updatedMenuItem };
    } catch (error: any) {
        console.error('Failed to update menu item:', error);
        return { success: false, error: error.message || 'Failed to update menu item.' };
    }
}

export async function deleteMenuItem(id: string) {
    try {
        await dbDeleteMenuItem(id);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to delete menu item:', error);
        return { success: false, error: error.message || 'Failed to delete menu item.' };
    }
}

export async function updateStockStatus(id: string, isAvailable: boolean) {
    try {
        await dbUpdateStockStatus(id, isAvailable);
        return { success: true };
    } catch (error: any) {
        console.error('Failed to update stock status:', error);
        return { success: false, error: error.message || 'Failed to update stock status.' };
    }
}
