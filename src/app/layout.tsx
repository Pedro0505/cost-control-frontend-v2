import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemedToaster } from "@/components/theme/ThemedToaster";
import { QueryProvider } from "@/components/providers/QueryProvider";

const geistSans = localFont({
    src: "./fonts/GeistVF.woff",
    variable: "--font-geist-sans",
    weight: "100 900",
});
const geistMono = localFont({
    src: "./fonts/GeistMonoVF.woff",
    variable: "--font-geist-mono",
    weight: "100 900",
});

export const metadata: Metadata = {
    title: "Controle de Finanças",
    description: "Contratos, rendas, gastos e faturas do mês em um só lugar",
};

interface Props {
    children: React.ReactNode;
}

export default function RootLayout({ children }: Readonly<Props>) {
    return (
        <html lang="pt-BR" suppressHydrationWarning>
            <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background text-foreground flex flex-col`}>
                <QueryProvider>
                    <ThemeProvider>
                        <ThemedToaster />
                        <AppShell>{children}</AppShell>
                    </ThemeProvider>
                </QueryProvider>
            </body>
        </html>
    );
}