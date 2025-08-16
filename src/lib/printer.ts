
"use client";

import type { Order } from '@/lib/types';
import { BleClient, textToDataView } from '@capacitor-community/bluetooth-le';

const PRINTER_NAME = 'CloudPrint_0832';

// Basic ESC/POS commands
const ESC = '\x1B';
const GS = '\x1D';
const LF = '\x0A';

const INIT_PRINTER = ESC + '@';
const ALIGN_LEFT = ESC + 'a' + '\x00';
const ALIGN_CENTER = ESC + 'a' + '\x01';
const ALIGN_RIGHT = ESC + 'a' + '\x02';
const BOLD_ON = ESC + 'E' + '\x01';
const BOLD_OFF = ESC + 'E' + '\x00';
const DBL_HEIGHT_WIDTH_ON = GS + '!' + '\x11';
const DBL_HEIGHT_WIDTH_OFF = GS + '!' + '\x00';
const CUT_PAPER = GS + 'V' + '\x01';

function formatLine(left: string, right: string, width = 48): string {
    const spaces = Math.max(0, width - left.length - right.length);
    return left + ' '.repeat(spaces) + right + LF;
}

function generateReceiptText(order: Order, onlyNewItems = false): string {
    let receipt = '';
    
    receipt += INIT_PRINTER;
    receipt += ALIGN_CENTER;
    receipt += DBL_HEIGHT_WIDTH_ON;
    receipt += 'Taste of Chennai' + LF;
    receipt += DBL_HEIGHT_WIDTH_OFF;
    
    let orderType = order.orderType;
    if (order.orderType === 'Dine-In' && order.tableNumber) {
        orderType = `Dine-In (Table ${order.tableNumber})`
    }
    
    receipt += `Order Type: ${orderType}` + LF;
    receipt += new Date(order.createdAt).toLocaleString() + LF;

    if(onlyNewItems) {
        receipt += BOLD_ON;
        receipt += '*** NEW ITEMS ***' + LF;
        receipt += BOLD_OFF;
    }

    receipt += '-'.repeat(48) + LF;
    
    receipt += ALIGN_LEFT;
    receipt += BOLD_ON;
    receipt += formatLine('Item', 'Price');
    receipt += BOLD_OFF;
    
    order.items.forEach(item => {
        const itemName = `${item.quantity}x ${item.name}`;
        const itemPrice = `£${(item.price * item.quantity).toFixed(2)}`;
        receipt += formatLine(itemName, itemPrice);
        if (item.comment) {
            receipt += ALIGN_LEFT;
            receipt += `    Note: ${item.comment}${LF}`;
        }
    });

    receipt += '-'.repeat(48) + LF;
    
    if(!onlyNewItems) {
        receipt += ALIGN_RIGHT;
        receipt += formatLine('Subtotal:', `£${order.subtotal.toFixed(2)}`);
        if (order.discount && order.discount > 0) {
            receipt += formatLine('Discount:', `-£${order.discount.toFixed(2)}`);
        }
         if (order.deliveryFee && order.deliveryFee > 0) {
            receipt += formatLine('Delivery:', `£${order.deliveryFee.toFixed(2)}`);
        }
        receipt += BOLD_ON;
        receipt += DBL_HEIGHT_WIDTH_ON;
        receipt += formatLine('Total:', `£${order.total.toFixed(2)}`);
        receipt += DBL_HEIGHT_WIDTH_OFF;
        receipt += BOLD_OFF;
    }
    
    receipt += ALIGN_CENTER;
    receipt += LF;
    receipt += BOLD_ON;
    receipt += `Order #${order.displayOrderNumber}` + LF;
    receipt += BOLD_OFF;

    if(!onlyNewItems) {
        receipt += ALIGN_CENTER;
        receipt += LF;
        receipt += 'Thank you!' + LF;
    }
    
    receipt += LF + LF + LF;
    receipt += CUT_PAPER;

    return receipt;
}

export async function printReceipt(order: Order, onlyNewItems = false) {
    let deviceId = '';
    let serviceUUID = '';
    let characteristicUUID = '';

    try {
        await BleClient.initialize();

        const device = await BleClient.requestDevice({
            name: PRINTER_NAME,
            // You can also add services if you know them, to narrow the search
            // optionalServices: ['e7810a71-73ae-499d-8c15-faa9aef0c3f2'] 
        });

        if (!device.deviceId) {
            throw new Error('Could not find the specified printer.');
        }
        deviceId = device.deviceId;

        await BleClient.connect(deviceId);

        // Discover services and characteristics
        const services = await BleClient.getServices(deviceId);
        for (const service of services) {
            for (const characteristic of service.characteristics) {
                // Find a characteristic that supports write without response
                if (characteristic.properties.writeWithoutResponse) {
                    serviceUUID = service.uuid;
                    characteristicUUID = characteristic.uuid;
                    break;
                }
            }
            if (characteristicUUID) break;
        }

        if (!serviceUUID || !characteristicUUID) {
            throw new Error('Could not find a writable characteristic for the printer.');
        }

        const receiptText = generateReceiptText(order, onlyNewItems);
        
        // Use textToDataView to convert string to ArrayBuffer for Capacitor plugin
        const data = textToDataView(receiptText);
        
        await BleClient.writeWithoutResponse(deviceId, serviceUUID, characteristicUUID, data);

        console.log('Print command sent successfully.');

    } catch (error) {
        console.error('Capacitor Bluetooth printing error:', error);
        throw error;
    } finally {
        if (deviceId) {
            await BleClient.disconnect(deviceId);
            console.log('Disconnected from device.');
        }
    }
}
