
"use client";

import { useState } from "react";
import Header from "@/components/taste-of-chennai/Header";
import CategoryList from "@/components/taste-of-chennai/CategoryList";
import MenuList from "@/components/taste-of-chennai/MenuList";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import type { CategoryFromDB, MenuItem, Order } from "@/lib/types";
import Cart from "./Cart";

interface MenuViewProps {
    categories: CategoryFromDB[];
    menuItems: MenuItem[];
    onOrderPlaced: () => void;
    dineInOrders: Order[];
}

export default function MenuView({ categories, menuItems, onOrderPlaced, dineInOrders }: MenuViewProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    const handleCategorySelect = (categoryId: string) => {
        setSelectedCategory(categoryId);
    };

    const handleBackToCategories = () => {
        setSelectedCategory(null);
    };

    const currentCategoryInfo = categories.find(c => c.id === selectedCategory);

    const filteredMenuItems = menuItems.filter(item => {
        const matchesSearch = searchTerm.trim() === '' || item.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesSearch;
    });

    return (
        <div className="flex h-full">
            <main className="flex-1 flex flex-col overflow-hidden">
                <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
                <div className="flex-1 overflow-y-auto p-6">
                    {!selectedCategory ? (
                        <CategoryList
                            categories={categories}
                            onCategorySelect={handleCategorySelect}
                        />
                    ) : (
                        <div>
                            <Button
                                onClick={handleBackToCategories}
                                variant="ghost"
                                className="mb-4"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Categories
                            </Button>
                            <h2 className="mb-6 font-headline text-3xl font-bold">
                                {currentCategoryInfo?.name}
                            </h2>
                            <MenuList
                                menuItems={filteredMenuItems}
                                category={selectedCategory}
                                searchTerm={searchTerm}
                            />
                        </div>
                    )}
                </div>
            </main>
            <aside className="w-[380px] shrink-0 bg-background xl:w-[420px]">
                <Cart onOrderPlaced={onOrderPlaced} dineInOrders={dineInOrders} />
            </aside>
        </div>
    );
}
