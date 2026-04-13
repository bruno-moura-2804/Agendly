export type UserRole = 'admin' | 'user';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  created_at: string;
}

export interface TimeSlot {
  id: string;
  start_time: string; // ISO string
  end_time: string;   // ISO string
  date: string;       // YYYY-MM-DD
  time: string;       // HH:mm
  is_booked: boolean;
  booked_by: string | null; // User ID
  clientName: string | null;
  clientPhone?: string;
  status: BookingStatus;
  notes?: string;
  cancellationReason?: string;
  bookedByAdmin: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  slot_id: string;
  user_id: string;
  user_name: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  created_at: string;
}
