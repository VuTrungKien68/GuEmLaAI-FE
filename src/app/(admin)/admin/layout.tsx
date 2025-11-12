import React from 'react';
import Header from '../../components/shared/Header';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-screen bg-base-100">
      <Header />
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}