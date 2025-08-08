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
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
};

export type OrderType = 'Dine-In' | 'Takeaway' | 'Delivery';
