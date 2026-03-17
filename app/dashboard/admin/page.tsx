"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { getClinicInfo, getUsers, createUser } from '@/lib/api';
import type { Clinic, User } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';

const AdminDashboard = () => {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form states
  const [isAdding, setIsAdding] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '', email: '', password: '', role: 'patient', phone: ''
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [clinicRes, usersRes] = await Promise.all([
        getClinicInfo(),
        getUsers()
      ]);
      setClinic(clinicRes.data);
      setUsers(usersRes.data);
    } catch (err: any) {
      setError('Failed to fetch admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleFocus = () => {
      fetchData();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchData();
      }
    };

    const intervalId = window.setInterval(() => {
      fetchData();
    }, 30000);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser(newUser);
      setIsAdding(false);
      setNewUser({ name: '', email: '', password: '', role: 'patient', phone: '' });
      fetchData(); // Refresh list
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create user');
    }
  };

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4 mr-2" /> 
          {isAdding ? 'Cancel' : 'Add User'}
        </Button>
      </div>

      {clinic && (
        <Card className="p-6 bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-600">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{clinic.name}</h2>
              <div className="flex items-center text-red-700 mt-1 font-medium">
                 <span className="bg-red-100 px-2 py-1 rounded text-sm mr-2">{clinic.code}</span>
                 <span className="text-sm text-gray-500">
                    Created: {clinic.createdAt ? new Date(clinic.createdAt).toLocaleDateString() : 'N/A'}
                 </span>
              </div>
            </div>
            
            <div className="flex space-x-6">
              <div className="text-center">
                <p className="text-sm text-gray-500 font-medium">Appointments</p>
                <p className="text-3xl font-bold text-blue-600">{clinic.appointmentCount || 0}</p>
              </div>
              <div className="w-px bg-gray-300"></div>
              <div className="text-center">
                <p className="text-sm text-gray-500 font-medium">Active Queues</p>
                <p className="text-3xl font-bold text-purple-600">{clinic.queueCount || 0}</p>
              </div>
              <div className="w-px bg-gray-300"></div>
              <div className="text-center">
                <p className="text-sm text-gray-500 font-medium">Total Users</p>
                <p className="text-3xl font-bold text-green-600">{clinic.userCount || 0}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {isAdding && (
        <Card className="p-6">
          <h2 className="text-lg font-bold mb-4">Create New User</h2>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Name</label>
              <Input required value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <Input type="email" required value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <Input type="password" required value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Phone</label>
              <Input value={newUser.phone} onChange={e => setNewUser({...newUser, phone: e.target.value})} />
            </div>
            
            <div className="mb-4 w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select 
                className="appearance-none block w-full px-3 py-2 border rounded-md shadow-sm border-gray-300 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm"
                value={newUser.role} 
                onChange={e => setNewUser({...newUser, role: e.target.value})}
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="receptionist">Receptionist</option>
              </select>
            </div>
            <div className="col-span-1 md:col-span-2 flex justify-end">
              <Button type="submit">Create User</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-6">
        <h2 className="text-lg font-bold mb-4">Users List</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{u.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{u.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium
                      ${u.role === 'admin' ? 'bg-red-100 text-red-800' : 
                        u.role === 'doctor' ? 'bg-blue-100 text-blue-800' :
                        u.role === 'receptionist' ? 'bg-purple-100 text-purple-800' :
                        'bg-green-100 text-green-800'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
