
"use client";

import React, { createContext, useState, useContext, ReactNode } from 'react';
import type { View } from '@/lib/types';

interface ViewContextType {
    currentView: View;
    setView: (view: View) => void;
}

const ViewContext = createContext<ViewContextType | undefined>(undefined);

export const ViewProvider = ({ children }: { children: ReactNode }) => {
    const [currentView, setCurrentView] = useState<View>('menu');

    const setView = (view: View) => {
        setCurrentView(view);
    };

    return (
        <ViewContext.Provider value={{ currentView, setView }}>
            {children}
        </ViewContext.Provider>
    );
};

export const useView = () => {
    const context = useContext(ViewContext);
    if (context === undefined) {
        throw new Error('useView must be used within a ViewProvider');
    }
    return context;
};
