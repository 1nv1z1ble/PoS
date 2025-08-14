
"use client";

import React, { createContext, useReducer, useContext, ReactNode } from 'react';
import type { CartItem, MenuItem, Order, OrderType } from '@/lib/types';

export type DiscountType = 'percentage' | 'fixed';

export interface CartState {
  items: CartItem[];
  subtotal: number;
  total: number;
  comment: string;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  deliveryFee: number;
  // This is a temporary property and should not be persisted
  orderType?: OrderType;
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: MenuItem }
  | { type: 'REMOVE_ITEM'; payload: string } // payload is cartItemId
  | { type: 'INCREMENT_QUANTITY'; payload: string } // payload is cartItemId
  | { type: 'DECREMENT_QUANTITY'; payload: string } // payload is cartItemId
  | { type: 'UPDATE_ITEM_COMMENT', payload: { cartItemId: string; comment: string } }
  | { type: 'CLEAR_CART' }
  | { type: 'LOAD_CART'; payload: Order }
  | { type: 'SET_COMMENT'; payload: string }
  | { type: 'SET_DISCOUNT'; payload: { value: number; type: DiscountType } }
  | { type: 'CLEAR_DISCOUNT' }
  | { type: 'SET_DELIVERY_FEE'; payload: number }
  | { type: 'SET_ORDER_TYPE'; payload: OrderType };


const initialState: CartState = {
  items: [],
  subtotal: 0,
  total: 0,
  comment: '',
  discountType: 'fixed',
  discountValue: 0,
  discountAmount: 0,
  deliveryFee: 0,
};

const calculateTotals = (
    items: CartItem[], 
    discountType: DiscountType = 'fixed', 
    discountValue: number = 0,
    deliveryFee: number = 0,
) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = (subtotal * discountValue) / 100;
  } else {
    discountAmount = discountValue;
  }
  
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee;
  return { subtotal, total, discountAmount, deliveryFee };
};

const cartReducer = (state: CartState, action: CartAction): CartState => {
  let newItems: CartItem[] = [];
  switch (action.type) {
    case 'ADD_ITEM': {
      const { payload: menuItem } = action;
      // If item has no comment, try to increment quantity of existing item without comment
      const existingItemIndex = state.items.findIndex(
          (item) => item.id === menuItem.id && !item.comment
      );

      if (existingItemIndex > -1) {
          newItems = state.items.map((item, index) =>
              index === existingItemIndex
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
          );
      } else {
          // Otherwise, add as a new line item
          const newCartItem: CartItem = {
              ...menuItem,
              quantity: 1,
              cartItemId: `cart-item-${Date.now()}-${Math.random()}`,
              comment: '',
          };
          newItems = [...state.items, newCartItem];
      }
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue, state.deliveryFee) };
    }
    case 'REMOVE_ITEM':
      newItems = state.items.filter(item => item.cartItemId !== action.payload);
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue, state.deliveryFee) };
    case 'INCREMENT_QUANTITY':
      newItems = state.items.map(item =>
        item.cartItemId === action.payload ? { ...item, quantity: item.quantity + 1 } : item
      );
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue, state.deliveryFee) };
    case 'DECREMENT_QUANTITY':
      newItems = state.items
        .map(item =>
            item.cartItemId === action.payload ? { ...item, quantity: Math.max(0, item.quantity - 1) } : item
        )
        .filter(item => item.quantity > 0);
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue, state.deliveryFee) };
    case 'UPDATE_ITEM_COMMENT': {
        const { cartItemId, comment } = action.payload;
        // Find the item to update
        const itemToUpdate = state.items.find(item => item.cartItemId === cartItemId);
        if (!itemToUpdate) return state;

        // Check if there is another item of the same type (id) with the same new comment
        const existingTargetItem = state.items.find(item => 
            item.id === itemToUpdate.id && 
            item.comment === comment &&
            item.cartItemId !== cartItemId
        );

        if (existingTargetItem) {
            // Merge with existing item
            newItems = state.items
                .map(item => {
                    if (item.cartItemId === existingTargetItem.cartItemId) {
                        return { ...item, quantity: item.quantity + itemToUpdate.quantity };
                    }
                    return item;
                })
                .filter(item => item.cartItemId !== cartItemId); // Remove the original item
        } else {
            // Just update the comment
            newItems = state.items.map(item =>
                item.cartItemId === cartItemId ? { ...item, comment } : item
            );
        }
        
        return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue, state.deliveryFee) };
    }
    case 'CLEAR_CART':
      return { ...initialState };
    case 'LOAD_CART': {
        const order = action.payload;
        const { mainComment, discount, deliveryFee } = parseOrderComment(order.comment);
        
        const loadedItems = order.items.map(item => ({...item, cartItemId: item.cartItemId || `cart-item-${item.id}-${Math.random()}`}));
        const totals = calculateTotals(loadedItems, 'fixed', discount, deliveryFee);

        return {
            ...state,
            items: loadedItems,
            comment: mainComment,
            discountValue: discount,
            discountType: 'fixed', // Loaded discounts are always fixed
            deliveryFee: deliveryFee,
            ...totals,
        }
    }
    case 'SET_COMMENT':
        return { ...state, comment: action.payload };
    
    case 'SET_DISCOUNT': {
        const { value, type } = action.payload;
        const totals = calculateTotals(state.items, type, value, state.deliveryFee);
        return { ...state, discountValue: value, discountType: type, ...totals };
    }
    case 'CLEAR_DISCOUNT': {
        const totals = calculateTotals(state.items, 'fixed', 0, state.deliveryFee);
        return { ...state, discountValue: 0, discountType: 'fixed', ...totals };
    }
    case 'SET_DELIVERY_FEE': {
        const totals = calculateTotals(state.items, state.discountType, state.discountValue, action.payload);
        return { ...state, ...totals };
    }
    case 'SET_ORDER_TYPE':
        return { ...state, orderType: action.payload };
    default:
      return state;
  }
};

const parseOrderComment = (comment: string | undefined) => {
    const data = {
        mainComment: '',
        discount: 0,
        deliveryFee: 0,
    };
    if (!comment) return data;

    const parts = comment.split('|').map(p => p.trim());
    const commentParts: string[] = [];

    parts.forEach(part => {
        if (part.startsWith('DISCOUNT:')) {
            data.discount = parseFloat(part.replace('DISCOUNT: £', '')) || 0;
        } else if (part.startsWith('DELIVERY:')) {
            data.deliveryFee = parseFloat(part.replace('DELIVERY: £', '')) || 0;
        } else {
            commentParts.push(part);
        }
    });

    data.mainComment = commentParts.join(' | ');
    return data;
}

const CartContext = createContext<{
  state: CartState;
  dispatch: React.Dispatch<CartAction>;
} | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
