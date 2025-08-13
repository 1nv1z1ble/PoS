
"use client";

import type { CartState } from '@/contexts/CartContext';

// Basic ESC/POS commands
const ESC = '\x1B';
const GS = '\x1D';
const NUL = '\x00';

const INIT_PRINTER = ESC + '@';
const ALIGN_LEFT = ESC + 'a' + '\x00';
const ALIGN_CENTER = ESC + 'a' + '\x01';
const ALIGN_RIGHT = ESC + 'a' + '\x02';
const BOLD_ON = ESC + 'E' + '\x01';
const BOLD_OFF = ESC + 'E' + '\x00';
const DBL_HEIGHT_WIDTH_ON = GS + '!' + '\x11';
const DBL_HEIGHT_WIDTH_OFF = GS + '!' + '\x00';
const CUT_PAPER = GS + 'V' + '\x41' + NUL;
const LINE_FEED = '\n';

function formatLine(left: string, right: string, width = 48): string {
    const spaces = Math.max(0, width - left.length - right.length);
    return left + ' '.repeat(spaces) + right + LINE_FEED;
}

function generateReceiptText(state: CartState): string {
    let receipt = '';
    receipt += INIT_PRINTER;
    receipt += ALIGN_CENTER;
    receipt += DBL_HEIGHT_WIDTH_ON;
    receipt += 'Taste of Chennai' + LINE_FEED;
    receipt += DBL_HEIGHT_WIDTH_OFF;
    receipt += `Order Type: ${state.orderType}` + LINE_FEED;
    receipt += new Date().toLocaleString() + LINE_FEED;
    receipt += '-'.repeat(48) + LINE_FEED;
    
    receipt += ALIGN_LEFT;
    receipt += BOLD_ON;
    receipt += formatLine('Item', 'Price');
    receipt += BOLD_OFF;
    
    state.items.forEach(item => {
        const itemName = `${item.quantity}x ${item.name}`;
        const itemPrice = `£${(item.price * item.quantity).toFixed(2)}`;
        receipt += formatLine(itemName, itemPrice);
    });
    
    receipt += '-'.repeat(48) + LINE_FEED;
    
    receipt += ALIGN_RIGHT;
    receipt += BOLD_ON;
    receipt += formatLine('Subtotal:', `£${state.subtotal.toFixed(2)}`);
    receipt += DBL_HEIGHT_WIDTH_ON;
    receipt += formatLine('Total:', `£${state.total.toFixed(2)}`);
    receipt += DBL_HEIGHT_WIDTH_OFF;
    receipt += BOLD_OFF;
    
    receipt += ALIGN_CENTER;
    receipt += LINE_FEED + LINE_FEED;
    receipt += 'Thank you for your order!' + LINE_FEED;
    receipt += 'Please come again.' + LINE_FEED;
    receipt += LINE_FEED + LINE_FEED + LINE_FEED;
    receipt += CUT_PAPER;

    return receipt;
}

export async function printReceipt(state: CartState) {
    if (typeof window === 'undefined' || !('bluetooth' in navigator)) {
        throw new Error('Web Bluetooth API is not available in this browser.');
    }

    try {
        console.log('Requesting Bluetooth device...');
        const device = await navigator.bluetooth.requestDevice({
            filters: [
                // Add filters for common thermal printer names if known
                // { namePrefix: 'Sunmi' },
                // { namePrefix: 'NT-' },
            ],
            // Request access to common thermal printer services.
            // This is the key change to find the correct service.
            optionalServices: [
                '000018f0-0000-1000-8000-00805f9b34fb', // Serial Port Profile
                'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Another common thermal printer service
                '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Some devices use this
            ],
            acceptAllDevices: true,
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

        // Iterate over all services to find a writable characteristic
        for (const service of services) {
            console.log('Inspecting service:', service.uuid);
            const characteristics = await service.getCharacteristics();
            const characteristic = characteristics.find(c => c.properties.write || c.properties.writeWithoutResponse);
            
            if (characteristic) {
                writeCharacteristic = characteristic;
                console.log('Found writable characteristic:', writeCharacteristic.uuid, 'in service:', service.uuid);
                break; // Stop once we find the first writable characteristic
            }
        }
        
        if (!writeCharacteristic) {
            server.disconnect();
            throw new Error('Could not find a writable characteristic on any service.');
        }

        const receiptText = generateReceiptText(state);
        const encoder = new TextEncoder();
        const data = encoder.encode(receiptText);

        console.log('Writing data to characteristic...');
        // Writing data in chunks to avoid size limits
        const chunkSize = 100; // 100 bytes per chunk
        for (let i = 0; i < data.length; i += chunkSize) {
            const chunk = data.slice(i, i + chunkSize);
            await writeCharacteristic.writeValueWithoutResponse(chunk);
            console.log(`Wrote chunk ${i / chunkSize + 1}`);
            // A small delay might be needed for some printers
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
