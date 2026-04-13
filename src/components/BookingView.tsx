import { useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { useSlots } from '@/src/hooks/useSlots';
import { format, startOfToday } from 'date-fns';
import { ptBR, enUS } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Calendar as CalendarIcon, Clock, User as UserIcon, Phone, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { TimeSlot } from '../types';

export default function BookingView() {
  const [selectedDate, setSelectedDate] = useState<Date>(startOfToday());
  const { slots, myBookings, loading, bookSlot, cancelSlot, cancelBookingByUser } = useSlots(selectedDate);
  const { user, profile } = useAuth();
  const { t, i18n } = useTranslation();

  // Booking Modal State
  const [bookingSlot, setBookingSlot] = useState<TimeSlot | null>(null);
  const [clientName, setClientName] = useState(profile?.full_name || '');
  const [clientPhone, setClientPhone] = useState(profile?.phone || '');
  const [bookingNotes, setBookingNotes] = useState('');

  // Cancellation Modal State
  const [cancellingSlot, setCancellingSlot] = useState<TimeSlot | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');

  const locale = i18n.language === 'pt' ? ptBR : enUS;

  const handleConfirmBooking = () => {
    if (!bookingSlot) return;
    bookSlot(bookingSlot.id, clientName, clientPhone, bookingNotes);
    setBookingSlot(null);
    setBookingNotes('');
  };

  const handleConfirmCancellation = () => {
    if (!cancellingSlot || !cancellationReason) return;
    cancelBookingByUser(cancellingSlot.id, cancellationReason);
    setCancellingSlot(null);
    setCancellationReason('');
  };

  return (
    <div className="space-y-12">
      {/* My Bookings Section */}
      {myBookings.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-none px-3 py-1">
              {myBookings.length}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight">{t('my_bookings')}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {myBookings.map((booking) => (
              <Card key={booking.id} className="border-primary/20 bg-primary/5 shadow-sm overflow-hidden group">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-bold text-primary">
                      {format(new Date(booking.start_time), 'HH:mm')}
                    </CardTitle>
                    <Badge variant="outline" className="border-primary/30 text-primary">
                      {format(new Date(booking.start_time), 'MMM d', { locale })}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setCancellingSlot(booking)}
                  >
                    {t('cancel')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Calendar Sidebar */}
        <div className="md:col-span-4 lg:col-span-3">
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-primary" />
                {t('select_date')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                className="rounded-md border-none"
                disabled={(date) => date < startOfToday()}
                locale={locale}
              />
            </CardContent>
          </Card>
        </div>

        {/* Slots Main View */}
        <div className="md:col-span-8 lg:col-span-9">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  {format(selectedDate, 'EEEE, MMMM do', { locale })}
                </h2>
                <p className="text-muted-foreground">{t('available_slots')}</p>
              </div>
              <Badge variant="outline" className="px-3 py-1 text-sm font-normal bg-background/50">
                {slots.filter(s => !s.is_booked).length} {t('available_slots')}
              </Badge>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin mb-4" />
                <p>{t('loading')}</p>
              </div>
            ) : slots.length === 0 ? (
              <Card className="border-dashed border-2 bg-transparent border-muted">
                <CardContent className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <Clock className="w-12 h-12 mb-4 opacity-20" />
                  <p className="text-lg font-medium">{t('no_slots')}</p>
                  <p className="text-sm">{t('check_another')}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {slots
                    .map((slot) => {
                      const isMyBooking = slot.booked_by === user?.id;
                      const isOccupiedByOther = slot.is_booked && !isMyBooking;

                      return (
                        <motion.div
                          key={slot.id}
                          layout
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                        >
                          <Card className={`relative overflow-hidden transition-all duration-300 border-none shadow-lg shadow-black/5 ${
                            isMyBooking 
                              ? 'bg-primary/10 ring-1 ring-primary/20' 
                              : isOccupiedByOther
                              ? 'bg-muted/30 opacity-40 grayscale'
                              : 'hover:shadow-xl hover:-translate-y-1 bg-card/50 backdrop-blur-sm'
                          }`}>
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start">
                                <CardTitle className={`text-lg font-bold ${isOccupiedByOther ? 'text-muted-foreground/50' : 'text-primary'}`}>
                                  {format(new Date(slot.start_time), 'HH:mm')}
                                </CardTitle>
                                {isMyBooking ? (
                                  <Badge variant="secondary" className="bg-primary/20 text-primary border-none rounded-full">{t('you_booked')}</Badge>
                                ) : isOccupiedByOther ? (
                                  <Badge variant="outline" className="text-muted-foreground/50 border-muted rounded-full">Indisponível</Badge>
                                ) : (
                                  <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-none rounded-full">{t('book_now')}</Badge>
                                )}
                              </div>
                              <CardDescription className="flex items-center gap-1 mt-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(slot.start_time), 'HH:mm')}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="pt-2">
                              {isMyBooking ? (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => setCancellingSlot(slot)}
                                >
                                  {t('cancel')}
                                </Button>
                              ) : isOccupiedByOther ? (
                                <div className="h-9 flex items-center justify-center text-xs text-muted-foreground/40 font-medium italic">
                                  Horário Reservado
                                </div>
                              ) : (
                                <Button 
                                  className="w-full mt-2 group shadow-lg shadow-primary/20"
                                  onClick={() => {
                                    setBookingSlot(slot);
                                    setClientName(profile?.full_name || '');
                                    setClientPhone(profile?.phone || '');
                                  }}
                                  disabled={!user}
                                >
                                  {t('book_now')}
                                  <motion.span
                                    className="inline-block ml-2"
                                    animate={{ x: [0, 4, 0] }}
                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                  >
                                    →
                                  </motion.span>
                                </Button>
                              )}
                            </CardContent>
                            {!slot.is_booked && (
                              <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-50" />
                            )}
                          </Card>
                        </motion.div>
                      );
                    })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <Dialog open={!!bookingSlot} onOpenChange={(open) => !open && setBookingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle>Confirmar Agendamento</DialogTitle>
            <DialogDescription>
              {bookingSlot && format(new Date(bookingSlot.start_time), 'PPp', { locale })}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Seu Nome</Label>
              <Input
                id="name"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: João Silva"
                className="bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="Ex: (11) 99999-9999"
                className="bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
                placeholder="Alguma observação para o profissional?"
                className="bg-background/50 min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingSlot(null)}>{t('cancel')}</Button>
            <Button onClick={handleConfirmBooking} disabled={!clientName || !clientPhone}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Cancellation Modal */}
      <Dialog open={!!cancellingSlot} onOpenChange={(open) => !open && setCancellingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <XCircle className="w-5 h-5" />
              {t('cancel_booking_title')}
            </DialogTitle>
            <DialogDescription>
              {t('cancel_booking_confirm')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="reason">{t('cancellation_reason')}</Label>
              <Textarea
                id="reason"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder={t('cancellation_reason_placeholder')}
                className="bg-background/50 min-h-[100px] border-destructive/20 focus-visible:ring-destructive"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancellingSlot(null)}>{t('cancel')}</Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmCancellation} 
              disabled={!cancellationReason}
            >
              Confirmar Cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
