

export type Category = {
  id: string;
  name: string;
  icon: React.ElementType;
};

export type CategoryFromDB = {
  id: string;
  name: string;
  iconName: string;
}

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  dataAiHint?: string;
};

export type CartItem = {
  id: string; // This is the menu item ID
  cartItemId?: string; // This is the unique ID for the cart item instance
  name:string;
  price: number;
  quantity: number;
  image: string;
  comment?: string;
  printed?: boolean;
};

export type DiscountType = 'percentage' | 'fixed';

export type OrderType = 'Dine-In' | 'Takeaway' | 'Delivery' | 'Collection';

export type PaymentMethod = 'Cash' | 'Card' | 'Not Paid';

export type OrderStatus = 'Pending' | 'Completed' | 'Cancelled' | 'Ready' | 'Accepted' | 'Rejected';

export type Order = {
    id: string;
    displayOrderNumber: number;
    items: CartItem[];
    subtotal: number;
    total: number;
    status: OrderStatus;
    orderType: OrderType;
    createdAt: Date;
    tableNumber?: number;
    discount?: number;
    paymentMethod?: PaymentMethod;
    address?: string;
    deliveryFee?: number;
    customerName?: string;
    customerPhone?: string;
    comment?: string;
}

export type View = 'menu' | 'orders' | 'tables' | 'settings';

export type Table = {
    id: string;
    tableNumber: number;
    x: number;
    y: number;
    shape: string;
    seats?: number; // optional
};
