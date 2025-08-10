
"use client";
import React, { useState } from 'react';
import type { Order, Table } from '@/lib/types';
import SeatingMapView from './SeatingMapView';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '../ui/button';
import { Plus } from 'lucide-react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { addTable } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';

interface AddTableForm {
  tableNumber: string;
  shape: 'square' | 'rectangle' | 'circle';
}

interface TablesViewProps {
  orders: Order[];
  tables: Table[];
  onLayoutChange: () => void;
}

export default function TablesView({ orders, tables, onLayoutChange }: TablesViewProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [addTableForm, setAddTableForm] = useState<AddTableForm>({
    tableNumber: '',
    shape: 'square',
  });
  const { toast } = useToast();

  const handleAddTable = async () => {
    const tableData = {
      tableNumber: parseInt(addTableForm.tableNumber, 10),
      shape: addTableForm.shape,
    };

    if (isNaN(tableData.tableNumber) || tableData.tableNumber <= 0) {
        toast({
            title: "Invalid Table Number",
            description: "Please enter a valid, positive number for the table.",
            variant: "destructive",
        });
        return;
    }
    if (tables.some(t => t.tableNumber === tableData.tableNumber)) {
        toast({
            title: "Duplicate Table Number",
            description: `A table with number ${tableData.tableNumber} already exists.`,
            variant: "destructive",
        });
        return;
    }

    const result = await addTable(tableData);
    if(result.success) {
        onLayoutChange();
        setAddDialogOpen(false);
        setAddTableForm({ tableNumber: '', shape: 'square' });
        toast({
            title: "Table Added!",
            description: `Table ${tableData.tableNumber} has been added to the layout.`,
        });
    } else {
        console.error("Failed to add table", result.error);
        toast({
            title: "Error Adding Table",
            description: result.error || "An unexpected error occurred.",
            variant: "destructive",
        });
    }
  }

  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Tables</h1>
            <div className="flex items-center space-x-4">
                {isEditMode && (
                  <Dialog open={isAddDialogOpen} onOpenChange={setAddDialogOpen}>
                    <DialogTrigger asChild>
                       <Button><Plus className="mr-2 h-4 w-4" /> Add Table</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add New Table</DialogTitle>
                            <DialogDescription>
                                Enter the details for the new table. You can position it later by dragging it.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="table-number" className="text-right">Table Number</Label>
                                <Input id="table-number" value={addTableForm.tableNumber} onChange={(e) => setAddTableForm({...addTableForm, tableNumber: e.target.value})} className="col-span-3" type="number" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="shape" className="text-right">Shape</Label>
                                <Select value={addTableForm.shape} onValueChange={(v) => setAddTableForm({...addTableForm, shape: v as any})}>
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue placeholder="Select a shape" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="square">Square</SelectItem>
                                        <SelectItem value="rectangle">Rectangle</SelectItem>
                                        <SelectItem value="circle">Circle</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                            <Button onClick={handleAddTable}>Add Table</Button>
                        </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
                <div className="flex items-center space-x-2">
                    <Switch 
                        id="edit-mode" 
                        checked={isEditMode}
                        onCheckedChange={setIsEditMode}
                    />
                    <Label htmlFor="edit-mode">Edit Layout</Label>
                </div>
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
