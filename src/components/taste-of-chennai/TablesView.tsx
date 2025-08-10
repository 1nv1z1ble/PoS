
import React from 'react';
import type { Order } from '@/lib/types';
import DineInOrdersView from './DineInOrdersView';

interface TablesViewProps {
  orders: Order[];
}

export default function TablesView({ orders }: TablesViewProps) {
  return (
      <DineInOrdersView orders={orders} />
  );
}

    