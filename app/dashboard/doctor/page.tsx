"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { getDoctorQueue, getQueue, addPrescription, addReport } from '@/lib/api';
import type { DoctorQueueItem } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Activity, Stethoscope, FileText, X } from 'lucide-react';

const DoctorDashboard = () => {
  const [queue, setQueue] = useState<DoctorQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'today' | 'tomorrow' | 'all'>('all');
  
  // Modals state 
  const [activeAppointment, setActiveAppointment] = useState<number | null>(null);
  const [modalMode, setModalMode] = useState<'prescription' | 'report'>('prescription');

  // Prescription Form
  const [medicines, setMedicines] = useState([{ name: '', dosage: '', duration: '' }]);
  const [notes, setNotes] = useState('');

  // Report Form
  const [diagnosis, setDiagnosis] = useState('');
  const [testRecommended, setTestRecommended] = useState('');
  const [remarks, setRemarks] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const mapQueueEntriesToDoctorItems = (entries: any[]): DoctorQueueItem[] => {
    return entries.map((entry) => ({
      id: entry.id,
      tokenNumber: entry.tokenNumber,
      status: entry.status,
      patientName: entry.appointment?.patient?.name || 'Unknown Patient',
      patientId: entry.patientId || 0,
      appointmentId: entry.appointmentId,
    }));
  };

  const fetchQueue = useCallback(async () => {
    try {
      setLoading(true);
      if (viewMode === 'today') {
        const res = await getDoctorQueue();
        setQueue(res.data);
        return;
      }

      if (viewMode === 'tomorrow') {
        try {
          const tomorrowQueue = await getQueue(tomorrow);
          setQueue(mapQueueEntriesToDoctorItems(tomorrowQueue.data));
        } catch {
          const fallback = await getDoctorQueue();
          setQueue(fallback.data);
          setError('Tomorrow queue access not available for this role. Showing today queue.');
        }
        return;
      }

      try {
        const [todayQueue, tomorrowQueue] = await Promise.all([
          getQueue(today),
          getQueue(tomorrow),
        ]);

        const merged = [...todayQueue.data, ...tomorrowQueue.data];
        setQueue(mapQueueEntriesToDoctorItems(merged));
      } catch {
        const fallback = await getDoctorQueue();
        setQueue(fallback.data);
        setError('Extended queue access not available for this role. Showing today queue.');
      }
    } catch (err: any) {
      setError('Failed to fetch doctor queue');
    } finally {
      setLoading(false);
    }
  }, [today, tomorrow, viewMode]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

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

  const handleAddMedicine = () => {
    setMedicines([...medicines, { name: '', dosage: '', duration: '' }]);
  };

  const handleMedicineChange = (index: number, field: string, value: string) => {
    const newMeds = [...medicines];
    newMeds[index] = { ...newMeds[index], [field]: value };
    setMedicines(newMeds);
  };

  const submitPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppointment) return;
    try {
      const validMedicines = medicines.filter(m => m.name && m.dosage && m.duration);
      if (validMedicines.length === 0) {
        alert("Add at least one complete medicine");
        return;
      }
      await addPrescription(activeAppointment, { medicines: validMedicines, notes });
      alert('Prescription added successfully!');
      setActiveAppointment(null);
      fetchQueue();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to add prescription');
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppointment) return;
    try {
      await addReport(activeAppointment, { diagnosis, testRecommended, remarks });
      alert('Report added successfully!');
      setActiveAppointment(null);
      fetchQueue();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to add report');
    }
  };
  const activePatients = queue.filter(
    (q) => q.status === 'in_progress' || q.status === 'in-progress'
  );
  const otherPatients = queue.filter(
    (q) => q.status !== 'in_progress' && q.status !== 'in-progress'
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Doctor Queue</h1>
        <div className="flex items-center gap-2">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as 'today' | 'tomorrow' | 'all')}
            className="h-9 rounded-md border border-gray-300 px-2 text-sm"
          >
            <option value="all">All (Today + Tomorrow)</option>
            <option value="today">Today</option>
            <option value="tomorrow">Tomorrow</option>
          </select>
          <Button onClick={fetchQueue} variant="secondary">Refresh</Button>
        </div>
      </div>

      {error && <div className="text-red-500">{error}</div>}

    
      <div className="mb-8">
        <h2 className="text-lg font-bold text-gray-700 mb-4 flex items-center">
          <Activity className="w-5 h-5 mr-2 text-red-500" />
          Currently In-Progress
        </h2>
        
        {loading ? (
          <div>Loading...</div>
        ) : activePatients.length === 0 ? (
          <p className="text-gray-500 italic">No patients are currently in-progress.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activePatients.map(patient => (
              <Card key={patient.id} className="p-5 border-l-4 border-red-500 bg-red-50">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className="text-red-600 font-bold max-w-full block">#{patient.tokenNumber}</span>
                    <h3 className="text-xl font-bold text-gray-900">{patient.patientName}</h3>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    className="flex-1 bg-red-600 hover:bg-red-700 focus:ring-red-500"
                    onClick={() => {
                      setActiveAppointment(patient.appointmentId);
                      setModalMode('prescription');
                    }}
                  >
                    <Stethoscope className="w-4 h-4 mr-2" />
                    + Prescription
                  </Button>
                  <Button 
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500"
                    onClick={() => {
                      setActiveAppointment(patient.appointmentId);
                      setModalMode('report');
                    }}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    + Report
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Rest of Queue */}
      <div>
        <h2 className="text-lg font-bold text-gray-700 mb-4">Queue Overview</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Token</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {otherPatients.map(patient => (
                <tr key={patient.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">#{patient.tokenNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{patient.patientName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                      {patient.status.replace(/[_-]/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    Available in in-progress only
                  </td>
                </tr>
              ))}
              {otherPatients.length === 0 && !loading && (
                <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No other patients in queue.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Forms */}
      {activeAppointment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold flex items-center">
                  {modalMode === 'prescription' ? <Stethoscope className="mr-2" /> : <FileText className="mr-2" />}
                  {modalMode === 'prescription' ? 'Add Prescription' : 'Add Clinical Report'}
                </h2>
                <button onClick={() => setActiveAppointment(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {modalMode === 'prescription' ? (
                <form onSubmit={submitPrescription} className="space-y-4">
                  <div className="space-y-4">
                    {medicines.map((med, idx) => (
                      <div key={idx} className="flex gap-2 items-end">
                        <Input 
                          label="Medicine Name" 
                          required 
                          className="flex-1" 
                          value={med.name} 
                          onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)} 
                        />
                        <Input 
                          label="Dosage" 
                          required 
                          className="w-1/4" 
                          placeholder="e.g. 500mg" 
                          value={med.dosage} 
                          onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)} 
                        />
                        <Input 
                          label="Duration" 
                          required 
                          className="w-1/4" 
                          placeholder="e.g. 5 days" 
                          value={med.duration} 
                          onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)} 
                        />
                      </div>
                    ))}
                  </div>
                  <Button type="button" variant="secondary" onClick={handleAddMedicine} className="w-full text-sm">
                    + Add Another Medicine
                  </Button>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                    <textarea 
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Take after food"
                    />
                  </div>

                  <div className="flex justify-end gap-2 mt-6">
                    <Button type="button" variant="secondary" onClick={() => setActiveAppointment(null)}>Cancel</Button>
                    <Button type="submit">Save Prescription</Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={submitReport} className="space-y-4">
                  <Input 
                    label="Diagnosis" 
                    required 
                    value={diagnosis} 
                    onChange={e => setDiagnosis(e.target.value)} 
                  />
                  <Input 
                    label="Tests Recommended" 
                    value={testRecommended} 
                    onChange={e => setTestRecommended(e.target.value)} 
                    placeholder="e.g. Blood Test, X-Ray" 
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                    <textarea 
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500"
                      rows={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end gap-2 mt-6">
                    <Button type="button" variant="secondary" onClick={() => setActiveAppointment(null)}>Cancel</Button>
                    <Button type="submit">Save Report</Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
