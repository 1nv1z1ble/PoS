
"use client";
import React, { useState } from 'react';
import type { CategoryFromDB } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { addCategory, updateCategory, deleteCategory } from '@/lib/actions';

interface CategorySettingsProps {
    categories: CategoryFromDB[];
    onDataChange: () => void;
}

export default function CategorySettings({ categories, onDataChange }: CategorySettingsProps) {
    const [isFormOpen, setFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<CategoryFromDB | null>(null);
    const [categoryName, setCategoryName] = useState('');

    const handleOpenForm = (category: CategoryFromDB | null = null) => {
        setEditingCategory(category);
        setCategoryName(category ? category.name : '');
        setFormOpen(true);
    };

    const handleSubmit = async () => {
        if (editingCategory) {
            await updateCategory(editingCategory.id, categoryName);
        } else {
            await addCategory(categoryName);
        }
        onDataChange();
        setFormOpen(false);
    };

    const handleDelete = async (id: string) => {
        // You might want to add a confirmation dialog here
        await deleteCategory(id);
        onDataChange();
    };

    return (
        <div className="h-full flex flex-col">
            <div className="flex justify-end mb-4">
                <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => handleOpenForm(null)}><Plus className="mr-2 h-4 w-4" /> Add Category</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingCategory ? 'Edit' : 'Add'} Category</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Name</Label>
                                <Input id="name" value={categoryName} onChange={e => setCategoryName(e.target.value)} className="col-span-3" />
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
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {categories.map(cat => (
                            <TableRow key={cat.id}>
                                <TableCell className="font-medium">{cat.name}</TableCell>
                                <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" onClick={() => handleOpenForm(cat)}>
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)}>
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
