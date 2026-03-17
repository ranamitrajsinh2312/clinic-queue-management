"use client";

import React, { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, LogOut, User as UserIcon } from 'lucide-react';
import { clearAuthSession, getStoredUser, isAuthenticated } from '@/lib/auth';

const getUserNameSnapshot = () => {
  const user = getStoredUser();
  const rawName = user?.name;
  return typeof rawName === 'string' && rawName.trim() ? rawName : 'User';
};

const getUserNameServerSnapshot = () => 'User';

const subscribeUserName = () => () => {};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const userName = useSyncExternalStore(
    subscribeUserName,
    getUserNameSnapshot,
    getUserNameServerSnapshot
  );

  useEffect(() => {
    if (!isAuthenticated()) {
      clearAuthSession();
      router.replace('/');
    }
  }, [router]);

  const handleLogout = () => {
    clearAuthSession();
    router.replace('/');
  };

  return (
    <div className="min-h-screen bg-red-50">
      {/* Top Navbar matching reactclinic */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <Activity className="h-6 w-6 text-red-600 mr-2" />
                <span className="text-xl font-bold text-red-700">Dr. Hanshraj Hathi Clinic</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-gray-700">
                <UserIcon className="h-5 w-5 text-gray-400" />
                <span className="text-sm font-medium">
                  {userName}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
