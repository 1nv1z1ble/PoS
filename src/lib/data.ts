import type { Category, MenuItem } from '@/lib/types';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles } from 'lucide-react';

export const categories: Category[] = [
  { id: 'starters', name: 'Starters', icon: Sparkles },
  { id: 'main-course', name: 'Main Course', icon: UtensilsCrossed },
  { id: 'tandoor', name: 'Tandoor', icon: Flame },
  { id: 'seafood', name: 'Seafood', icon: Fish },
  { id: 'desserts', name: 'Desserts', icon: CakeSlice },
  { id: 'beverages', name: 'Beverages', icon: CupSoda },
];

export const menuItems: MenuItem[] = [
  // Starters
  { id: '1', name: 'Samosa Chaat', price: 6.99, category: 'starters', image: 'https://placehold.co/300x200.png', dataAiHint: 'samosa chaat', isAvailable: true, isVegetarian: true },
  { id: '2', name: 'Paneer Tikka', price: 8.99, category: 'starters', image: 'https://placehold.co/300x200.png', dataAiHint: 'paneer tikka', isAvailable: true, isVegetarian: true },
  { id: '3', name: 'Gobi 65', price: 7.99, category: 'starters', image: 'https://placehold.co/300x200.png', dataAiHint: 'gobi manchurian', isAvailable: false, isVegetarian: true },
  { id: '4', name: 'Chicken 65', price: 9.99, category: 'starters', image: 'https://placehold.co/300x200.png', dataAiHint: 'chicken fry', isAvailable: true, isVegetarian: false },
  
  // Main Course
  { id: '5', name: 'Chicken Tikka Masala', price: 14.99, category: 'main-course', image: 'https://placehold.co/300x200.png', dataAiHint: 'chicken masala', isAvailable: true, isVegetarian: false },
  { id: '6', name: 'Palak Paneer', price: 12.99, category: 'main-course', image: 'https://placehold.co/300x200.png', dataAiHint: 'palak paneer', isAvailable: true, isVegetarian: true },
  { id: '7', name: 'Mutton Rogan Josh', price: 16.99, category: 'main-course', image: 'https://placehold.co/300x200.png', dataAiHint: 'mutton curry', isAvailable: true, isVegetarian: false },
  { id: '8', name: 'Vegetable Korma', price: 11.99, category: 'main-course', image: 'https://placehold.co/300x200.png', dataAiHint: 'vegetable korma', isAvailable: true, isVegetarian: true },
  { id: '9', name: 'Dal Makhani', price: 10.99, category: 'main-course', image: 'https://placehold.co/300x200.png', dataAiHint: 'dal makhani', isAvailable: false, isVegetarian: true },

  // Tandoor
  { id: '10', name: 'Tandoori Chicken', price: 13.99, category: 'tandoor', image: 'https://placehold.co/300x200.png', dataAiHint: 'tandoori chicken', isAvailable: true, isVegetarian: false },
  { id: '11', name: 'Garlic Naan', price: 3.99, category: 'tandoor', image: 'https://placehold.co/300x200.png', dataAiHint: 'garlic naan', isAvailable: true, isVegetarian: true },
  { id: '12', name: 'Malai Kofta', price: 12.99, category: 'tandoor', image: 'https://placehold.co/300x200.png', dataAiHint: 'malai kofta', isAvailable: true, isVegetarian: true },

  // Seafood
  { id: '13', name: 'Fish Curry', price: 15.99, category: 'seafood', image: 'https://placehold.co/300x200.png', dataAiHint: 'fish curry', isAvailable: true, isVegetarian: false },
  { id: '14', name: 'Prawn Masala', price: 17.99, category: 'seafood', image: 'https://placehold.co/300x200.png', dataAiHint: 'prawn masala', isAvailable: true, isVegetarian: false },

  // Desserts
  { id: '15', name: 'Gulab Jamun', price: 4.99, category: 'desserts', image: 'https://placehold.co/300x200.png', dataAiHint: 'gulab jamun', isAvailable: true, isVegetarian: true },
  { id: '16', name: 'Ras Malai', price: 5.99, category: 'desserts', image: 'https://placehold.co/300x200.png', dataAiHint: 'ras malai', isAvailable: true, isVegetarian: true },

  // Beverages
  { id: '17', name: 'Mango Lassi', price: 4.50, category: 'beverages', image: 'https://placehold.co/300x200.png', dataAiHint: 'mango lassi', isAvailable: true, isVegetarian: true },
  { id: '18', name: 'Masala Chai', price: 2.99, category: 'beverages', image: 'https://placehold.co/300x200.png', dataAiHint: 'masala tea', isAvailable: true, isVegetarian: true },
];
