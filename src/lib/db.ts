
'use server';

import { Pool } from 'pg';
import type { CategoryFromDB, MenuItem, Order } from './types';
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

export async function addOrder(order: Order) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Insert into orders table
    const orderInsertQuery = `
      INSERT INTO orders (restaurantid, status, total, specialinstructions, method, address)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, created_at;
    `;
    const orderValues = [
      '8ec973d5-3f7a-43c1-82a6-a7b22241b61a', // restaurantid
      order.status,
      order.total,
      order.comment,
      order.orderType,
      order.orderType === 'delivery' ? order.address : null
    ];
    const orderResult = await client.query(orderInsertQuery, orderValues);
    const newOrderId = orderResult.rows[0].id;

    // Insert into order_items table
    const itemInsertQuery = `
      INSERT INTO order_items (orderid, menuitemid, quantity, price)
      VALUES ($1, $2, $3, $4);
    `;
    for (const item of order.items) {
      const itemValues = [newOrderId, item.id, item.quantity, item.price];
      await client.query(itemInsertQuery, itemValues);
    }
    
    await client.query('COMMIT');

    const createdOrder = {
        ...order,
        id: newOrderId,
        createdAt: orderResult.rows[0].created_at,
    };
    
    return createdOrder;


  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
