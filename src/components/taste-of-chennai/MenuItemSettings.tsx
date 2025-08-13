
"use client";
import React, { useState } from 'react';
import type { MenuItem, CategoryFromDB } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, Search } from 'lucide-react';
import { addMenuItem, updateMenuItem, deleteMenuItem, updateStockStatus } from '@/lib/actions';

interface MenuItemSettingsProps {
    menuItems: MenuItem[];
    categories: CategoryFromDB[];
    onDataChange: () => void;
}

type MenuItemForm = Omit<MenuItem, 'id' | 'image' | 'isVegetarian'>;

export default function MenuItemSettings({ menuItems, categories, onDataChange }: MenuItemSettingsProps) {
    const [isFormOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState<MenuItemForm>({
        name: '',
        price: 0,
        category: '',
        isAvailable: true,
        dataAiHint: '',
    });

    const handleOpenForm = (item: MenuItem | null = null) => {
        setEditingItem(item);
        if (item) {
            setFormData({
                name: item.name,
                price: item.price,
                category: item.category,
                isAvailable: item.isAvailable,
                dataAiHint: item.dataAiHint,
            });
        } else {
            setFormData({ name: '', price: 0, category: '', isAvailable: true, dataAiHint: '' });
        }
        setFormOpen(true);
    };

    const handleFormChange = (field: keyof MenuItemForm, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async () => {
        if (editingItem) {
            await updateMenuItem({ ...editingItem, ...formData });
        } else {
            await addMenuItem(formData);
        }
        onDataChange();
        setFormOpen(false);
    };

    const handleDelete = async (id: string) => {
        await deleteMenuItem(id);
        onDataChange();
    };

    const handleStockToggle = async (id: string, isAvailable: boolean) => {
        await updateStockStatus(id, isAvailable);
        onDataChange();
    };

    const filteredMenuItems = menuItems.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="h-full flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Search menu items..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => handleOpenForm(null)}><Plus className="mr-2 h-4 w-4" /> Add Menu Item</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingItem ? 'Edit' : 'Add'} Menu Item</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Name</Label>
                                <Input id="name" value={formData.name} onChange={e => handleFormChange('name', e.target.value)} className="col-span-3" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="price" className="text-right">Price (£)</Label>
                                <Input id="price" type="number" value={formData.price} onChange={e => handleFormChange('price', parseFloat(e.target.value))} className="col-span-3" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="category" className="text-right">Category</Label>
                                <Select value={formData.category} onValueChange={value => handleFormChange('category', value)}>
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                            <Button onClick={handleSubmit}>Save</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
            <ScrollArea className="flex-grow">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Price</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>In Stock</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredMenuItems.map(item => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell>£{item.price.toFixed(2)}</TableCell>
                                <TableCell>{categories.find(c => c.id === item.category)?.name || 'N/A'}</TableCell>
                                <TableCell>
                                    <Switch
                                        checked={item.isAvailable}
                                        onCheckedChange={(checked) => handleStockToggle(item.id, checked)}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" onClick={() => handleOpenForm(item)}>
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </ScrollArea>
        </div>
    );
}
