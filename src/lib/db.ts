'use server';

import { Pool } from 'pg';
import type { Category, CategoryFromDB, MenuItem } from './types';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles } from 'lucide-react';

const iconMap: { [key: string]: React.ElementType } = {
  'starters': Sparkles,
  'main course': UtensilsCrossed,
  'tandoor': Flame,
  'seafood': Fish,
  'desserts': CakeSlice,
  'beverages': CupSoda,
  'default': UtensilsCrossed,
};

let pool: Pool | undefined;

function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return pool;
}

export async function getCategories(): Promise<CategoryFromDB[]> {
  const pool = getPool();
  const res = await pool.query('SELECT id, name FROM category');
  return res.rows.map(row => ({
    id: String(row.id),
    name: row.name,
    iconName: row.name.toLowerCase().replace(' ', '-') || 'default',
  }));
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const pool = getPool();
    const res = await pool.query(`
    SELECT 
      id, 
      name, 
      price, 
      categoryid
    FROM 
      menuitems
  `);

  return res.rows.map(row => ({
    id: String(row.id),
    name: row.name,
    price: parseFloat(row.price),
    category: String(row.categoryid),
    isAvailable: true,
    isVegetarian: false, // Defaulting to false as we don't have this info
    image: `https://placehold.co/300x300.png`,
    dataAiHint: row.name.toLowerCase(),
  }));
}