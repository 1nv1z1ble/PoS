
'use server';

import { Pool } from 'pg';
import type { CartItem, CategoryFromDB, MenuItem, Order, OrderStatus, PaymentMethod, Table } from './types';
import { UtensilsCrossed, CupSoda, CakeSlice, Flame, Fish, Sparkles, Package } from 'lucide-react';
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
  const res = await pool.query('SELECT id, name FROM category ORDER BY name');
  return res.rows.map(row => ({
    id: String(row.id),
    name: row.name,
    iconName: row.name.toLowerCase().replace(' ', '-') || 'default',
  }));
}

export async function addCategory(name: string): Promise<CategoryFromDB> {
    const pool = getPool();
    const res = await pool.query('INSERT INTO category (name) VALUES ($1) RETURNING id, name', [name]);
    const row = res.rows[0];
    return {
        id: String(row.id),
        name: row.name,
        iconName: row.name.toLowerCase().replace(' ', '-') || 'default',
    };
}

export async function updateCategory(id: string, name: string): Promise<CategoryFromDB> {
    const pool = getPool();
    const res = await pool.query('UPDATE category SET name = $1 WHERE id = $2 RETURNING id, name', [name, id]);
    const row = res.rows[0];
    return {
        id: String(row.id),
        name: row.name,
        iconName: row.name.toLowerCase().replace(' ', '-') || 'default',
    };
}

export async function deleteCategory(id: string): Promise<void> {
    const pool = getPool();
    await pool.query('DELETE FROM category WHERE id = $1', [id]);
}


export async function getMenuItems(): Promise<MenuItem[]> {
  const pool = getPool();
    const res = await pool.query(`
    SELECT 
      mi.id, 
      mi.name, 
      mi.price, 
      mi.categoryid,
      mi.stockstatus,
      img.data as image_data
    FROM 
      menuitems mi
    LEFT JOIN
      image img ON mi.imageid = img.id
    ORDER BY mi.name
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
      isAvailable: row.stockstatus === 'in_stock',
      isVegetarian: false, 
      image: imageSrc,
      dataAiHint: row.name.toLowerCase(),
    }
  });
}

export async function addMenuItem(item: Omit<MenuItem, 'id' | 'image' | 'isVegetarian'>): Promise<MenuItem> {
    const pool = getPool();
    const query = `
        INSERT INTO menuitems (name, price, categoryid, stockstatus)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, price, categoryid, stockstatus;
    `;
    const stockStatus = item.isAvailable ? 'in_stock' : 'out_of_stock';
    const res = await pool.query(query, [item.name, item.price, item.category, stockStatus]);
    const row = res.rows[0];
    return {
        id: String(row.id),
        name: row.name,
        price: parseFloat(row.price),
        category: String(row.categoryid),
        isAvailable: row.stockstatus === 'in_stock',
        isVegetarian: false,
        image: 'https://placehold.co/300x300.png',
        dataAiHint: item.dataAiHint,
    };
}


export async function updateMenuItem(item: MenuItem): Promise<MenuItem> {
    const pool = getPool();
    const query = `
        UPDATE menuitems
        SET name = $1, price = $2, categoryid = $3, stockstatus = $4
        WHERE id = $5
        RETURNING id, name, price, categoryid, stockstatus;
    `;
    const stockStatus = item.isAvailable ? 'in_stock' : 'out_of_stock';
    const res = await pool.query(query, [item.name, item.price, item.category, stockStatus, item.id]);
    const row = res.rows[0];
    return {
        ...item,
        id: String(row.id),
        name: row.name,
        price: parseFloat(row.price),
        category: String(row.categoryid),
        isAvailable: row.stockstatus === 'in_stock',
    };
}

export async function deleteMenuItem(id: string): Promise<void> {
    const pool = getPool();
    await pool.query('DELETE FROM menuitems WHERE id = $1', [id]);
}

export async function updateStockStatus(id: string, isAvailable: boolean): Promise<void> {
    const pool = getPool();
    const stockStatus = isAvailable ? 'in_stock' : 'out_of_stock';
    await pool.query('UPDATE menuitems SET stockstatus = $1 WHERE id = $2', [stockStatus, id]);
}


export async function getOrders(): Promise<Order[]> {
  const pool = getPool();
  const query = `
      SELECT
          o.id AS order_id,
          o.display_order_number,
          o.status,
          o.total,
          o.method AS order_type,
          o.payment,
          o.createdat,
          o.address,
          o.table_number,
          c.name AS customer_name,
          c.phone AS customer_phone,
          json_agg(json_build_object(
              'id', mi.id,
              'cartItemId', oi.id,
              'name', mi.name,
              'price', mi.price,
              'quantity', oi.quantity,
              'comment', oi.comments,
              'printed', oi.printed,
              'image', (SELECT 'data:image/jpeg;base64,' || encode(img.data, 'base64') FROM image img WHERE img.id = mi.imageid)
          )) AS items
      FROM orders o
      JOIN orderitems oi ON o.id = oi.orderid
      JOIN menuitems mi ON oi.menuitemid = mi.id
      LEFT JOIN customer c ON o.customerid = c.id
      GROUP BY o.id, c.id
      ORDER BY o.createdat DESC;
  `;
  const { rows } = await pool.query(query);

  return rows.map(row => {
    const orderTypeString = (row.order_type || 'dine_in');
    const orderTypeMap: { [key: string]: Order['orderType'] } = {
        'dine_in': 'Dine-In',
        'takeaway': 'Collection',
        'delivery': 'Delivery',
        'collection': 'Collection'
    };
    const orderType = orderTypeMap[orderTypeString] || 'Dine-In';
    
    const paymentMethodString = row.payment || 'Not Paid';
    const paymentMethod = paymentMethodString.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') as PaymentMethod;

    const status = (row.status.charAt(0).toUpperCase() + row.status.slice(1)) as OrderStatus;
    
    return {
      id: row.order_id,
      displayOrderNumber: row.display_order_number,
      items: row.items.map((item: any) => ({ ...item, id: String(item.id), price: parseFloat(item.price), cartItemId: String(item.cartitemid), comment: item.comment || '', printed: !!item.printed })),
      subtotal: row.items.reduce((acc: number, item: any) => acc + (parseFloat(item.price) * item.quantity), 0),
      total: parseFloat(row.total),
      status: status,
      orderType: orderType,
      paymentMethod: paymentMethod,
      createdAt: new Date(row.createdat),
      address: row.address,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      tableNumber: row.table_number,
    };
  });
}

async function getOrderById(orderId: string): Promise<Order> {
    const pool = getPool();
    const query = `
        SELECT
            o.id AS order_id,
            o.display_order_number,
            o.status,
            o.total,
            o.method AS order_type,
            o.payment,
            o.createdat,
            o.address,
            o.table_number,
            c.name AS customer_name,
            c.phone AS customer_phone,
            json_agg(json_build_object(
                'id', mi.id,
                'cartItemId', oi.id,
                'name', mi.name,
                'price', mi.price,
                'quantity', oi.quantity,
                'comment', oi.comments,
                'printed', oi.printed,
                'image', (SELECT 'data:image/jpeg;base64,' || encode(img.data, 'base64') FROM image img WHERE img.id = mi.imageid)
            )) AS items
        FROM orders o
        JOIN orderitems oi ON o.id = oi.orderid
        JOIN menuitems mi ON oi.menuitemid = mi.id
        LEFT JOIN customer c ON o.customerid = c.id
        WHERE o.id = $1
        GROUP BY o.id, c.id;
    `;
    const { rows } = await pool.query(query, [orderId]);
    if (rows.length === 0) {
        throw new Error('Order not found');
    }
    const row = rows[0];
     const orderTypeString = (row.order_type || 'dine_in');
    const orderTypeMap: { [key: string]: Order['orderType'] } = {
        'dine_in': 'Dine-In',
        'takeaway': 'Collection',
        'delivery': 'Delivery',
        'collection': 'Collection'
    };
    const orderType = orderTypeMap[orderTypeString] || 'Dine-In';

    const paymentMethodString = row.payment || 'Not Paid';
    const paymentMethod = paymentMethodString.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') as PaymentMethod;
    const status = (row.status.charAt(0).toUpperCase() + row.status.slice(1)) as OrderStatus;

    const subtotal = row.items.reduce((acc: number, item: any) => acc + (parseFloat(item.price) * item.quantity), 0);
    
    return {
      id: row.order_id,
      displayOrderNumber: row.display_order_number,
      items: row.items.map((item: any) => ({ ...item, id: String(item.id), price: parseFloat(item.price), cartItemId: String(item.cartitemid), comment: item.comment || '', printed: !!item.printed })),
      subtotal: subtotal,
      total: parseFloat(row.total),
      status: status,
      orderType: orderType,
      paymentMethod: paymentMethod,
      createdAt: new Date(row.createdat),
      address: row.address,
      tableNumber: row.table_number,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
    };
}


export async function addOrder(order: Order) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    
    let customerId = null;
    if (order.customerPhone) {
        const customerRes = await client.query('SELECT id FROM customer WHERE phone = $1', [order.customerPhone]);
        if (customerRes.rows.length > 0) {
            customerId = customerRes.rows[0].id;
        } else {
            const newCustomerRes = await client.query(
                'INSERT INTO customer (name, phone) VALUES ($1, $2) RETURNING id',
                [order.customerName, order.customerPhone]
            );
            customerId = newCustomerRes.rows[0].id;
        }
    }
    
    let dbOrderType = order.orderType;
    if (dbOrderType === 'Collection') {
        dbOrderType = 'takeaway' as any;
    } else {
        dbOrderType = dbOrderType.toLowerCase().replace('-', '_') as any;
    }

    const orderInsertQuery = `
      INSERT INTO orders (restaurantid, status, total, method, address, customerid, payment, table_number, discount)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id;
    `;
    const orderValues = [
      '8ec973d5-3f7a-43c1-82a6-a7b22241b61a', // restaurantid
      order.status.toLowerCase(),
      order.total,
      dbOrderType,
      order.orderType === 'Delivery' ? order.address : null,
      customerId,
      order.paymentMethod,
      order.tableNumber,
      order.discount
    ];
    const orderResult = await client.query(orderInsertQuery, orderValues);
    const newOrderId = orderResult.rows[0].id;

    const itemInsertQuery = `
      INSERT INTO orderitems (orderid, menuitemid, quantity, comments, printed)
      VALUES ($1, $2, $3, $4, $5);
    `;
    for (const item of order.items) {
      const itemValues = [newOrderId, item.id, item.quantity, item.comment, true]; // Mark as printed on creation
      await client.query(itemInsertQuery, itemValues);
    }
    
    await client.query('COMMIT');

    const createdOrder = await getOrderById(newOrderId);
    
    return createdOrder;


  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function setOrderStatus(orderId: string, status: 'pending' | 'completed' | 'cancelled' | 'ready' | 'accepted' | 'rejected') {
    const pool = getPool();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // First, get the order's type
        const orderInfoRes = await client.query('SELECT method FROM orders WHERE id = $1', [orderId]);
        if (orderInfoRes.rows.length === 0) {
            throw new Error('Order not found');
        }
        const orderMethod = orderInfoRes.rows[0].method;

        let query = 'UPDATE orders SET status = $1';
        const queryParams: (string | null | number)[] = [status];

        // If it's a collection order being accepted, also update the payment method
        if (status === 'accepted' && orderMethod === 'takeaway') {
            query += ', payment = $2';
            queryParams.push('Card');
        }

        // If an order is cancelled or rejected, free up the table
        if (status === 'rejected' || status === 'cancelled') {
            query += `, table_number = NULL`;
        }

        query += ` WHERE id = $${queryParams.length + 1}`;
        queryParams.push(orderId);

        await client.query(query, queryParams);
        
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
}


export async function updatePaymentMethod(orderId: string, paymentMethod: PaymentMethod) {
    const pool = getPool();
    const query = `UPDATE orders SET payment = $1 WHERE id = $2`;
    await pool.query(query, [paymentMethod, orderId]);
}
    
export async function getTables(): Promise<Table[]> {
    const pool = getPool();
    const res = await pool.query('SELECT id, table_number, x, y, shape, seats FROM tables ORDER BY table_number');
    return res.rows.map(row => ({
        id: String(row.id),
        tableNumber: row.table_number,
        x: row.x,
        y: row.y,
        shape: row.shape,
        seats: row.seats || 2
    }));
}

export async function addTable(table: Omit<Table, 'id' | 'x' | 'y'>): Promise<Table> {
    const pool = getPool();
    const query = `
        INSERT INTO tables (table_number, shape, seats, x, y, restaurantid)
        VALUES ($1, $2, $3, 0, 0, '8ec973d5-3f7a-43c1-82a6-a7b22241b61a')
        RETURNING id, table_number, x, y, shape, seats;
    `;
    const res = await pool.query(query, [table.tableNumber, table.shape, table.seats]);
    return {
        id: String(res.rows[0].id),
        tableNumber: res.rows[0].table_number,
        x: res.rows[0].x,
        y: res.rows[0].y,
        shape: res.rows[0].shape,
        seats: res.rows[0].seats
    };
}

export async function deleteTable(id: string) {
    const pool = getPool();
    await pool.query('DELETE FROM tables WHERE id = $1', [id]);
}


export async function updateSingleTable(table: Table) {
    const pool = getPool();
    const query = `
        UPDATE tables 
        SET table_number = $1, shape = $2, x = $3, y = $4, seats = $5
        WHERE id = $6;
    `;
    await pool.query(query, [table.tableNumber, table.shape, table.x, table.y, table.seats, table.id]);
}

export async function updateTableLayout(tables: Pick<Table, 'id' | 'x' | 'y'>[]) {
    const pool = getPool();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const table of tables) {
            const query = `
                UPDATE tables SET x = $1, y = $2 WHERE id = $3;
            `;
            await client.query(query, [table.x, table.y, table.id]);
        }
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
}

export async function updateOrder(order: Order): Promise<Order> {
    const pool = getPool();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orderUpdateQuery = `
            UPDATE orders
            SET total = $1, discount = $2
            WHERE id = $3;
        `;
        await client.query(orderUpdateQuery, [order.total, order.discount, order.id]);
        
        await client.query('DELETE FROM orderitems WHERE orderid = $1', [order.id]);
        
        const itemInsertQuery = `
            INSERT INTO orderitems (orderid, menuitemid, quantity, comments, printed)
            VALUES ($1, $2, $3, $4, $5);
        `;
        for (const item of order.items) {
            // Mark all items as printed when updating the order.
            await client.query(itemInsertQuery, [order.id, item.id, item.quantity, item.comment, true]);
        }
        
        await client.query('COMMIT');

        const updatedOrder = await getOrderById(order.id);
        return updatedOrder;

    } catch(e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
}

export async function deleteOrder(orderId: string): Promise<void> {
    const pool = getPool();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM orderitems WHERE orderid = $1', [orderId]);
        await client.query('DELETE FROM orders WHERE id = $1', [orderId]);
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
}

    
