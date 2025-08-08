
import React from 'react';
import { Button } from '@/components/ui/button';
import { Delete } from 'lucide-react';

interface KeypadProps {
  onKeyPress: (value: string) => void;
  onDelete: () => void;
  onClear: () => void;
}

const keypadButtons = [
  '1', '2', '3',
  '4', '5', '6',
  '7', '8', '9',
  '.', '0',
];

export default function Keypad({ onKeyPress, onDelete, onClear }: KeypadProps) {
  return (
    <div className="grid grid-cols-3 grid-rows-5 gap-2">
      {keypadButtons.map((value) => (
        <Button
          key={value}
          variant="outline"
          className="h-14 text-2xl font-bold"
          onClick={() => onKeyPress(value)}
        >
          {value}
        </Button>
      ))}
      <Button
        variant="outline"
        className="h-14"
        onClick={onDelete}
      >
        <Delete className="h-7 w-7" />
      </Button>
      <Button
        variant="destructive"
        className="col-span-3 h-14 text-lg font-bold"
        onClick={onClear}
      >
        Clear
      </Button>
    </div>
  );
}
