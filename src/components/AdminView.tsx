import { useState, useEffect } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { format, addMinutes, setHours, setMinutes, parseISO } from 'date-fns';
import { ptBR, enUS } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Loader2, 
  Plus, 
  Calendar as CalendarIcon, 
  Trash2, 
  User as UserIcon, 
  Edit2, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Settings,
  Shield,
  UserCog,
  Sliders,
  Phone,
  Users,
  Download,
  History,
  Search,
  CalendarPlus,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { mockDataService } from '@/src/lib/mockData';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { BookingStatus, TimeSlot } from '../types';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminView() {
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [fetchingSlots, setFetchingSlots] = useState(false);
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'pt' ? ptBR : enUS;
  
  // Bulk creation state
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [duration, setDuration] = useState(mockDataService.getSystemPreferences().defaultInterval);
  const [filterName, setFilterName] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Edit state
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<BookingStatus>('pending');
  const [editStartTime, setEditStartTime] = useState('');

  // Direct Booking state
  const [directBookingSlot, setDirectBookingSlot] = useState<TimeSlot | null>(null);
  const [directClientName, setDirectClientName] = useState('');
  const [directClientPhone, setDirectClientPhone] = useState('');
  const [directNotes, setDirectNotes] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('manual');
  const [showGlobalBooking, setShowGlobalBooking] = useState(false);
  const [globalBookingDate, setGlobalBookingDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [globalBookingTime, setGlobalBookingTime] = useState('09:00');

  // Clients state
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [filterUser, setFilterUser] = useState('');
  const [selectedUserHistory, setSelectedUserHistory] = useState<any | null>(null);
  const [userBookings, setUserBookings] = useState<TimeSlot[]>([]);

  // Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [adminName, setAdminName] = useState(profile?.full_name || '');
  const [adminEmail, setAdminEmail] = useState(profile?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [prefInterval, setPrefInterval] = useState(mockDataService.getSystemPreferences().defaultInterval);

  // Deletion state
  const [deletingSlot, setDeletingSlot] = useState<TimeSlot | null>(null);
  const [deleteOption, setDeleteOption] = useState<'release' | 'permanent'>('permanent');

  useEffect(() => {
    fetchAllSlots();
    setAllUsers(mockDataService.getUsers());
  }, [filterName, filterDate]);

  const fetchAllSlots = () => {
    setFetchingSlots(true);
    let data = mockDataService.getSlots();
    
    if (filterName) {
      data = data.filter(s => s.clientName?.toLowerCase().includes(filterName.toLowerCase()));
    }

    if (filterDate) {
      data = data.filter(s => s.start_time.startsWith(filterDate));
    }

    const sorted = [...data].sort((a, b) => 
      new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    );

    setSlots(sorted);
    setFetchingSlots(false);
  };

  useEffect(() => {
    fetchAllSlots();
  }, [filterName, filterDate]);

  if (profile?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-destructive font-medium">{t('access_denied')}</p>
      </div>
    );
  }

  const handleBulkCreate = async () => {
    setLoading(true);
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const slotsToCreate: TimeSlot[] = [];

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const [sH, sM] = startTime.split(':').map(Number);
        const [eH, eM] = endTime.split(':').map(Number);
        
        let current = setMinutes(setHours(new Date(d), sH), sM);
        const dayEnd = setMinutes(setHours(new Date(d), eH), eM);

        while (current < dayEnd) {
          const slotEnd = addMinutes(current, duration);
          if (slotEnd > dayEnd) break;

          slotsToCreate.push({
            id: Math.random().toString(36).substring(2, 15),
            start_time: current.toISOString(),
            end_time: slotEnd.toISOString(),
            date: format(current, 'yyyy-MM-dd'),
            time: format(current, 'HH:mm'),
            is_booked: false,
            booked_by: null,
            clientName: null,
            bookedByAdmin: false,
            status: 'pending',
            created_at: new Date().toISOString()
          });

          current = slotEnd;
        }
      }

      mockDataService.bulkCreateSlots(slotsToCreate);
      toast.success(t('slots_created'));
      fetchAllSlots();
    } catch (error: any) {
      console.error("Bulk create error:", error);
      toast.error(t('booking_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleUnbookSlot = async (id: string) => {
    if (!window.confirm("Deseja realmente desmarcar este agendamento?")) return;
    mockDataService.cancelSlot(id);
    toast.success("Agendamento desmarcado com sucesso");
    fetchAllSlots();
  };

  const handleUserClick = (user: any) => {
    const history = mockDataService.getSlots().filter(s => s.booked_by === user.id);
    setUserBookings(history);
    setSelectedUserHistory(user);
  };

  const filteredUsers = allUsers.filter(u => 
    u.full_name.toLowerCase().includes(filterUser.toLowerCase()) || 
    u.email.toLowerCase().includes(filterUser.toLowerCase())
  );

  const handleDeleteSlot = (slot: TimeSlot) => {
    setDeletingSlot(slot);
    setDeleteOption(slot.is_booked ? 'release' : 'permanent');
  };

  const confirmDelete = () => {
    if (!deletingSlot) return;

    if (deleteOption === 'permanent') {
      mockDataService.deleteSlot(deletingSlot.id);
      toast.success("Agendamento excluído permanentemente");
    } else {
      mockDataService.cancelSlot(deletingSlot.id);
      toast.success("Horário liberado com sucesso");
    }

    setDeletingSlot(null);
    fetchAllSlots();
  };

  const handleOpenEdit = (slot: TimeSlot) => {
    setEditingSlot(slot);
    setEditName(slot.clientName || '');
    setEditPhone(slot.clientPhone || '');
    setEditNotes(slot.notes || '');
    setEditStatus(slot.status || 'pending');
    setEditStartTime(format(parseISO(slot.start_time), "yyyy-MM-dd'T'HH:mm"));
  };

  const handleSaveEdit = () => {
    if (!editingSlot) return;

    const updates: Partial<TimeSlot> = {
      clientName: editName,
      clientPhone: editPhone,
      notes: editNotes,
      status: editStatus,
      start_time: new Date(editStartTime).toISOString(),
      end_time: addMinutes(new Date(editStartTime), duration).toISOString(),
      date: format(new Date(editStartTime), 'yyyy-MM-dd'),
      time: format(new Date(editStartTime), 'HH:mm'),
      is_booked: !!editName,
      bookedByAdmin: !!editName && (!editingSlot.booked_by || editingSlot.booked_by === 'admin-manual')
    };

    mockDataService.updateSlot(editingSlot.id, updates);
    toast.success(t('booking_confirmed'));
    setEditingSlot(null);
    fetchAllSlots();
  };

  const handleDirectBooking = () => {
    if (!directBookingSlot) return;
    
    const userId = selectedUserId === 'manual' ? undefined : selectedUserId;
    mockDataService.bookSlotAdmin(directBookingSlot.id, directClientName, directClientPhone, directNotes, userId);
    
    toast.success(t('booking_confirmed'));
    setDirectBookingSlot(null);
    setDirectClientName('');
    setDirectClientPhone('');
    setDirectNotes('');
    setSelectedUserId('manual');
    fetchAllSlots();
  };

  const handleGlobalBooking = () => {
    if (!directClientName) {
      toast.error("Por favor, informe o nome do cliente.");
      return;
    }

    const startDateTime = new Date(`${globalBookingDate}T${globalBookingTime}`);
    const endDateTime = addMinutes(startDateTime, duration);
    
    const existingSlots = mockDataService.getSlots();
    const isOccupied = existingSlots.some(s => 
      s.is_booked && 
      new Date(s.start_time).getTime() === startDateTime.getTime()
    );

    if (isOccupied && !window.confirm("Este horário já está ocupado na agenda. Deseja forçar o agendamento?")) {
      return;
    }

    const userId = selectedUserId === 'manual' ? undefined : selectedUserId;
    
    const existingSlotIndex = existingSlots.findIndex(s => 
      new Date(s.start_time).getTime() === startDateTime.getTime()
    );

    if (existingSlotIndex !== -1) {
      mockDataService.updateSlot(existingSlots[existingSlotIndex].id, {
        is_booked: true,
        booked_by: userId || 'admin-manual',
        clientName: directClientName,
        clientPhone: directClientPhone,
        notes: directNotes,
        bookedByAdmin: true,
        status: 'confirmed'
      });
    } else {
      const newSlot: TimeSlot = {
        id: Math.random().toString(36).substr(2, 9),
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        date: globalBookingDate,
        time: globalBookingTime,
        is_booked: true,
        booked_by: userId || 'admin-manual',
        clientName: directClientName,
        clientPhone: directClientPhone,
        notes: directNotes,
        bookedByAdmin: true,
        status: 'confirmed',
        created_at: new Date().toISOString()
      };
      mockDataService.bulkCreateSlots([newSlot]);
    }

    toast.success(`Agendamento realizado para ${directClientName}!`);
    setShowGlobalBooking(false);
    fetchAllSlots();
  };

  const handleSaveSettings = () => {
    if (user) {
      mockDataService.updateUser(user.id, { full_name: adminName, email: adminEmail });
      if (newPassword && newPassword === confirmPassword) {
        mockDataService.changePassword(user.id, newPassword);
        toast.success(t('password_changed'));
      }
      mockDataService.saveSystemPreferences({ defaultInterval: prefInterval });
      setDuration(prefInterval);
      toast.success(t('profile_updated'));
      setShowSettings(false);
    }
  };

  const getStatusBadge = (slot: TimeSlot) => {
    if (!slot.is_booked && slot.status !== 'cancelled') return <Badge variant="outline" className="bg-muted/50 text-muted-foreground border-border/50 rounded-full px-3">{t('free')}</Badge>;
    
    if (slot.status === 'cancelled' && slot.cancellationReason) {
      return <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border-none rounded-full px-3 flex items-center gap-1">
        <XCircle className="w-3 h-3" /> {t('cancelled_by_client')}
      </Badge>;
    }

    switch (slot.status) {
      case 'confirmed':
        return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-none rounded-full px-3 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" /> {t('confirmed')}
        </Badge>;
      case 'cancelled':
        return <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border-none rounded-full px-3 flex items-center gap-1">
          <XCircle className="w-3 h-3" /> {t('cancelled')}
        </Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border-none rounded-full px-3 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {t('pending')}
        </Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h2 className="text-3xl font-bold tracking-tight">{t('admin_dashboard')}</h2>
          <p className="text-muted-foreground">{t('manage_schedule')}</p>
        </motion.div>
        <Button 
          variant="outline" 
          size="icon" 
          className="rounded-full shadow-sm hover:rotate-90 transition-transform duration-500"
          onClick={() => setShowSettings(true)}
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>

      <Tabs defaultValue="manage" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="manage" className="flex items-center gap-2 rounded-md transition-all">
            <CalendarIcon className="w-4 h-4" />
            {t('all_bookings')}
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2 rounded-md transition-all">
            <Users className="w-4 h-4" />
            {t('clients')}
          </TabsTrigger>
          <TabsTrigger value="create" className="flex items-center gap-2 rounded-md transition-all">
            <Plus className="w-4 h-4" />
            {t('bulk_create')}
          </TabsTrigger>
        </TabsList>

        <Button 
          onClick={() => {
            setDirectClientName('');
            setDirectClientPhone('');
            setDirectNotes('');
            setSelectedUserId('manual');
            setShowGlobalBooking(true);
          }}
          className="gap-2 shadow-lg shadow-primary/20"
        >
          <CalendarPlus className="w-4 h-4" />
          + Agendamento Direto
        </Button>
      </div>

        <TabsContent value="manage">
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle>{t('all_bookings')}</CardTitle>
                  <CardDescription>{t('manage_schedule')}</CardDescription>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input 
                    placeholder="Filtrar por nome..." 
                    className="max-w-[200px] bg-background/50"
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                  />
                  <Input 
                    type="date"
                    className="max-w-[150px] bg-background/50"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {fetchingSlots ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="grid grid-cols-1 gap-4 md:hidden">
                    <AnimatePresence mode="popLayout">
                      {slots.map((slot) => (
                        <motion.div
                          key={slot.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="p-4 rounded-xl border border-border/50 bg-background/50 space-y-4"
                          onClick={() => !slot.is_booked && setDirectBookingSlot(slot)}
                        >
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                {format(new Date(slot.start_time), 'PPp', { locale })}
                              </p>
                              <div className="flex items-center gap-2">
                                {getStatusBadge(slot)}
                              </div>
                            </div>
                            <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                              {slot.is_booked && (
                                <Button 
                                  variant="outline" 
                                  size="icon" 
                                  className="h-10 w-10 rounded-full text-amber-500 border-amber-500/20 bg-amber-500/5"
                                  onClick={() => handleUnbookSlot(slot.id)}
                                >
                                  <XCircle className="w-5 h-5" />
                                </Button>
                              )}
                              <Button 
                                variant="outline" 
                                size="icon" 
                                className="h-10 w-10 rounded-full text-primary border-primary/20 bg-primary/5"
                                onClick={() => handleOpenEdit(slot)}
                              >
                                <Edit2 className="w-5 h-5" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="icon" 
                                className="h-10 w-10 rounded-full text-destructive border-destructive/20 bg-destructive/5"
                                onClick={() => handleDeleteSlot(slot)}
                              >
                                <Trash2 className="w-5 h-5" />
                              </Button>
                            </div>
                          </div>

                          {(slot.is_booked || slot.status === 'cancelled') ? (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${slot.status === 'cancelled' ? 'bg-rose-500/10 text-rose-500' : 'bg-primary/10 text-primary'}`}>
                                <UserIcon className="w-5 h-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`font-semibold truncate ${slot.status === 'cancelled' ? 'text-rose-500 line-through' : 'text-foreground'}`}>
                                  {slot.clientName || t('client')}
                                </p>
                                <p className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {slot.clientPhone || '-'}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 rounded-lg border border-dashed border-muted flex items-center justify-center text-muted-foreground/40 italic text-sm">
                              {t('free')}
                            </div>
                          )}

                          {(slot.notes || slot.cancellationReason) && (
                            <div className="space-y-2 pt-2 border-t border-border/40">
                              {slot.notes && (
                                <div className="flex gap-2 items-start text-sm">
                                  <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                                  <p className="text-muted-foreground leading-tight">{slot.notes}</p>
                                </div>
                              )}
                              {slot.cancellationReason && (
                                <div className="flex gap-2 items-start text-sm p-2 rounded bg-rose-500/5 border border-rose-500/10">
                                  <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                                  <p className="text-rose-600 leading-tight">
                                    <span className="font-bold">Motivo:</span> {slot.cancellationReason}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                        <tr>
                          <th className="px-6 py-4 font-semibold tracking-wider">{t('start_time')}</th>
                          <th className="px-6 py-4 font-semibold tracking-wider">{t('status')}</th>
                          <th className="px-6 py-4 font-semibold tracking-wider">{t('client')}</th>
                          <th className="px-6 py-4 font-semibold tracking-wider">Obs.</th>
                          <th className="px-6 py-4 font-semibold tracking-wider text-right">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        <AnimatePresence mode="popLayout">
                          {slots.map((slot) => (
                            <motion.tr 
                              key={slot.id} 
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="hover:bg-muted/30 transition-colors group cursor-pointer"
                              onClick={() => !slot.is_booked && setDirectBookingSlot(slot)}
                            >
                              <td className="px-6 py-4 font-medium">
                                {format(new Date(slot.start_time), 'PPp', { locale })}
                              </td>
                              <td className="px-6 py-4">
                                {getStatusBadge(slot)}
                              </td>
                              <td className="px-6 py-4">
                                {(slot.is_booked || slot.status === 'cancelled') ? (
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${slot.status === 'cancelled' ? 'bg-rose-500/10 text-rose-500' : 'bg-primary/10 text-primary'}`}>
                                      <UserIcon className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <p className={`font-semibold ${slot.status === 'cancelled' ? 'text-rose-500 line-through' : 'text-foreground'}`}>
                                        {slot.status === 'cancelled' ? 'Cancelado - ' : 'Agendado - '}
                                        {slot.clientName || t('client')}
                                      </p>
                                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                                        <Phone className="w-2 h-2" />
                                        {slot.clientPhone || '-'}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground/30">{t('free')}</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  {slot.notes && (
                                    <div className="relative group/note">
                                      <Clock className="w-4 h-4 text-primary cursor-help" />
                                      <div className="absolute bottom-full left-0 mb-2 hidden group-hover/note:block z-50 bg-popover text-popover-foreground p-2 rounded shadow-lg text-xs min-w-[150px] border border-border">
                                        {slot.notes}
                                      </div>
                                    </div>
                                  )}
                                  {slot.cancellationReason && (
                                    <div className="relative group/cancel">
                                      <XCircle className="w-4 h-4 text-rose-500 cursor-help" />
                                      <div className="absolute bottom-full left-0 mb-2 hidden group-hover/cancel:block z-50 bg-popover text-popover-foreground p-2 rounded shadow-lg text-xs min-w-[150px] border border-border">
                                        <strong>Motivo do cancelamento:</strong><br/>
                                        {slot.cancellationReason}
                                      </div>
                                    </div>
                                  )}
                                  {!slot.notes && !slot.cancellationReason && (
                                    <span className="text-muted-foreground/20">-</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 text-right space-x-1" onClick={(e) => e.stopPropagation()}>
                                {slot.is_booked && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 rounded-full text-amber-500 hover:bg-amber-50 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => handleUnbookSlot(slot.id)}
                                    title="Desmarcar"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </Button>
                                )}
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 rounded-full text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => handleOpenEdit(slot)}
                                  title={t('edit')}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => handleDeleteSlot(slot)}
                                  title={t('delete')}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </td>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{t('clients')}</CardTitle>
                    <Badge variant="secondary" className="rounded-full">
                      {allUsers.length} {t('clients').toLowerCase()}
                    </Badge>
                  </div>
                  <CardDescription>{t('manage_schedule')}</CardDescription>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder={t('search_clients')} 
                      className="pl-9 max-w-[250px] bg-background/50"
                      value={filterUser}
                      onChange={(e) => setFilterUser(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" className="gap-2">
                    <Download className="w-4 h-4" />
                    {t('export')}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Mobile Card View for Users */}
              <div className="grid grid-cols-1 gap-4 md:hidden">
                <AnimatePresence mode="popLayout">
                  {filteredUsers.map((client) => (
                    <motion.div
                      key={client.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-4 rounded-xl border border-border/50 bg-background/50 space-y-4"
                      onClick={() => handleUserClick(client)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <UserIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-foreground">{client.full_name}</p>
                            <p className="text-xs text-muted-foreground">{client.email}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="gap-2 h-9">
                          <History className="w-4 h-4" />
                          Histórico
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-xs">
                        <div className="space-y-1">
                          <p className="text-muted-foreground uppercase tracking-wider font-semibold">Telefone</p>
                          <p className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {client.phone || '-'}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-muted-foreground uppercase tracking-wider font-semibold">Cadastro</p>
                          <p>
                            {client.created_at ? format(new Date(client.created_at), 'PP', { locale }) : '-'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Desktop Table View for Users */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 font-semibold tracking-wider">{t('full_name')}</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">{t('email')}</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">{t('phone')}</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">{t('registration_date')}</th>
                      <th className="px-6 py-4 font-semibold tracking-wider text-right">{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    <AnimatePresence mode="popLayout">
                      {filteredUsers.map((client) => (
                        <motion.tr 
                          key={client.id} 
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-muted/30 transition-colors group cursor-pointer"
                          onClick={() => handleUserClick(client)}
                        >
                          <td className="px-6 py-4 font-medium">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                <UserIcon className="w-4 h-4" />
                              </div>
                              {client.full_name}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {client.email}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {client.phone || '-'}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {client.created_at ? format(new Date(client.created_at), 'PP', { locale }) : '-'}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button variant="ghost" size="sm" className="gap-2">
                              <History className="w-4 h-4" />
                              Histórico
                            </Button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="create">
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>{t('generate_slots')}</CardTitle>
              <CardDescription>
                {t('bulk_create')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="start-date">{t('start_date')}</Label>
                  <Input 
                    id="start-date" 
                    type="date" 
                    className="bg-background/50"
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-date">{t('end_date')}</Label>
                  <Input 
                    id="end-date" 
                    type="date" 
                    className="bg-background/50"
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="start-time">{t('start_time')}</Label>
                  <Input 
                    id="start-time" 
                    type="time" 
                    className="bg-background/50"
                    value={startTime} 
                    onChange={(e) => setStartTime(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-time">{t('end_time')}</Label>
                  <Input 
                    id="end-time" 
                    type="time" 
                    className="bg-background/50"
                    value={endTime} 
                    onChange={(e) => setEndTime(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">{t('duration')}</Label>
                  <Input 
                    id="duration" 
                    type="number" 
                    className="bg-background/50"
                    value={duration} 
                    onChange={(e) => setDuration(Number(e.target.value))} 
                  />
                </div>
              </div>
              <Button 
                onClick={handleBulkCreate} 
                className="w-full md:w-auto py-6 px-8 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
                disabled={loading}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {t('generate_slots')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editingSlot} onOpenChange={(open) => !open && setEditingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle>{t('edit')}</DialogTitle>
            <DialogDescription>
              {t('manage_schedule')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">{t('client')}</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nome do cliente"
                className="bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-phone">{t('phone')}</Label>
              <Input
                id="edit-phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Telefone do cliente"
                className="bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-notes">Observações</Label>
              <Textarea
                id="edit-notes"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Notas internas"
                className="bg-background/50 min-h-[100px]"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-time">{t('start_time')}</Label>
              <Input
                id="edit-time"
                type="datetime-local"
                value={editStartTime}
                onChange={(e) => setEditStartTime(e.target.value)}
                className="bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-status">{t('status')}</Label>
              <Select value={editStatus} onValueChange={(v: BookingStatus) => setEditStatus(v)}>
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">{t('pending')}</SelectItem>
                  <SelectItem value="confirmed">{t('confirmed')}</SelectItem>
                  <SelectItem value="cancelled">{t('cancelled')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSlot(null)}>{t('cancel')}</Button>
            <Button onClick={handleSaveEdit}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Direct Booking Dialog */}
      <Dialog open={!!directBookingSlot} onOpenChange={(open) => !open && setDirectBookingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle>Marcar Cliente</DialogTitle>
            <DialogDescription>
              {directBookingSlot && format(new Date(directBookingSlot.start_time), 'PPp', { locale })}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>{t('select_user')}</Label>
              <Select 
                value={selectedUserId} 
                onValueChange={(val) => {
                  setSelectedUserId(val);
                  if (val !== 'manual') {
                    const user = allUsers.find(u => u.id === val);
                    if (user) {
                      setDirectClientName(user.full_name);
                      setDirectClientPhone(user.phone || '');
                    }
                  } else {
                    setDirectClientName('');
                    setDirectClientPhone('');
                  }
                }}
              >
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">{t('new_client')}</SelectItem>
                  {allUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="direct-name">Nome do Cliente</Label>
              <Input
                id="direct-name"
                value={directClientName}
                onChange={(e) => setDirectClientName(e.target.value)}
                placeholder="Ex: João Silva"
                className="bg-background/50"
                disabled={selectedUserId !== 'manual'}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="direct-phone">Telefone</Label>
              <Input
                id="direct-phone"
                value={directClientPhone}
                onChange={(e) => setDirectClientPhone(e.target.value)}
                placeholder="Ex: (11) 99999-9999"
                className="bg-background/50"
                disabled={selectedUserId !== 'manual'}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="direct-notes">Observação</Label>
              <Textarea
                id="direct-notes"
                value={directNotes}
                onChange={(e) => setDirectNotes(e.target.value)}
                placeholder="Ex: Primeira vez, prefere silêncio"
                className="bg-background/50 min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDirectBookingSlot(null)}>{t('cancel')}</Button>
            <Button onClick={handleDirectBooking} disabled={!directClientName}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="sm:max-w-[500px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" />
              {t('system_settings')}
            </DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-muted/50">
              <TabsTrigger value="profile" className="flex items-center gap-1">
                <UserCog className="w-4 h-4" />
                {t('profile_management')}
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center gap-1">
                <Shield className="w-4 h-4" />
                {t('security')}
              </TabsTrigger>
              <TabsTrigger value="prefs" className="flex items-center gap-1">
                <Sliders className="w-4 h-4" />
                {t('preferences')}
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="profile" className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{t('full_name')}</Label>
                <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} className="bg-background/50" />
              </div>
              <div className="space-y-2">
                <Label>{t('email')}</Label>
                <Input value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className="bg-background/50" />
              </div>
            </TabsContent>

            <TabsContent value="security" className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{t('new_password')}</Label>
                <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="bg-background/50" />
              </div>
              <div className="space-y-2">
                <Label>{t('confirm_password')}</Label>
                <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="bg-background/50" />
                {newPassword && confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-destructive">Senhas não coincidem</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="prefs" className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{t('default_interval')}</Label>
                <Select value={prefInterval.toString()} onValueChange={(v) => setPrefInterval(Number(v))}>
                  <SelectTrigger className="bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 min</SelectItem>
                    <SelectItem value="60">60 min</SelectItem>
                    <SelectItem value="90">90 min</SelectItem>
                    <SelectItem value="120">120 min</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettings(false)}>{t('cancel')}</Button>
            <Button onClick={handleSaveSettings}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Global Booking Dialog */}
      <Dialog open={showGlobalBooking} onOpenChange={setShowGlobalBooking}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-primary" />
              Agendamento Direto
            </DialogTitle>
            <DialogDescription>
              Crie um agendamento específico para um cliente.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>{t('select_user')}</Label>
              <Select 
                value={selectedUserId} 
                onValueChange={(val) => {
                  setSelectedUserId(val);
                  if (val !== 'manual') {
                    const user = allUsers.find(u => u.id === val);
                    if (user) {
                      setDirectClientName(user.full_name);
                      setDirectClientPhone(user.phone || '');
                    }
                  } else {
                    setDirectClientName('');
                    setDirectClientPhone('');
                  }
                }}
              >
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">{t('new_client')}</SelectItem>
                  {allUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="global-name">Nome do Cliente</Label>
              <Input
                id="global-name"
                value={directClientName}
                onChange={(e) => setDirectClientName(e.target.value)}
                placeholder="Ex: João Silva"
                className="bg-background/50"
                disabled={selectedUserId !== 'manual'}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="global-date">Data</Label>
                <Input
                  id="global-date"
                  type="date"
                  value={globalBookingDate}
                  onChange={(e) => setGlobalBookingDate(e.target.value)}
                  className="bg-background/50"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="global-time">Horário</Label>
                <Input
                  id="global-time"
                  type="time"
                  value={globalBookingTime}
                  onChange={(e) => setGlobalBookingTime(e.target.value)}
                  className="bg-background/50"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="global-notes">Observação</Label>
              <Textarea
                id="global-notes"
                value={directNotes}
                onChange={(e) => setDirectNotes(e.target.value)}
                placeholder="Detalhes do agendamento..."
                className="bg-background/50 min-h-[80px]"
              />
            </div>

            {mockDataService.getSlots().some(s => 
              s.is_booked && 
              new Date(s.start_time).getTime() === new Date(`${globalBookingDate}T${globalBookingTime}`).getTime()
            ) && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 text-amber-600 text-xs border border-amber-500/20">
                <AlertTriangle className="w-4 h-4" />
                Este horário já está ocupado na agenda.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGlobalBooking(false)}>{t('cancel')}</Button>
            <Button onClick={handleGlobalBooking} disabled={!directClientName}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingSlot} onOpenChange={(open) => !open && setDeletingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Excluir Registro
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir permanentemente este registro? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          
          {deletingSlot?.is_booked && (
            <div className="py-4 space-y-4">
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 text-sm">
                Este horário está ocupado por <strong>{deletingSlot.clientName}</strong>. O que deseja fazer?
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Button 
                  variant={deleteOption === 'release' ? 'default' : 'outline'}
                  className="justify-start gap-2"
                  onClick={() => setDeleteOption('release')}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${deleteOption === 'release' ? 'border-white' : 'border-muted-foreground'}`}>
                    {deleteOption === 'release' && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  Liberar horário (Tornar disponível novamente)
                </Button>
                <Button 
                  variant={deleteOption === 'permanent' ? 'destructive' : 'outline'}
                  className="justify-start gap-2"
                  onClick={() => setDeleteOption('permanent')}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${deleteOption === 'permanent' ? 'border-white' : 'border-muted-foreground'}`}>
                    {deleteOption === 'permanent' && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  Excluir permanentemente (Remover da grade)
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingSlot(null)}>{t('cancel')}</Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
            >
              Confirmar Exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User History Dialog */}
      <Dialog open={!!selectedUserHistory} onOpenChange={(open) => !open && setSelectedUserHistory(null)}>
        <DialogContent className="sm:max-w-[600px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              {t('booking_history')}
            </DialogTitle>
            <DialogDescription>
              {selectedUserHistory?.full_name} ({selectedUserHistory?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 max-h-[400px] overflow-y-auto">
            {userBookings.length > 0 ? (
              <div className="space-y-3">
                {userBookings.map((booking) => (
                  <div key={booking.id} className="p-3 rounded-lg border border-border/50 bg-background/50 flex justify-between items-center">
                    <div>
                      <p className="font-medium">{format(new Date(booking.start_time), 'PPPp', { locale })}</p>
                      <p className="text-xs text-muted-foreground">{booking.notes || 'Sem observações'}</p>
                    </div>
                    <Badge variant={booking.status === 'confirmed' ? 'default' : 'secondary'}>
                      {t(booking.status || 'pending')}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>{t('no_history')}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setSelectedUserHistory(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
