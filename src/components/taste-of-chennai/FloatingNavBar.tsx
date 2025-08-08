
"use client";

import { useView } from "@/contexts/ViewContext";
import { Button } from "@/components/ui/button";
import { Home, ListOrdered, Utensils, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { View } from "@/lib/types";
import { useCart } from "@/contexts/CartContext";

const navItems: { view: View, label: string, icon: React.ElementType }[] = [
    { view: 'menu', label: 'Menu', icon: Home },
    { view: 'orders', label: 'Orders', icon: ListOrdered },
    { view: 'tables', label: 'Tables', icon: Utensils },
]

export default function FloatingNavBar() {
    const { currentView, setView } = useView();
    const { state: { items }} = useCart();
    
    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
            <div className="relative flex items-center p-2 bg-background/80 backdrop-blur-lg rounded-full shadow-neumorphic-lg border">
                {navItems.map(item => (
                    <Button
                        key={item.view}
                        variant="ghost"
                        className={cn(
                            "flex flex-col h-16 w-16 rounded-full transition-all duration-300 ease-in-out",
                            currentView === item.view ? "bg-primary/10 text-primary" : "text-muted-foreground"
                        )}
                        onClick={() => setView(item.view)}
                    >
                        <item.icon className="h-6 w-6" />
                        <span className="text-xs font-bold">{item.label}</span>
                    </Button>
                ))}

                {items.length > 0 && (
                     <div className="absolute -top-2 -right-2 flex items-center justify-center w-6 h-6 bg-primary rounded-full text-primary-foreground text-xs font-bold animate-pulse">
                        {items.reduce((acc, item) => acc + item.quantity, 0)}
                     </div>
                )}
            </div>
        </div>
    )
}
