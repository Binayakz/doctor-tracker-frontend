import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Doctor Tracker',
    description: 'A calm, clear workspace for managing doctors, patients, and practice insights.',
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{ children: React.ReactNode; }>) {
    return (
        <html lang="en">
        <body>{children}</body>
        </html>
    );
}
