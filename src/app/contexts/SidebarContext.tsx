"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface SidebarContextType {
  isMinimized: boolean;
  setIsMinimized: (value: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isMinimized, setIsMinimizedState] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // Only read from localStorage after component mounts (client-side only)
    const savedState = localStorage.getItem('sidebarMinimized');
    if (savedState !== null) {
      setIsMinimizedState(savedState === 'true');
    }
    setIsMounted(true);
  }, []);

  const setIsMinimized = (value: boolean) => {
    setIsMinimizedState(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebarMinimized', String(value));
    }
  };

  return (
    <SidebarContext.Provider value={{ isMinimized, setIsMinimized }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}
