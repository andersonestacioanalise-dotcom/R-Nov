import { AiStatusProvider } from '@/components/ai-status';
import { AppShell } from '@/components/app-shell';
import { ToastProvider } from '@/components/toast';
import { AppProvider } from '@/lib/store';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AppProvider>
        <AiStatusProvider>
          <AppShell>{children}</AppShell>
        </AiStatusProvider>
      </AppProvider>
    </ToastProvider>
  );
}
