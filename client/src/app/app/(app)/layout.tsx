import { DashboardHeader } from '@/components/Layout/Header/DashboardHeader/DashboardHeader';
import { SudoProvider } from '@/components/TwoFactor/SudoModal/SudoProvider';
import { AuthGuard } from '@/providers/AuthGuard';
import { TimezoneSync } from '@/providers/TimezoneSync';

export default function AppLayout({ children }: { children: React.ReactNode }) {
	return (
		<AuthGuard>
			<DashboardHeader />
			<main>
				<SudoProvider>{children}</SudoProvider>
			</main>
			<TimezoneSync />
		</AuthGuard>
	);
}
