

"use client";

import type { Order } from '@/lib/types';

// Basic ESC/POS commands
const ESC = '\x1B';
const GS = '\x1D';

const INIT_PRINTER = ESC + '@';
const ALIGN_LEFT = ESC + 'a' + '\x00';
const ALIGN_CENTER = ESC + 'a' + '\x01';
const ALIGN_RIGHT = ESC + 'a' + '\x02';
const BOLD_ON = ESC + 'E' + '\x01';
const BOLD_OFF = ESC + 'E' + '\x00';
const DBL_HEIGHT_WIDTH_ON = GS + '!' + '\x11';
const DBL_HEIGHT_WIDTH_OFF = GS + '!' + '\x00';
const DBL_HEIGHT_ON = GS + '!' + '\x01'; // Double height only
const DBL_HEIGHT_OFF = GS + '!' + '\x00';
const CUT_PAPER = GS + 'V' + '\x01';
const LINE_FEED = '\n';

function formatLine(left: string, right: string, width = 48): string {
    const spaces = Math.max(0, width - left.length - right.length);
    return left + ' '.repeat(spaces) + right + LINE_FEED;
}

function parseOrderComment(comment: string | undefined) {
    const data = {
        mainComment: '',
        discount: 0,
        deliveryFee: 0,
    };
    if (!comment) return data;

    const parts = comment.split('|').map(p => p.trim());
    const commentParts: string[] = [];

    parts.forEach(part => {
        if (part.startsWith('DISCOUNT:')) {
            data.discount = parseFloat(part.replace('DISCOUNT: £', '')) || 0;
        } else if (part.startsWith('DELIVERY:')) {
            data.deliveryFee = parseFloat(part.replace('DELIVERY: £', '')) || 0;
        } else {
            commentParts.push(part);
        }
    });

    data.mainComment = commentParts.join(' | ');
    return data;
}

function generateReceiptText(order: Order): string {
    let receipt = '';
    
    // Initialize
    receipt += INIT_PRINTER;
    
    // Header
    receipt += ALIGN_CENTER;
    receipt += DBL_HEIGHT_WIDTH_ON;
    receipt += 'Taste of Chennai' + LINE_FEED;
    receipt += DBL_HEIGHT_WIDTH_OFF;
    
    let orderType = order.orderType;
    if (orderType === 'Collection') {
        orderType = 'Takeout';
    } else if (order.orderType === 'Dine-In' && order.tableNumber) {
        orderType = `Dine-In (Table ${order.tableNumber})`
    }
    
    receipt += `Order Type: ${orderType}` + LINE_FEED;
    receipt += new Date(order.createdAt).toLocaleString() + LINE_FEED;
    receipt += '-'.repeat(48) + LINE_FEED;
    
    // Items
    receipt += ALIGN_LEFT;
    receipt += BOLD_ON;
    receipt += formatLine('Item', 'Price');
    receipt += BOLD_OFF;
    
    receipt += DBL_HEIGHT_ON;
    order.items.forEach(item => {
        const itemName = `${item.quantity}x ${item.name}`;
        const itemPrice = `£${(item.price * item.quantity).toFixed(2)}`;
        receipt += formatLine(itemName, itemPrice);
        if (item.comment) {
            receipt += BOLD_ON;
            receipt += `    Note: ${item.comment}${LINE_FEED}`;
            receipt += BOLD_OFF;
        }
        receipt += LINE_FEED; // Add extra space after each item
    });
    receipt += DBL_HEIGHT_OFF;

    receipt += '-'.repeat(48) + LINE_FEED;

    // Order Comments
    const { mainComment, discount, deliveryFee } = parseOrderComment(order.comment);
    if (mainComment) {
        receipt += ALIGN_LEFT;
        receipt += BOLD_ON;
        receipt += 'Order Notes:' + LINE_FEED;
        receipt += BOLD_OFF;
        receipt += mainComment + LINE_FEED;
        receipt += '-'.repeat(48) + LINE_FEED;
    }
    
    // Totals
    receipt += ALIGN_RIGHT;
    receipt += formatLine('Subtotal:', `£${order.subtotal.toFixed(2)}`);
    if (discount > 0) {
        receipt += formatLine('Discount:', `-£${discount.toFixed(2)}`);
    }
     if (deliveryFee > 0) {
        receipt += formatLine('Delivery:', `£${deliveryFee.toFixed(2)}`);
    }
    receipt += BOLD_ON;
    receipt += DBL_HEIGHT_WIDTH_ON;
    receipt += formatLine('Total:', `£${order.total.toFixed(2)}`);
    receipt += DBL_HEIGHT_WIDTH_OFF;
    receipt += BOLD_OFF;
    
    // Footer
    receipt += ALIGN_CENTER;
    receipt += LINE_FEED;
    receipt += 'Thank you!' + LINE_FEED;
    
    // Cut paper
    receipt += LINE_FEED + LINE_FEED + LINE_FEED;
    receipt += CUT_PAPER;

    return receipt;
}

export async function printReceipt(order: Order) {
    if (typeof window === 'undefined' || !('bluetooth' in navigator)) {
        console.error('Web Bluetooth API is not available in this browser.');
        throw new Error('Web Bluetooth API is not available in this browser.');
    }

    try {
        console.log('Requesting Bluetooth device...');
        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: [
                '000018f0-0000-1000-8000-00805f9b34fb', // Serial Port Profile
                'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Another common thermal printer service
                '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Some devices use this
            ],
        });
        console.log('Device selected:', device.name);

        console.log('Connecting to GATT Server...');
        const server = await device.gatt?.connect();
        if (!server) {
            throw new Error('Failed to connect to GATT server.');
        }
        console.log('Connected to GATT Server.');

        console.log('Getting Primary Services...');
        const services = await server.getPrimaryServices();
        if (!services || services.length === 0) {
            server.disconnect();
            throw new Error('No services found on the device.');
        }
        console.log(`Found ${services.length} services.`);

        let writeCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;

        for (const service of services) {
            console.log('Inspecting service:', service.uuid);
            try {
                const characteristics = await service.getCharacteristics();
                const characteristic = characteristics.find(c => c.properties.write || c.properties.writeWithoutResponse);
                
                if (characteristic) {
                    writeCharacteristic = characteristic;
                    console.log('Found writable characteristic:', writeCharacteristic.uuid, 'in service:', service.uuid);
                    break;
                }
            } catch (error) {
                console.warn(`Could not get characteristics for service ${service.uuid}. Skipping.`, error);
            }
        }
        
        if (!writeCharacteristic) {
            server.disconnect();
            throw new Error('Could not find a writable characteristic on any service.');
        }

        const receiptText = generateReceiptText(order);
        const encoder = new TextEncoder();
        const data = encoder.encode(receiptText);

        console.log('Writing data to characteristic...');
        const chunkSize = 100;
        for (let i = 0; i < data.length; i += chunkSize) {
            const chunk = data.slice(i, i + chunkSize);
            await writeCharacteristic.writeValueWithoutResponse(chunk);
            console.log(`Wrote chunk ${Math.floor(i / chunkSize) + 1} of ${Math.ceil(data.length/chunkSize)}`);
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        
        console.log('Print command sent successfully.');
        server.disconnect();
        console.log('Disconnected from device.');
    } catch (error) {
        console.error('Bluetooth printing error:', error);
        throw error;
    }
}
