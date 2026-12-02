import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { ChatbotWidget } from '../../features/chatbot/components/ChatbotWidget';
import { useAuthStore } from '../../store/useAuthStore';
import { useUserTracker } from '../../hooks/useUserTracker';

export const PublicLayout: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  
  // Strict Separation: Admin & Staff must only operate in /admin
  const roles: string[] = Array.isArray(user?.roles) ? user.roles : [];
  const singleRole = typeof (user as any)?.role === 'string' ? (user as any).role : (user as any)?.role?.name;
  const allRoles = [...roles, singleRole].filter(Boolean).map(r => String(r).toUpperCase());
  const isAdminOrStaff = allRoles.some(r => r.includes('ADMIN') || r.includes('STAFF'));

  // Continuous User Activity & Behavior Tracking Hook (must run unconditionally before early return)
  useUserTracker();

  if (isAuthenticated && isAdminOrStaff) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0b1120] text-slate-100 font-sans antialiased selection:bg-cyan-500/20 selection:text-cyan-200">
      <Header />
      <main className="flex-grow">
        <Outlet />
      </main>
      <Footer />
      {isAuthenticated && <ChatbotWidget />}
    </div>
  );
};
