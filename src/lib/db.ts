'use server';

import { Pool } from 'pg';
import type { CategoryFromDB, MenuItem } from './types';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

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

const iconMap: { [key: string]: LucideIcon } = {
  'starters': Sparkles,
  'main-course': UtensilsCrossed,
  'tandoor': Flame,
  'seafood': Fish,
  'desserts': CakeSlice,
  'beverages': CupSoda,
  'default': UtensilsCrossed,
};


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
      mi.id, 
      mi.name, 
      mi.price, 
      mi.categoryid,
      img.data as image_data
    FROM 
      menuitems mi
    LEFT JOIN
      image img ON mi.imageid = img.id
  `);

  return res.rows.map(row => {
    let imageSrc = 'https://placehold.co/300x300.png';
    if (row.image_data) {
      const imageBuffer = Buffer.from(row.image_data, 'binary');
      const base64Image = imageBuffer.toString('base64');
      imageSrc = `data:image/jpeg;base64,${base64Image}`;
    }
    
    return {
      id: String(row.id),
      name: row.name,
      price: parseFloat(row.price),
      category: String(row.categoryid),
      isAvailable: true,
      isVegetarian: false,
      image: imageSrc,
      dataAiHint: row.name.toLowerCase(),
    }
  });
}
