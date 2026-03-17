"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { getMyAppointments, bookAppointment, getAppointmentDetails } from '@/lib/api';
import type { Appointment } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, Clock, FileText, ChevronRight, X, AlertCircle } from 'lucide-react';

const PatientDashboard = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState('');

  // Booking form
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');

  // Details Modal
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const TIME_SLOTS = [
    '09:00-09:15', '09:15-09:30', '09:30-09:45', '09:45-10:00',
    '10:00-10:15', '10:15-10:30', '10:30-10:45', '10:45-11:00',
    '11:00-11:15', '11:15-11:30', '11:30-11:45', '11:45-12:00',
    '14:00-14:15', '14:15-14:30', '14:30-14:45', '14:45-15:00',
    '15:00-15:15', '15:15-15:30', '15:30-15:45', '15:45-16:00',
    '16:00-16:15', '16:15-16:30', '16:30-16:45', '16:45-17:00'
  ];

  const formatSlotLabel = (slot: string) => {
    const [start, end] = slot.split('-');
    if (!start || !end) return slot;
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);
    const period1 = h1 >= 12 ? 'PM' : 'AM';
    const hour1 = h1 % 12 === 0 ? 12 : h1 % 12;
    const period2 = h2 >= 12 ? 'PM' : 'AM';
    const hour2 = h2 % 12 === 0 ? 12 : h2 % 12;
    return `${hour1}:${String(m1).padStart(2, '0')} ${period1} - ${hour2}:${String(m2).padStart(2, '0')} ${period2}`;
  };

  // Temporarily disabled: booked-slot filtering.
  // const bookedSlotsForSelectedDate = appointments
  //   .filter((apt) => apt.appointmentDate === date && apt.status !== 'cancelled')
  //   .map((apt) => apt.timeSlot);
  //
  // const availableTimeSlots = TIME_SLOTS.filter(
  //   (slot) => !bookedSlotsForSelectedDate.includes(slot)
  // );
  const availableTimeSlots = TIME_SLOTS;

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getMyAppointments();
      setAppointments(res.data);
    } catch (err: any) {
      setError('Failed to fetch appointments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    const handleFocus = () => {
      fetchAppointments();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchAppointments();
      }
    };

    const intervalId = window.setInterval(() => {
      fetchAppointments();
    }, 30000);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchAppointments]);

  // Temporarily disabled: reset selected slot if it becomes unavailable.
  // useEffect(() => {
  //   if (timeSlot && !availableTimeSlots.includes(timeSlot)) {
  //     setTimeSlot('');
  //   }
  // }, [timeSlot, availableTimeSlots]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await bookAppointment({ appointmentDate: date, timeSlot });
      setIsBooking(false);
      setDate('');
      setTimeSlot('');
      fetchAppointments();
    } catch (err: any) {
      const message = err.response?.data?.error || 'Failed to book appointment';
      if (typeof message === 'string' && message.toLowerCase().includes('time slot already booked')) {
        setError('This time slot is already booked for the selected date. Please choose another slot.');
        return;
      }
      setError(message);
    }
  };

  const viewDetails = async (id: number) => {
    try {
      setDetailsLoading(true);
      const res = await getAppointmentDetails(id);
      setSelectedAppointment(res.data);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to fetch details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting':
      case 'queued': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress':
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'done': return 'bg-green-100 text-green-800';
      case 'scheduled': return 'bg-purple-100 text-purple-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">My Appointments</h1>
        <Button onClick={() => setIsBooking(!isBooking)}>
          {isBooking ? 'Cancel Booking' : 'Book Appointment'}
        </Button>
      </div>

      {error && <div className="text-red-500">{error}</div>}

      {isBooking && (
        <Card className="p-6 border-2 border-red-100">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-red-500" />
            Book New Appointment
          </h2>
          <form onSubmit={handleBooking} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1 w-full">
              <label className="text-sm font-medium text-gray-700">Select Date</label>
              <Input 
                type="date" 
                required 
                min={new Date().toISOString().split('T')[0]}
                value={date} 
                onChange={e => {
                  setDate(e.target.value);
                  setError('');
                }} 
              />
            </div>
            
            <div className="mb-4 w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Time Slot</label>
              <select 
                required
                className="appearance-none block w-full px-3 py-2 border rounded-md shadow-sm border-gray-300 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm"
                value={timeSlot} 
                disabled={!date}
                onChange={e => {
                  setTimeSlot(e.target.value);
                  setError('');
                }}
              >
                <option value="">Choose a time slot...</option>
                {availableTimeSlots.map(slot => (
                  <option key={slot} value={slot}>{formatSlotLabel(slot)}</option>
                ))}
              </select>
            </div>
            
            <div className="col-span-1 md:col-span-2 flex justify-end">
              <Button type="submit">Confirm Booking</Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div>Loading appointments...</div>
      ) : appointments.length === 0 ? (
        <Card className="p-12 text-center text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No appointments found.</p>
          <p className="text-sm mt-2">Book a new appointment to get started.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {appointments.map((apt) => (
            <Card key={apt.id} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center text-gray-700 font-medium">
                  <Calendar className="w-4 h-4 mr-2" />
                  {apt.appointmentDate}
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)} capitalize`}>
                  {apt.status.replace(/[_-]/g, ' ')}
                </span>
              </div>
              
              <div className="flex items-center text-gray-600 mb-4">
                <Clock className="w-4 h-4 mr-2" />
                {apt.timeSlot}
              </div>

              {apt.queueEntry && (
                <div className="bg-gray-50 p-3 rounded-md mb-4 border border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-500 uppercase font-semibold">Token Number</span>
                    <div className="text-xl font-semibold text-gray-900">{apt.queueEntry.tokenNumber}</div>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500 uppercase font-semibold">Queue Status</span>
                    <div className="text-sm font-medium text-gray-700 capitalize">{apt.queueEntry.status.replace(/[_-]/g, ' ')}</div>
                  </div>
                </div>
              )}

              <Button 
                 variant="secondary" 
                 className="w-full justify-between group"
                 disabled={detailsLoading}
                 onClick={() => viewDetails(apt.id)}
              >
                View Details
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      {selectedAppointment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Appointment Details</h2>
                <button onClick={() => setSelectedAppointment(null)} className="text-gray-400 hover:text-red-600 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium border-b pb-2 mb-3">General Information</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-gray-500 font-normal">Date:</span> <span className="font-medium">{selectedAppointment.appointmentDate}</span></div>
                    <div><span className="text-gray-500 font-normal">Time:</span> <span className="font-medium">{selectedAppointment.timeSlot}</span></div>
                    <div><span className="text-gray-500 font-normal">Status:</span> <span className={`capitalize font-medium ${selectedAppointment.status === 'done' ? 'text-green-600' : 'text-gray-900'}`}>{selectedAppointment.status.replace(/[_-]/g, ' ')}</span></div>
                  </div>
                </div>

                {selectedAppointment.prescription ? (
                  <div>
                    <h3 className="text-lg font-semibold border-b pb-2 mb-3 text-red-700 flex items-center">
                      <FileText className="w-5 h-5 mr-2" /> Prescription
                    </h3>
                    <ul className="list-disc pl-5 mb-2 space-y-1">
                      {selectedAppointment.prescription.medicines?.map((med: any, idx: number) => (
                        <li key={idx} className="text-gray-800">
                          <strong>{med.name}</strong> - {med.dosage} for {med.duration}
                        </li>
                      ))}
                    </ul>
                    {selectedAppointment.prescription.notes && (
                      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                        <strong>Notes:</strong> {selectedAppointment.prescription.notes}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center text-gray-500 text-sm bg-gray-50 p-3 rounded">
                    <AlertCircle className="w-4 h-4 mr-2" /> No prescription added yet
                  </div>
                )}

                {selectedAppointment.report ? (
                  <div>
                    <h3 className="text-lg font-semibold border-b pb-2 mb-3 text-emerald-700 flex items-center">
                      <FileText className="w-5 h-5 mr-2" /> Medical Report
                    </h3>
                    <div className="bg-emerald-50 p-4 rounded-md space-y-2 text-sm">
                      <p><strong>Diagnosis:</strong> {selectedAppointment.report.diagnosis}</p>
                      {selectedAppointment.report.testRecommended && (
                        <p><strong>Tests:</strong> {selectedAppointment.report.testRecommended}</p>
                      )}
                      {selectedAppointment.report.remarks && (
                        <p><strong>Remarks:</strong> {selectedAppointment.report.remarks}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center text-gray-500 text-sm bg-gray-50 p-3 rounded">
                    <AlertCircle className="w-4 h-4 mr-2" /> No report added yet
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;
