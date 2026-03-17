"use client";

import { useCallback, useEffect, useState } from 'react';
import { getQueue, updateQueueStatus } from '@/lib/api';
import type { QueueEntry } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, Phone, CheckCircle, RefreshCcw } from 'lucide-react';

const ReceptionistDashboard = () => {
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [date, setDate] = useState(() => {
    try {
      return new Date().toISOString().split('T')[0];
    } catch {
      return '';
    }
  });

  const fetchQueue = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getQueue(date);
      setQueue(res.data);
    } catch (err: any) {
      setError('Failed to fetch queue');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    if (date) fetchQueue();
  }, [date, fetchQueue]);

  useEffect(() => {
    const handleFocus = () => {
      fetchQueue();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchQueue();
      }
    };

    const intervalId = window.setInterval(() => {
      fetchQueue();
    }, 30000);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchQueue]);

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      await updateQueueStatus(id, status);
      fetchQueue();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting':
      case 'queued': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress':
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'done': return 'bg-green-100 text-green-800';
      case 'skipped': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">Daily Queue Management</h1>
        <div className="flex items-end gap-2">
          <div className="w-full">
            <label className="text-sm font-medium mb-1 block">Filter Date</label>
            <Input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)} 
              className="mb-0" 
            />
          </div>
          <Button onClick={fetchQueue} variant="secondary">
            <RefreshCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {error && <div className="text-red-500">{error}</div>}

      {loading ? (
        <div>Loading queue...</div>
      ) : queue.length === 0 ? (
        <Card className="p-12 text-center text-gray-500">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No appointments in the queue for {date}.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {queue.map((entry) => {
            const normalizedStatus = entry.status.replace('-', '_');

            return (
            <Card key={entry.id} className="p-5 border-l-4 border-red-500">
              <div className="flex justify-between items-center mb-4">
                <div className="text-3xl font-bold text-red-600">
                  #{entry.tokenNumber}
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(entry.status)} capitalize`}>
                  {entry.status.replace(/[_-]/g, ' ')}
                </span>
              </div>
              
              <div className="mb-4">
                <p className="font-semibold text-gray-900">{entry.appointment?.patient?.name || 'Unknown Patient'}</p>
                <div className="flex items-center text-sm text-gray-500 mt-1">
                  <Phone className="w-4 h-4 mr-1" />
                  {entry.appointment?.patient?.phone || 'No phone'}
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                {(normalizedStatus === 'waiting' || normalizedStatus === 'queued') && (
                  <>
                    <Button 
                      variant="default" 
                      className="flex-1 text-xs" 
                      onClick={() => handleStatusUpdate(entry.id, 'in-progress')}
                    >
                      Call Patient
                    </Button>
                    <Button 
                      variant="secondary" 
                      className="flex-1 text-xs text-orange-600 border-orange-200 hover:bg-orange-50" 
                      onClick={() => handleStatusUpdate(entry.id, 'skipped')}
                    >
                      Skip
                    </Button>
                  </>
                )}
                {normalizedStatus === 'in_progress' && (
                  <Button 
                    variant="default" 
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs" 
                    onClick={() => handleStatusUpdate(entry.id, 'done')}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" /> Mark Done
                  </Button>
                )}
                {(normalizedStatus === 'done' || normalizedStatus === 'skipped') && (
                  <p className="text-xs text-gray-400 italic text-center w-full">No active actions</p>
                )}
              </div>
            </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReceptionistDashboard;
