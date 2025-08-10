
"use client";
import React, { useState } from 'react';
import type { Order, Table } from '@/lib/types';
import SeatingMapView from './SeatingMapView';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface TablesViewProps {
  orders: Order[];
  tables: Table[];
  onLayoutChange: () => void;
}

export default function TablesView({ orders, tables, onLayoutChange }: TablesViewProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Tables</h1>
            <div className="flex items-center space-x-2">
                <Switch 
                    id="edit-mode" 
                    checked={isEditMode}
                    onCheckedChange={setIsEditMode}
                />
                <Label htmlFor="edit-mode">Edit Layout</Label>
            </div>
        </div>
        <div className="flex-grow">
            <SeatingMapView 
                orders={orders} 
                tables={tables} 
                isEditMode={isEditMode}
                onLayoutChange={onLayoutChange}
            />
        </div>
    </div>
  );
}
