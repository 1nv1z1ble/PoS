
import React from 'react';
import { Button } from '@/components/ui/button';
import { ShoppingCart, CheckCircle, Utensils } from 'lucide-react';

export type CartView = 'current' | 'completed' | 'dine-in';

const viewTypes: { id: CartView, label: string, icon: React.ElementType }[] = [
    { id: 'current', label: 'Ongoing', icon: ShoppingCart },
    { id: 'completed', label: 'Completed', icon: CheckCircle },
    { id: 'dine-in', label: 'Dine-In', icon: Utensils },
];

interface CartViewSelectorProps {
    selectedView: CartView;
    onSelectView: (view: CartView) => void;
}

export default function CartViewSelector({ selectedView, onSelectView }: CartViewSelectorProps) {
    return (
        <div className="grid grid-cols-3 gap-px border-b bg-muted">
            {viewTypes.map(viewInfo => (
                <Button 
                    key={viewInfo.id} 
                    variant={selectedView === viewInfo.id ? 'background' : 'ghost'}
                    onClick={() => onSelectView(viewInfo.id)}
                    className="h-16 flex-col gap-1 text-base font-bold rounded-none"
                    size="lg"
                >
                    <viewInfo.icon className="h-6 w-6" />
                    {viewInfo.label}
                </Button>
            ))}
        </div>
    );
}
