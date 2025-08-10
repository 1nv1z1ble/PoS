
"use client";

import { useView } from "@/contexts/ViewContext";
import { Button } from "@/components/ui/button";
import { Home, ListOrdered, Utensils, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import type { View } from "@/lib/types";
import { useCart } from "@/contexts/CartContext";

const navItems: { view: View, label: string, icon: React.ElementType }[] = [
    { view: 'menu', label: 'Menu', icon: Home },
    { view: 'orders', label: 'Orders', icon: ListOrdered },
    { view: 'tables', label: 'Tables', icon: Utensils },
    { view: 'settings', label: 'Settings', icon: Settings },
]

interface FloatingNavBarProps {
    isFlashing?: boolean;
}

export default function FloatingNavBar({ isFlashing = false }: FloatingNavBarProps) {
    const { currentView, setView } = useView();
    const { state: { items }} = useCart();
    
    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
            <div className={cn(
                "relative flex items-center p-2 bg-background/80 backdrop-blur-lg rounded-2xl shadow-neumorphic-lg border transition-all duration-300",
                isFlashing && 'animate-flash-red-glow'
            )}>
                {navItems.map(item => (
                    <Button
                        key={item.view}
                        variant="ghost"
                        className={cn(
                            "flex flex-col h-14 w-24 rounded-xl transition-all duration-300 ease-in-out px-4",
                            currentView === item.view ? "bg-primary/10 text-primary" : "text-muted-foreground"
                        )}
                        onClick={() => setView(item.view)}
                    >
                        <item.icon className="h-5 w-5" />
                        <span className="text-xs font-bold">{item.label}</span>
                    </Button>
                ))}

                {items.length > 0 && currentView !== 'settings' && (
                     <div className="absolute -top-2 -right-2 flex items-center justify-center w-6 h-6 bg-primary rounded-full text-primary-foreground text-xs font-bold animate-pulse">
                        {items.reduce((acc, item) => acc + item.quantity, 0)}
                     </div>
                )}
            </div>
        </div>
    )
}
