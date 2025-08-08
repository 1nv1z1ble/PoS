
"use client";

import React, { createContext, useReducer, useContext, ReactNode } from 'react';
import type { CartItem, MenuItem, OrderType } from '@/lib/types';

export type DiscountType = 'percentage' | 'fixed';

export interface CartState {
  items: CartItem[];
  orderType: OrderType;
  subtotal: number;
  total: number;
  comment: string;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: MenuItem }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'INCREMENT_QUANTITY'; payload: string }
  | { type: 'DECREMENT_QUANTITY'; payload: string }
  | { type: 'SET_ORDER_TYPE'; payload: OrderType }
  | { type: 'CLEAR_CART' }
  | { type: 'SET_COMMENT'; payload: string }
  | { type: 'SET_DISCOUNT'; payload: { value: number; type: DiscountType } }
  | { type: 'CLEAR_DISCOUNT' };

const initialState: CartState = {
  items: [],
  orderType: 'Dine-In',
  subtotal: 0,
  total: 0,
  comment: '',
  discountType: 'fixed',
  discountValue: 0,
  discountAmount: 0,
};

const calculateTotals = (items: CartItem[], discountType: DiscountType = 'fixed', discountValue: number = 0) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = (subtotal * discountValue) / 100;
  } else {
    discountAmount = discountValue;
  }
  
  const total = Math.max(0, subtotal - discountAmount);
  return { subtotal, total, discountAmount };
};

const cartReducer = (state: CartState, action: CartAction): CartState => {
  let newItems: CartItem[] = [];
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItem = state.items.find(item => item.id === action.payload.id);
      if (existingItem) {
        newItems = state.items.map(item =>
          item.id === action.payload.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        newItems = [...state.items, { id: action.payload.id, name: action.payload.name, price: action.payload.price, image: action.payload.image, quantity: 1 }];
      }
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue) };
    }
    case 'REMOVE_ITEM':
      newItems = state.items.filter(item => item.id !== action.payload);
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue) };
    case 'INCREMENT_QUANTITY':
      newItems = state.items.map(item =>
        item.id === action.payload ? { ...item, quantity: item.quantity + 1 } : item
      );
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue) };
    case 'DECREMENT_QUANTITY':
      newItems = state.items
        .map(item =>
          item.id === action.payload ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter(item => item.quantity > 0);
      return { ...state, items: newItems, ...calculateTotals(newItems, state.discountType, state.discountValue) };
    case 'SET_ORDER_TYPE':
      return { ...state, orderType: action.payload };
    case 'CLEAR_CART':
      return { ...initialState, orderType: state.orderType }; // Keep order type
    case 'SET_COMMENT':
        return { ...state, comment: action.payload };
    case 'SET_DISCOUNT': {
        const { value, type } = action.payload;
        const totals = calculateTotals(state.items, type, value);
        return { ...state, discountValue: value, discountType: type, ...totals };
    }
    case 'CLEAR_DISCOUNT': {
        const totals = calculateTotals(state.items, 'fixed', 0);
        return { ...state, discountValue: 0, discountType: 'fixed', ...totals };
    }
    default:
      return state;
  }
};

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
