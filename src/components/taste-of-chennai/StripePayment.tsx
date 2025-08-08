
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Wifi, WifiOff, CheckCircle2, XCircle } from 'lucide-react';

interface StripePaymentProps {
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

type PaymentStatus = 
  | 'idle'
  | 'searching'
  | 'connecting'
  | 'connected'
  | 'waitingForPayment'
  | 'processing'
  | 'success'
  | 'error';

const statusMessages: Record<PaymentStatus, { text: string; icon: React.ElementType }> = {
  idle: { text: "Initializing...", icon: Loader2 },
  searching: { text: "Searching for reader...", icon: Loader2 },
  connecting: { text: "Connecting to reader...", icon: Loader2 },
  connected: { text: "Reader connected. Waiting for customer...", icon: Wifi },
  waitingForPayment: { text: "Waiting for customer to tap card...", icon: Wifi },
  processing: { text: "Processing payment...", icon: Loader2 },
  success: { text: "Payment successful!", icon: CheckCircle2 },
  error: { text: "Payment failed. Please try again.", icon: XCircle },
};

export default function StripePayment({ amount, onSuccess, onCancel }: StripePaymentProps) {
  const [status, setStatus] = useState<PaymentStatus>('idle');

  // This useEffect simulates the entire hardware connection and payment flow.
  // A real implementation would replace this with the Stripe Terminal SDK.
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (status === 'idle') {
      timeoutId = setTimeout(() => setStatus('searching'), 500);
    } else if (status === 'searching') {
      timeoutId = setTimeout(() => setStatus('connecting'), 2000);
    } else if (status === 'connecting') {
      timeoutId = setTimeout(() => setStatus('connected'), 2000);
    } else if (status === 'connected') {
      // In a real scenario, you'd call the SDK to start a payment intent here.
      // We simulate waiting for the customer to tap their card.
      timeoutId = setTimeout(() => setStatus('processing'), 4000);
    } else if (status === 'processing') {
      // Simulate the API call to Stripe to process the payment.
      timeoutId = setTimeout(() => {
        // Randomly succeed or fail for demonstration
        const didSucceed = Math.random() > 0.2;
        setStatus(didSucceed ? 'success' : 'error');
      }, 2000);
    } else if (status === 'success') {
      timeoutId = setTimeout(() => {
        onSuccess();
      }, 1500);
    }

    return () => clearTimeout(timeoutId);
  }, [status, onSuccess]);
  
  const currentStatus = statusMessages[status];
  const Icon = currentStatus.icon;

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
      <Icon className={`h-16 w-16 mb-6 ${status === 'processing' || status === 'searching' || status === 'connecting' ? 'animate-spin' : ''}`} />
      <p className="text-xl font-semibold mb-2">Card Payment</p>
      <p className="text-3xl font-bold mb-6">£{amount.toFixed(2)}</p>
      <p className="text-muted-foreground mb-8">{currentStatus.text}</p>
      
      {(status === 'error' || status === 'connected') && (
         <div className="flex gap-4">
             <Button variant="ghost" onClick={onCancel}>Cancel</Button>
             {status === 'error' && <Button onClick={() => setStatus('idle')}>Retry</Button>}
         </div>
      )}
    </div>
  );
}
