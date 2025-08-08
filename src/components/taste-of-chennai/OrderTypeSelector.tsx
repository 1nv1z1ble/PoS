import React from 'react';
import { Button } from '@/components/ui/button';
import type { OrderType } from '@/lib/types';
import { ChefHat, ShoppingBag, Truck } from 'lucide-react';

const orderTypes: { id: OrderType, icon: React.ElementType }[] = [
    { id: 'Dine-In', icon: ChefHat },
    { id: 'Takeaway', icon: ShoppingBag },
    { id: 'Delivery', icon: Truck },
];

interface OrderTypeSelectorProps {
    selectedType: OrderType;
    onSelectType: (type: OrderType) => void;
}

export default function OrderTypeSelector({ selectedType, onSelectType }: OrderTypeSelectorProps) {
    return (
        <div className="grid grid-cols-3 gap-2 border-b-4 border-border p-4">
            {orderTypes.map(typeInfo => (
                <Button 
                    key={typeInfo.id} 
                    variant={selectedType === typeInfo.id ? 'default' : 'outline'}
                    onClick={() => onSelectType(typeInfo.id)}
                    className="h-16 flex-col gap-1 text-base font-bold"
                >
                    <typeInfo.icon className="h-6 w-6" />
                    {typeInfo.id}
                </Button>
            ))}
        </div>
    );
}
