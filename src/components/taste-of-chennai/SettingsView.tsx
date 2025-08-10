
"use client";
import React from 'react';
import type { CategoryFromDB, MenuItem } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MenuItemSettings from './MenuItemSettings';
import CategorySettings from './CategorySettings';

interface SettingsViewProps {
    categories: CategoryFromDB[];
    menuItems: MenuItem[];
    onDataChange: () => void;
}

export default function SettingsView({ categories, menuItems, onDataChange }: SettingsViewProps) {

  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
      <h1 className="text-3xl font-bold mb-6">Settings</h1>
       <Tabs defaultValue="menu_items" className="flex-grow flex flex-col">
        <TabsList className="mb-4 self-start">
          <TabsTrigger value="menu_items">Menu Items</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>
        <TabsContent value="menu_items" className="flex-grow">
          <MenuItemSettings 
            menuItems={menuItems} 
            categories={categories}
            onDataChange={onDataChange} 
          />
        </TabsContent>
        <TabsContent value="categories" className="flex-grow">
          <CategorySettings 
            categories={categories}
            onDataChange={onDataChange}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
