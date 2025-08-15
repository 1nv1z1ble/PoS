
"use client";

import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import type { Order, Table } from '@/lib/types';
import { cn } from '@/lib/utils';
import { updateTableLayout, updateTable, deleteTable } from '@/lib/actions';
import { Button } from '../ui/button';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Trash2, User, Armchair } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const ItemTypes = {
  TABLE: 'table',
};

const GRID_SIZE = 15; // 20px grid
const MAP_WIDTH_CELLS = 40;
const MAP_HEIGHT_CELLS = 30;

interface DraggableTableProps {
  table: Table;
  order?: Order;
  isEditMode: boolean;
  isSelected: boolean;
  isSelectable: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onUpdate: (table: Table) => void;
  onDelete: (id: string) => void;
  onTableClick: (tableNumber: number, isOccupied: boolean) => void;
}

const DraggableTable: React.FC<DraggableTableProps> = ({ table, order, isEditMode, isSelected, isSelectable, onMove, onUpdate, onDelete, onTableClick }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.TABLE,
    item: { id: table.id, x: table.x, y: table.y, type: ItemTypes.TABLE },
    canDrag: isEditMode,
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }), [table.id, table.x, table.y, isEditMode]);

  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [editableTable, setEditableTable] = useState<Table>(table);
  const { toast } = useToast();

  useEffect(() => {
    setEditableTable(table);
  }, [table]);

  const handleUpdate = async () => {
    onUpdate(editableTable);
    setEditDialogOpen(false);
    toast({ title: "Table Updated", description: `Table ${editableTable.tableNumber} has been saved.` });
  }

  const handleDelete = () => {
    onDelete(table.id);
    setEditDialogOpen(false);
    toast({ title: "Table Deleted", description: `Table ${table.tableNumber} has been removed.`, variant: "destructive" });
  }
  
  const handleClick = () => {
    if (isEditMode) {
        setEditDialogOpen(true);
    } else {
        onTableClick(table.tableNumber, !!order);
    }
  }

  const tableStyle: React.CSSProperties = {
    left: `${table.x * GRID_SIZE}px`,
    top: `${table.y * GRID_SIZE}px`,
    position: 'absolute',
    opacity: isDragging ? 0.5 : 1,
    cursor: isEditMode ? 'move' : 'pointer',
  };

  const isOccupied = !!order;

  return (
    <Dialog open={isEditDialogOpen} onOpenChange={setEditDialogOpen}>
      <DialogTrigger asChild>
        <div
          ref={drag}
          style={tableStyle}
          className={cn(
            "flex flex-col items-center justify-center font-bold text-card-foreground select-none transition-all duration-200 shadow-md",
            table.shape === 'square' && "w-16 h-16 rounded-md",
            table.shape === 'rectangle' && "w-24 h-16 rounded-md",
            table.shape === 'circle' && "w-16 h-16 rounded-full",
            isOccupied ? "bg-red-400" : "bg-green-400",
            isEditMode && "hover:ring-4 hover:ring-blue-400",
            !isEditMode && !isOccupied && isSelectable && "hover:bg-green-500",
            isSelected && !isOccupied && "ring-4 ring-offset-2 ring-primary bg-green-500",
            !isEditMode && isOccupied && !isSelectable && "cursor-not-allowed opacity-50",
          )}
          onClick={handleClick}
        >
            <div className="text-center">
                <p className="text-lg">{table.tableNumber}</p>
                {isOccupied ? (
                    <p className="text-xs font-normal">£{order.total.toFixed(2)}</p>
                ) : (
                    <div className="flex items-center gap-1 text-xs font-normal">
                        <Armchair className="w-3 h-3" />
                        <span>{table.seats}</span>
                    </div>
                )}
            </div>
        </div>
      </DialogTrigger>
      {isEditMode && (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Edit Table {table.tableNumber}</DialogTitle>
                <DialogDescription>
                    Modify the details for this table.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="table-number" className="text-right">Table Number</Label>
                    <Input id="table-number" value={editableTable.tableNumber} onChange={(e) => setEditableTable({...editableTable, tableNumber: parseInt(e.target.value) || 0})} className="col-span-3" type="number" />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="seats" className="text-right">Seats</Label>
                    <Input id="seats" value={editableTable.seats ?? ''} onChange={(e) => setEditableTable({...editableTable, seats: parseInt(e.target.value) || 0})} className="col-span-3" type="number" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="shape" className="text-right">Shape</Label>
                    <Select value={editableTable.shape} onValueChange={(v) => setEditableTable({...editableTable, shape: v as any})}>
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
            <DialogFooter className="justify-between">
                <Button variant="destructive" onClick={handleDelete}><Trash2 className="mr-2 h-4 w-4" /> Delete</Button>
                <div>
                  <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                  <Button onClick={handleUpdate}>Save Changes</Button>
                </div>
            </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
};


interface SeatingMapDropAreaProps {
  children: React.ReactNode;
  onMove: (id: string, x: number, y: number) => void;
}

const SeatingMapDropArea: React.FC<SeatingMapDropAreaProps> = ({ children, onMove }) => {
  const [, drop] = useDrop(() => ({
    accept: ItemTypes.TABLE,
    drop(item: { id: string, x: number, y: number }, monitor) {
      const delta = monitor.getDifferenceFromInitialOffset();
      if (!delta) return;
      
      const newX = Math.round((item.x * GRID_SIZE + delta.x) / GRID_SIZE);
      const newY = Math.round((item.y * GRID_SIZE + delta.y) / GRID_SIZE);
      
      const clampedX = Math.max(0, Math.min(newX, MAP_WIDTH_CELLS - 4));
      const clampedY = Math.max(0, Math.min(newY, MAP_HEIGHT_CELLS - 4));
      
      onMove(item.id, clampedX, clampedY);
      return undefined;
    },
  }), [onMove]);

  const mapStyle: React.CSSProperties = {
    width: `${MAP_WIDTH_CELLS * GRID_SIZE}px`,
    height: `${MAP_HEIGHT_CELLS * GRID_SIZE}px`,
    backgroundImage: `
      linear-gradient(to right, #e0e0e0 1px, transparent 1px),
      linear-gradient(to bottom, #e0e0e0 1px, transparent 1px)
    `,
    backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
  };

  return (
    <div ref={drop} className="relative bg-muted/30 border rounded-lg overflow-auto" style={mapStyle}>
      {children}
    </div>
  );
};

interface SeatingMapViewProps {
  orders: Order[];
  tables: Table[];
  isEditMode: boolean;
  onLayoutChange: () => void;
  onTableSelect?: (tableNumber: number) => void;
  onTableClick?: (tableNumber: number, isOccupied: boolean) => void;
  selectedTableNumber?: number | null;
}

export default function SeatingMapView({ 
    orders, 
    tables: initialTables, 
    isEditMode, 
    onLayoutChange, 
    onTableSelect,
    onTableClick,
    selectedTableNumber
}: SeatingMapViewProps) {
  const [tables, setTables] = useState<Table[]>(initialTables);
  const { toast } = useToast();

  useEffect(() => {
    setTables(initialTables);
  }, [initialTables]);
  
  const handleMoveTable = (id: string, x: number, y: number) => {
    setTables(currentTables =>
      currentTables.map(t => (t.id === id ? { ...t, x, y } : t))
    );
  };
  
  const handleSaveChanges = async () => {
    const tablesToUpdate = tables.map(({id, x, y}) => ({id, x, y}));
    const result = await updateTableLayout(tablesToUpdate);
    if(result.success) {
        onLayoutChange();
        toast({ title: "Layout Saved!", description: "The new table positions have been saved." });
    } else {
        console.error("Failed to save layout:", result.error);
        toast({ title: "Error", description: "Failed to save the table layout.", variant: "destructive" });
    }
  }

  const handleUpdateTable = async (updatedTable: Table) => {
    const result = await updateTable(updatedTable);
    if (result.success) {
        onLayoutChange();
    } else {
        console.error("Failed to update table:", result.error);
        toast({ title: "Error", description: result.error || "Failed to update table.", variant: "destructive" });
    }
  }
  
  const handleDeleteTable = async (id: string) => {
    const result = await deleteTable(id);
    if (result.success) {
        onLayoutChange();
    } else {
        console.error("Failed to delete table:", result.error);
        toast({ title: "Error", description: result.error || "Failed to delete table.", variant: "destructive" });
    }
  }


  const findOrderForTable = (tableNumber: number) => {
    return orders.find(o => o.tableNumber === tableNumber && o.status !== 'Completed' && o.status !== 'Cancelled');
  }
  
  const handleTableClick = (tableNumber: number, isOccupied: boolean) => {
      if (onTableSelect) {
          if (!isOccupied) {
              onTableSelect(tableNumber);
          }
      } else if(onTableClick) {
          onTableClick(tableNumber, isOccupied);
      }
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col h-full w-full items-center justify-center">
        <div className="flex-grow overflow-auto p-1 relative">
            <SeatingMapDropArea onMove={handleMoveTable}>
                {tables.map(table => {
                    const order = findOrderForTable(table.tableNumber);
                    return (
                        <DraggableTable
                            key={table.id}
                            table={table}
                            order={order}
                            isEditMode={isEditMode}
                            onMove={handleMoveTable}
                            onUpdate={handleUpdateTable}
                            onDelete={handleDeleteTable}
                            onTableClick={handleTableClick}
                            isSelected={selectedTableNumber === table.tableNumber}
                            isSelectable={!!onTableSelect}
                        />
                    )
                })}
            </SeatingMapDropArea>
        </div>
        {isEditMode && (
          <div className="p-4 border-t bg-background">
            <Button onClick={handleSaveChanges}>Save Layout</Button>
          </div>
        )}
      </div>
    </DndProvider>
  );
}
