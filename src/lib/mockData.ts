import { TimeSlot, UserProfile } from '../types';

const SLOTS_KEY = 'agendly_central_data';
const USERS_KEY = 'agendly_users';
const CURRENT_USER_KEY = 'agendly_current_user';

// Initial data if storage is empty
const initialSlots: TimeSlot[] = [];

export const mockDataService = {
  // Auth
  getCurrentUser: (): UserProfile | null => {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  },

  setCurrentUser: (user: UserProfile | null) => {
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  },

  getUsers: (): UserProfile[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [
      {
        id: 'admin-id',
        full_name: 'Administrador',
        email: 'admin',
        phone: '11999999999',
        role: 'admin',
        created_at: new Date().toISOString()
      }
    ];
  },

  addUser: (user: UserProfile) => {
    const users = mockDataService.getUsers();
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  // Slots
  getSlots: (): TimeSlot[] => {
    const data = localStorage.getItem(SLOTS_KEY);
    return data ? JSON.parse(data) : initialSlots;
  },

  saveSlots: (slots: TimeSlot[]) => {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
  },

  bookSlot: (slotId: string, userId: string, userName: string, phone: string, notes: string) => {
    const slots = mockDataService.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1 && !slots[index].is_booked) {
      slots[index].is_booked = true;
      slots[index].booked_by = userId;
      slots[index].clientName = userName;
      slots[index].clientPhone = phone;
      slots[index].notes = notes;
      slots[index].bookedByAdmin = false;
      slots[index].status = 'pending';
      slots[index].cancellationReason = undefined;
      mockDataService.saveSlots(slots);
      return { success: true };
    }
    return { success: false, error: 'Slot already booked or not found' };
  },

  bookSlotAdmin: (slotId: string, clientName: string, phone: string, notes: string, userId?: string) => {
    const slots = mockDataService.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1) {
      slots[index].is_booked = true;
      slots[index].booked_by = userId || 'admin-manual';
      slots[index].clientName = clientName;
      slots[index].clientPhone = phone;
      slots[index].notes = notes;
      slots[index].bookedByAdmin = true;
      slots[index].status = 'confirmed';
      slots[index].cancellationReason = undefined;
      mockDataService.saveSlots(slots);
      return { success: true };
    }
    return { success: false, error: 'Slot not found' };
  },

  updateSlot: (slotId: string, updates: Partial<TimeSlot>) => {
    const slots = mockDataService.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1) {
      slots[index] = { ...slots[index], ...updates };
      mockDataService.saveSlots(slots);
      return { success: true };
    }
    return { success: false, error: 'Slot not found' };
  },

  cancelSlot: (slotId: string) => {
    const slots = mockDataService.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1) {
      slots[index].is_booked = false;
      slots[index].booked_by = null;
      slots[index].clientName = null;
      slots[index].clientPhone = undefined;
      slots[index].bookedByAdmin = false;
      slots[index].status = 'cancelled';
      slots[index].cancellationReason = undefined;
      mockDataService.saveSlots(slots);
      return { success: true };
    }
    return { success: false, error: 'Slot not found' };
  },

  cancelBookingByUser: (slotId: string, reason: string) => {
    const slots = mockDataService.getSlots();
    const index = slots.findIndex(s => s.id === slotId);
    if (index !== -1) {
      slots[index].is_booked = false;
      slots[index].status = 'cancelled';
      slots[index].cancellationReason = reason;
      mockDataService.saveSlots(slots);
      return { success: true };
    }
    return { success: false, error: 'Slot not found' };
  },

  updateUser: (userId: string, updates: Partial<UserProfile>) => {
    const users = mockDataService.getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index !== -1) {
      users[index] = { ...users[index], ...updates };
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      
      // Update current user if it's the one being updated
      const currentUser = mockDataService.getCurrentUser();
      if (currentUser?.id === userId) {
        mockDataService.setCurrentUser({ ...currentUser, ...updates });
      }
      return { success: true };
    }
    return { success: false, error: 'User not found' };
  },

  changePassword: (userId: string, newPassword: string) => {
    // In a real app, we'd hash the password. 
    // For mock, we just return success.
    console.log(`Password changed for user ${userId} to ${newPassword}`);
    return { success: true };
  },

  getSystemPreferences: () => {
    const prefs = localStorage.getItem('agendly_preferences');
    return prefs ? JSON.parse(prefs) : { defaultInterval: 60 };
  },

  saveSystemPreferences: (prefs: { defaultInterval: number }) => {
    localStorage.setItem('agendly_preferences', JSON.stringify(prefs));
  },

  deleteSlot: (slotId: string) => {
    const slots = mockDataService.getSlots();
    const filtered = slots.filter(s => s.id !== slotId);
    mockDataService.saveSlots(filtered);
  },

  bulkCreateSlots: (newSlots: TimeSlot[]) => {
    const slots = mockDataService.getSlots();
    const combined = [...slots, ...newSlots];
    mockDataService.saveSlots(combined);
  }
};
