'use server';

import { Pool } from 'pg';
import type { Category, MenuItem } from './types';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles } from 'lucide-react';

const iconMap: { [key: string]: React.ElementType } = {
  'starters': Sparkles,
  'main-course': UtensilsCrossed,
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

export async function getCategories(): Promise<Category[]> {
  const pool = getPool();
  const res = await pool.query('SELECT id, name FROM category');
  return res.rows.map(row => ({
    ...row,
    id: String(row.id),
    icon: iconMap[row.name.toLowerCase().replace(' ', '-')] || iconMap.default,
  }));
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const pool = getPool();
  const res = await pool.query(`
    SELECT 
      mi.id, 
      mi.name, 
      mi.price, 
      mi.categoryid, 
      mi.is_available, 
      mi.is_vegetarian,
      img.imagedata
    FROM 
      menuitems mi
    LEFT JOIN 
      image img ON mi.imageid = img.id
  `);

  return res.rows.map(row => ({
    id: String(row.id),
    name: row.name,
    price: parseFloat(row.price),
    category: String(row.categoryid),
    isAvailable: row.is_available,
    isVegetarian: row.is_vegetarian,
    image: row.imagedata ? `data:image/png;base64,${Buffer.from(row.imagedata).toString('base64')}` : 'https://placehold.co/300x200.png',
    dataAiHint: row.name.toLowerCase(),
  }));
}
