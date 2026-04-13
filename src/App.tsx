import { useAuth } from '@/src/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { 
  LogOut, 
  ShieldCheck,
  Sparkles,
  Languages,
  Calendar as CalendarIcon
} from 'lucide-react';
import BookingView from './components/BookingView';
import AdminView from './components/AdminView';
import LoginView from './components/LoginView';
import { ThemeToggle } from './components/ThemeToggle';
import { LegalModals } from './components/LegalModals';
import { ThemeProvider } from 'next-themes';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import '@/src/lib/i18n';

function AppContent() {
  const { user, profile, loading, logout } = useAuth();
  const [view, setView] = useState<'booking' | 'admin'>('booking');
  const [openPrivacy, setOpenPrivacy] = useState(false);
  const [openTerms, setOpenTerms] = useState(false);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (profile?.role === 'admin') {
      setView('admin');
    } else {
      setView('booking');
    }
  }, [profile?.role]);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'pt' ? 'en' : 'pt';
    i18n.changeLanguage(newLang);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="flex flex-col items-center gap-4"
        >
          <Sparkles className="w-12 h-12 text-primary" />
          <p className="text-muted-foreground font-medium tracking-wide uppercase text-xs">{t('app_name')} {t('loading')}</p>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans transition-colors duration-300">
      
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('booking')}>
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">{t('app_name')}</h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">{t('massage_clinic')}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6">
            <button 
              onClick={() => setView('booking')}
              className={`text-sm font-medium flex items-center gap-2 transition-colors ${view === 'booking' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <CalendarIcon className="w-4 h-4" />
              {t('book_session')}
            </button>
            {profile?.role === 'admin' && (
              <button 
                onClick={() => setView('admin')}
                className={`text-sm font-medium flex items-center gap-2 transition-colors ${view === 'admin' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ShieldCheck className="w-4 h-4" />
                {t('admin_panel')}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            
            <Button variant="ghost" size="sm" onClick={toggleLanguage} className="flex items-center gap-2">
              <Languages className="w-4 h-4" />
              {i18n.language.toUpperCase()}
            </Button>

            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-semibold leading-none">{profile?.full_name || user.email}</p>
                <p className="text-[10px] text-muted-foreground uppercase mt-1">{t(profile?.role || 'user')}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={logout} className="text-muted-foreground hover:text-destructive">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {view === 'booking' ? <BookingView /> : <AdminView />}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card py-12 mt-20">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-bold tracking-tight">{t('app_name')}</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 {t('app_name')} {t('massage_clinic')}. {t('all_rights_reserved')}</p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <button onClick={() => setOpenPrivacy(true)} className="hover:text-primary transition-colors cursor-pointer">{t('privacy')}</button>
            <button onClick={() => setOpenTerms(true)} className="hover:text-primary transition-colors cursor-pointer">{t('terms')}</button>
          </div>
        </div>
      </footer>

      <LegalModals 
        openPrivacy={openPrivacy} 
        setOpenPrivacy={setOpenPrivacy} 
        openTerms={openTerms} 
        setOpenTerms={setOpenTerms} 
      />
    </div>
  );
}

export default function App() {
  const NextThemeProvider = ThemeProvider as any;
  return (
    <NextThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AppContent />
    </NextThemeProvider>
  );
}
