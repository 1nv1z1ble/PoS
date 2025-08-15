

"use client";
import React, { useState } from 'react';
import type { CartItem, Order, Table, CategoryFromDB, MenuItem } from '@/lib/types';
import SeatingMapView from './SeatingMapView';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '../ui/button';
import { Plus, Minus, Trash2, CreditCard, Banknote, FileX2, ArrowLeft, ShoppingCart, XCircle, Printer, Pencil } from 'lucide-react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { addTable, updateOrder, updateOrderStatus, updateOrderPaymentMethod } from '@/lib/actions';
import Image from 'next/image';
import { Separator } from '../ui/separator';
import Keypad from './Keypad';
import StripePayment from './StripePayment';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import CategoryList from './CategoryList';
import MenuList from './MenuList';
import { printReceipt } from '@/lib/printer';
import { Textarea } from '../ui/textarea';
import { CartProvider, useCart as useMainCart } from '@/contexts/CartContext';
import { useToast } from '@/hooks/use-toast';

interface AddTableForm {
  tableNumber: string;
  shape: 'square' | 'rectangle' | 'circle';
  seats: string;
}

interface TablesViewProps {
  orders: Order[];
  tables: Table[];
  categories: CategoryFromDB[];
  menuItems: MenuItem[];
  onLayoutChange: () => void;
  onOrderUpdate: () => void;
}

type PaymentStep = 'none' | 'cashPayment' | 'cardPayment';
type OrderDialogView = 'details' | 'menu';

function TablesViewContent({ orders, tables, categories, menuItems, onLayoutChange, onOrderUpdate }: TablesViewProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isOrderDialogOpen, setOrderDialogOpen] = useState(false);
  const [orderDialogView, setOrderDialogView] = useState<OrderDialogView>('details');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [addTableForm, setAddTableForm] = useState<AddTableForm>({
    tableNumber: '',
    shape: 'square',
    seats: '2',
  });
  const { state: cartState, dispatch: cartDispatch } = useMainCart();
  const { toast } = useToast();
  
  const [paymentStep, setPaymentStep] = useState<PaymentStep>('none');
  const [cashGivenString, setCashGivenString] = useState('');

  const handleAddTable = async () => {
    const tableData = {
      tableNumber: parseInt(addTableForm.tableNumber, 10),
      shape: addTableForm.shape,
      seats: parseInt(addTableForm.seats, 10),
    };

    if (isNaN(tableData.tableNumber) || tableData.tableNumber <= 0 || isNaN(tableData.seats)) {
        toast({ title: "Invalid Input", description: "Please enter valid numbers for table and seats.", variant: "destructive" });
        return;
    }
    if (tables.some(t => t.tableNumber === tableData.tableNumber)) {
        toast({ title: "Duplicate Table", description: `Table number ${tableData.tableNumber} already exists.`, variant: "destructive" });
        return;
    }

    const result = await addTable(tableData);
    if(result.success) {
        onLayoutChange();
        setAddDialogOpen(false);
        setAddTableForm({ tableNumber: '', shape: 'square', seats: '2' });
        toast({ title: "Table Added", description: `Table ${tableData.tableNumber} has been added.` });
    } else {
        toast({ title: "Error", description: result.error || "Failed to add table.", variant: "destructive" });
        console.error("Failed to add table", result.error);
    }
  }
  
  const handleTableClick = (tableNumber: number, isOccupied: boolean) => {
      if(isOccupied) {
          const order = orders.find(o => o.tableNumber === tableNumber && o.status !== 'Completed' && o.status !== 'Cancelled' && o.status !== 'Rejected');
          if (order) {
              setSelectedOrder(order);
              cartDispatch({ type: 'LOAD_CART', payload: order });
              setOrderDialogView('details');
              setOrderDialogOpen(true);
          }
      }
  }
  
  const handlePrint = async (order: Order, onlyNewItems = false) => {
    try {
        await printReceipt(order, onlyNewItems);
    } catch (error: any) {
        toast({
            title: 'Printing Failed',
            description: 'Could not connect to the printer. Please check the connection and try again.',
            variant: 'destructive',
        });
    }
}

  const handleOrderDialogClose = () => {
      cartDispatch({ type: 'CLEAR_CART' });
      setSelectedOrder(null);
      setOrderDialogOpen(false);
      setPaymentStep('none');
      setCashGivenString('');
      setOrderDialogView('details');
      setSelectedCategory(null);
  }
  
  const handleUpdateOrder = async () => {
      if (!selectedOrder) return;
      
      const newItems = cartState.items.filter(item => !item.printed);
      
      const updatedOrderData: Order = {
          ...selectedOrder,
          items: cartState.items,
          subtotal: cartState.subtotal,
          total: cartState.total,
          discount: cartState.discountAmount,
      };

      if (newItems.length > 0) {
          const tempOrderForPrinting: Order = { ...updatedOrderData, items: newItems };
           try {
              await handlePrint(tempOrderForPrinting, true);
          } catch (e) {
              // Toast is shown in handlePrint
          }
      }

      const result = await updateOrder(updatedOrderData);

      if(result.success && result.order) {
          onOrderUpdate();
          setOrderDialogView('details');
          setSelectedCategory(null);
          setSelectedOrder(result.order);
          // This is the crucial fix: reload the cart with the fresh data from the server.
          cartDispatch({ type: 'LOAD_CART', payload: result.order });
      } else {
          toast({
            title: "Error",
            description: "Failed to update the order.",
            variant: "destructive",
          });
      }
  }
  
    const handleCompleteOrder = async () => {
        if (!selectedOrder) return;
        const result = await updateOrderStatus(selectedOrder.id, 'Completed');
        if (result.success) {
            onOrderUpdate();
            handleOrderDialogClose();
        }
    };
    
    const handleCancelOrder = async () => {
        if (!selectedOrder) return;
        const result = await updateOrderStatus(selectedOrder.id, 'Rejected');
        if (result.success) {
            onOrderUpdate();
            handleOrderDialogClose();
        } else {
        }
    }

    const handlePaymentUpdate = async (paymentMethod: 'Cash' | 'Card') => {
        if (!selectedOrder) return;
        const result = await updateOrderPaymentMethod(selectedOrder.id, paymentMethod);
        if (result.success) {
            onOrderUpdate();
            setPaymentStep('none');
             if(selectedOrder) {
                setSelectedOrder({...selectedOrder, paymentMethod: paymentMethod});
            }
        }
    }
    
    const cashGiven = parseFloat(cashGivenString) || 0;
  
    const handleKeypadPress = (value: string) => {
      if (value === '.') {
        if (!cashGivenString.includes('.')) {
          setCashGivenString(cashGivenString + '.');
        }
      } else {
        setCashGivenString(cashGivenString + value);
      }
    }
    
    const handleKeypadDelete = () => {
      setCashGivenString(str => str.slice(0, -1));
    }
  
    const handleKeypadClear = () => {
      setCashGivenString('');
    }

    function OrderItemRow({ item }: { item: CartItem }) {
        const [isCommentOpen, setCommentOpen] = useState(false);
        const [comment, setComment] = useState(item.comment || '');

        const handleSaveComment = () => {
            cartDispatch({ type: 'UPDATE_ITEM_COMMENT', payload: { cartItemId: item.cartItemId!, comment }});
            setCommentOpen(false);
        };

        return (
          <li className="flex items-start gap-3 text-sm py-1">
              <Image src={item.image} alt={item.name} width={40} height={40} className="rounded-md" />
              <div className="flex-1">
                  <p className="font-semibold">{item.name}</p>
                   {item.comment && <p className="text-xs text-primary/80 italic mt-1 line-clamp-2">Note: {item.comment}</p>}
              </div>
              <div className="flex items-center gap-1">
                  <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => cartDispatch({ type: 'DECREMENT_QUANTITY', payload: item.cartItemId! })}>
                      <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-5 text-center font-bold">{item.quantity}</span>
                  <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => cartDispatch({ type: 'INCREMENT_QUANTITY', payload: item.cartItemId! })}>
                      <Plus className="h-3 w-3" />
                  </Button>
                   <Dialog open={isCommentOpen} onOpenChange={setCommentOpen}>
                      <DialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-primary">
                              <Pencil className="h-3 w-3" />
                          </Button>
                      </DialogTrigger>
                      <DialogContent>
                          <DialogHeader>
                              <DialogTitle>Add Note for {item.name}</DialogTitle>
                          </DialogHeader>
                          <Textarea 
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              placeholder="e.g., extra spicy, no onions..."
                          />
                          <DialogFooter>
                              <Button variant="ghost" onClick={() => setCommentOpen(false)}>Cancel</Button>
                              <Button onClick={handleSaveComment}>Save Note</Button>
                          </DialogFooter>
                      </DialogContent>
                  </Dialog>
                  <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:bg-destructive/20 hover:text-destructive" onClick={() => cartDispatch({ type: 'REMOVE_ITEM', payload: item.cartItemId! })}>
                      <Trash2 className="h-3 w-3" />
                  </Button>
              </div>
          </li>
        )
      }

  const renderOrderDialogContent = () => {
      if (!selectedOrder) return null;
      
      const changeToGive = cashGiven >= cartState.total ? cashGiven - cartState.total : 0;
      
       if (paymentStep === 'cashPayment') {
        return (
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="col-span-2">
                <DialogHeader>
                    <DialogTitle>Cash Payment for Table #{selectedOrder.tableNumber}</DialogTitle>
                </DialogHeader>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2 rounded-lg p-2 shadow-neumorphic-sm-inset">
                    <Label>Amount Received</Label>
                    <Input 
                        readOnly
                        value={`£${cashGivenString || '0.00'}`}
                        className="text-2xl h-14 text-right font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                </div>
                <div className="text-center bg-transparent p-4 rounded-lg">
                    <p className="text-lg font-medium text-foreground/80">Change to give:</p>
                    <p className="text-4xl font-bold text-primary">£{changeToGive.toFixed(2)}</p>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <Button variant="ghost" onClick={() => setPaymentStep('none')}>Back</Button>
                  <Button 
                        onClick={() => handlePaymentUpdate('Cash')} 
                        disabled={cashGiven < cartState.total}
                        size="lg"
                        className="h-16 text-lg"
                    >
                        Complete Payment
                    </Button>
                </div>
              </div>

              <Keypad
                  onKeyPress={handleKeypadPress}
                  onDelete={handleKeypadDelete}
                  onClear={handleKeypadClear}
                />
            </div>
        )
      }

      if (paymentStep === 'cardPayment') {
        return <StripePayment 
            amount={cartState.total} 
            onSuccess={() => handlePaymentUpdate('Card')}
            onCancel={() => setPaymentStep('none')}
        />
      }

      if (orderDialogView === 'menu') {
        const currentCategoryInfo = categories.find(c => c.id === selectedCategory);
        return (
          <>
            <DialogHeader>
                <div className="flex justify-between items-center">
                    <DialogTitle>Add Items to Order</DialogTitle>
                    <Button variant="outline" onClick={() => {
                        setOrderDialogView('details');
                        setSelectedCategory(null);
                    }}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Order
                    </Button>
                </div>
            </DialogHeader>
             <div className="grid grid-cols-3 gap-4 h-[60vh]">
                <ScrollArea className="col-span-2">
                    <div className="p-1 pr-4">
                      {!selectedCategory ? (
                        <div className="space-y-6">
                            {categories.map(category => (
                                <div key={category.id}>
                                    <h3 className="text-xl font-bold mb-4">{category.name}</h3>
                                    <MenuList 
                                        menuItems={menuItems}
                                        category={category.id}
                                        searchTerm=""
                                    />
                                </div>
                            ))}
                        </div>
                      ) : (
                        <div>
                          <Button
                              onClick={() => setSelectedCategory(null)}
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
                              menuItems={menuItems}
                              category={selectedCategory}
                              searchTerm=""
                          />
                        </div>
                      )}
                    </div>
                </ScrollArea>
                <div className="col-span-1 border-l pl-4 flex flex-col">
                    <h3 className="font-semibold mb-2">Current Items</h3>
                    <ScrollArea className="flex-grow min-h-0">
                        {cartState.items.length === 0 ? (
                           <div className="flex flex-col items-center justify-center text-muted-foreground h-full">
                                <ShoppingCart className="w-10 h-10 mb-2" />
                                <p>No items selected.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                               {cartState.items.map((item) => <OrderItemRow key={item.cartItemId} item={item} />)}
                            </ul>
                        )}
                    </ScrollArea>
                    <div className="mt-4 border-t pt-4">
                         <Button onClick={handleUpdateOrder} className="w-full">Update Order</Button>
                    </div>
                </div>
            </div>
          </>
        )
      }


      return (
        <>
            <DialogHeader>
                <DialogTitle>Order for Table {selectedOrder.tableNumber}</DialogTitle>
                <DialogDescription>
                    Modify items, apply discounts, and process payment.
                </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col">
                     <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold">Current Items</h3>
                      <Button size="sm" onClick={() => setOrderDialogView('menu')}>
                        <Plus className="mr-2 h-4 w-4" /> Add Items
                      </Button>
                    </div>
                    <ScrollArea className="h-64 pr-4">
                        {cartState.items.length === 0 ? (
                           <div className="flex flex-col items-center justify-center text-muted-foreground h-full">
                                <ShoppingCart className="w-10 h-10 mb-2" />
                                <p>This order is empty.</p>
                                <p className="text-sm">Add items to get started.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2 divide-y divide-border/50">
                               {cartState.items.map((item) => <OrderItemRow key={item.cartItemId} item={item} />)}
                            </ul>
                        )}
                    </ScrollArea>
                </div>
                <div className="space-y-4">
                     <h3 className="mb-2 font-semibold">Bill Details</h3>
                     
                    <Separator />
                     <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-medium">£{cartState.subtotal.toFixed(2)}</span>
                        </div>
                        {cartState.discountAmount > 0 && (
                            <div className="flex justify-between text-destructive text-xs">
                                <span>Discount</span>
                                <span className="font-medium">-£{cartState.discountAmount.toFixed(2)}</span>
                            </div>
                        )}
                        <Separator className="my-1" />
                        <div className="flex justify-between text-lg font-bold">
                            <span>Total</span>
                            <span>£{cartState.total.toFixed(2)}</span>
                        </div>
                    </div>
                    
                    {selectedOrder.paymentMethod === 'Not Paid' ? (
                        <div className="space-y-2 pt-4">
                            <h3 className="text-center font-semibold text-destructive">Payment Required</h3>
                            <div className="grid grid-cols-2 gap-2">
                                <Button onClick={() => setPaymentStep('cashPayment')}><Banknote className="mr-2 h-4 w-4" /> Cash</Button>
                                <Button onClick={() => setPaymentStep('cardPayment')}><CreditCard className="mr-2 h-4 w-4" /> Card</Button>
                            </div>
                        </div>
                    ) : (
                         <div className="space-y-2 pt-4 text-center">
                            <p className="font-semibold text-green-600">Paid with {selectedOrder.paymentMethod}</p>
                            <Button className="w-full" onClick={handleCompleteOrder} size="lg">Finalize & Complete Order</Button>
                         </div>
                    )}
                </div>
            </div>
            <DialogFooter className="justify-between sm:justify-between mt-4">
                 <div className="flex gap-2">
                    <Button variant="destructive" onClick={handleCancelOrder}><XCircle className="mr-2 h-4 w-4" /> Cancel Order</Button>
                    <Button variant="outline" onClick={() => handlePrint(selectedOrder, false)}><Printer className="mr-2 h-4 w-4" /> Print Full Receipt</Button>
                </div>
                <DialogClose asChild><Button variant="ghost" onClick={handleOrderDialogClose}>Close</Button></DialogClose>
            </DialogFooter>
        </>
      )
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
                                <Label htmlFor="seats" className="text-right">Seats</Label>
                                <Input id="seats" value={addTableForm.seats} onChange={(e) => setAddTableForm({...addTableForm, seats: e.target.value})} className="col-span-3" type="number" />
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
                onTableClick={handleTableClick}
            />
        </div>
         <Dialog open={isOrderDialogOpen} onOpenChange={(open) => { if (!open) handleOrderDialogClose()}}>
                <DialogContent className={cn(
                    "transition-all duration-300", 
                    paymentStep !== 'none' ? 'max-w-md' : 'max-w-3xl',
                    orderDialogView === 'menu' && '!max-w-5xl'
                )}>
                   {renderOrderDialogContent()}
                </DialogContent>
            </Dialog>
    </div>
  );
}


export default function TablesView(props: TablesViewProps) {
    return (
        <CartProvider>
            <TablesViewContent {...props} />
        </CartProvider>
    )
}
