import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from 'react-i18next';

interface LegalModalsProps {
  openPrivacy: boolean;
  setOpenPrivacy: (open: boolean) => void;
  openTerms: boolean;
  setOpenTerms: (open: boolean) => void;
}

export function LegalModals({ openPrivacy, setOpenPrivacy, openTerms, setOpenTerms }: LegalModalsProps) {
  const { t } = useTranslation();

  return (
    <>
      <Dialog open={openPrivacy} onOpenChange={setOpenPrivacy}>
        <DialogContent className="sm:max-w-[500px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-primary">{t('privacy')}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground mb-2">Agendly - Compromisso com a Privacidade.</p>
            <p>Coletamos apenas dados essenciais (nome, e-mail, telefone) para a gestão dos horários. Implementamos medidas técnicas para proteger seus dados.</p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={openTerms} onOpenChange={setOpenTerms}>
        <DialogContent className="sm:max-w-[500px] bg-card/95 backdrop-blur-md border-border/50">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-primary">{t('terms')}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground mb-2">Agendly - Termos e Condições de Uso.</p>
            <p>O Agendly facilita agendamentos, mas não se responsabiliza por cancelamentos. O usuário é responsável pela veracidade dos dados.</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
