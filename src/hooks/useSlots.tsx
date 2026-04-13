import { useEffect, useState } from 'react';
import { TimeSlot } from '@/src/types';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { mockDataService } from '@/src/lib/mockData';

export function useSlots(date: Date) {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, profile } = useAuth();
  const { t } = useTranslation();

  const [myBookings, setMyBookings] = useState<TimeSlot[]>([]);

  const fetchSlots = () => {
    setLoading(true);
    const allSlots = mockDataService.getSlots();
    
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const filtered = allSlots.filter(slot => {
      const slotDate = new Date(slot.start_time);
      return slotDate >= startOfDay && slotDate <= endOfDay;
    });

    setSlots(filtered);
    setLoading(false);
  };

  const fetchMyBookings = () => {
    if (!user) return;
    const allSlots = mockDataService.getSlots();
    const filtered = allSlots.filter(slot => slot.booked_by === user.id && slot.status !== 'cancelled');
    setMyBookings(filtered);
  };

  useEffect(() => {
    fetchSlots();
    fetchMyBookings();

    // In a real app, we'd use a subscription. 
    // For mock, we can just poll or rely on manual triggers.
    const interval = setInterval(() => {
      fetchSlots();
      fetchMyBookings();
    }, 2000);

    return () => clearInterval(interval);
  }, [date, user?.id]);

  const bookSlot = async (slotId: string, name: string, phone: string, notes: string) => {
    if (!user || !profile) {
      toast.error(t('sign_in'));
      return;
    }

    const result = mockDataService.bookSlot(slotId, user.id, name, phone, notes);

    if (result.success) {
      toast.success(t('booking_confirmed'));
      fetchSlots();
      fetchMyBookings();
    } else {
      toast.error(result.error || t('booking_error'));
    }
  };

  const cancelSlot = async (slotId: string) => {
    const result = mockDataService.cancelSlot(slotId);

    if (result.success) {
      toast.success(t('booking_cancelled'));
      fetchSlots();
      fetchMyBookings();
    } else {
      toast.error(result.error || t('booking_error'));
    }
  };

  const cancelBookingByUser = async (slotId: string, reason: string) => {
    const result = mockDataService.cancelBookingByUser(slotId, reason);

    if (result.success) {
      toast.success(t('booking_cancelled_notified'));
      fetchSlots();
      fetchMyBookings();
    } else {
      toast.error(result.error || t('booking_error'));
    }
  };

  return { slots, myBookings, loading, bookSlot, cancelSlot, cancelBookingByUser, fetchSlots };
}
