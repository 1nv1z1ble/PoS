
"use client";

import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import type { Order, Table } from '@/lib/types';
import { cn } from '@/lib/utils';
import { updateTableLayout } from '@/lib/actions';
import { Button } from '../ui/button';

const ItemTypes = {
  TABLE: 'table',
};

const GRID_SIZE = 20; // 20px grid
const MAP_WIDTH_CELLS = 40;
const MAP_HEIGHT_CELLS = 30;

interface DraggableTableProps {
  table: Table;
  order?: Order;
  isEditMode: boolean;
  onMove: (id: string, x: number, y: number) => void;
}

const DraggableTable: React.FC<DraggableTableProps> = ({ table, order, isEditMode, onMove }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.TABLE,
    item: { id: table.id, x: table.x, y: table.y, type: ItemTypes.TABLE },
    canDrag: isEditMode,
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }), [table.id, table.x, table.y, isEditMode]);

  const tableStyle: React.CSSProperties = {
    left: `${table.x * GRID_SIZE}px`,
    top: `${table.y * GRID_SIZE}px`,
    position: 'absolute',
    opacity: isDragging ? 0.5 : 1,
    cursor: isEditMode ? 'move' : 'default',
  };

  const isOccupied = !!order;

  return (
    <div
      ref={drag}
      style={tableStyle}
      className={cn(
        "flex items-center justify-center font-bold text-card-foreground select-none transition-colors",
        table.shape === 'square' && "w-16 h-16 rounded-md",
        table.shape === 'rectangle' && "w-24 h-16 rounded-md",
        table.shape === 'circle' && "w-16 h-16 rounded-full",
        isOccupied ? "bg-red-400" : "bg-green-400",
        isEditMode && "ring-2 ring-offset-2 ring-primary"
      )}
    >
        <div className="text-center">
            <p className="text-lg">{table.tableNumber}</p>
            {isOccupied && <p className="text-xs font-normal">£{order.total.toFixed(2)}</p>}
        </div>
    </div>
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
    <div ref={drop} className="relative bg-muted/30 border rounded-lg" style={mapStyle}>
      {children}
    </div>
  );
};

interface SeatingMapViewProps {
  orders: Order[];
  tables: Table[];
  isEditMode: boolean;
  onLayoutChange: () => void;
}

export default function SeatingMapView({ orders, tables: initialTables, isEditMode, onLayoutChange }: SeatingMapViewProps) {
  const [tables, setTables] = useState<Table[]>(initialTables);

  useEffect(() => {
    setTables(initialTables);
  }, [initialTables]);
  
  const handleMoveTable = (id: string, x: number, y: number) => {
    setTables(currentTables =>
      currentTables.map(t => (t.id === id ? { ...t, x, y } : t))
    );
  };
  
  const handleSaveChanges = async () => {
    const result = await updateTableLayout(tables);
    if(result.success) {
        onLayoutChange();
    } else {
        console.error("Failed to save layout:", result.error);
    }
  }

  const findOrderForTable = (tableNumber: number) => {
    return orders.find(o => o.tableNumber === tableNumber);
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col h-full">
        <div className="flex-grow overflow-auto p-1">
            <SeatingMapDropArea onMove={handleMoveTable}>
                {tables.map(table => (
                    <DraggableTable
                        key={table.id}
                        table={table}
                        order={findOrderForTable(table.tableNumber)}
                        isEditMode={isEditMode}
                        onMove={handleMoveTable}
                    />
                ))}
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
