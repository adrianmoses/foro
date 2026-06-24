import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Foro",
  description: "Personal finance tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <Link href="/" className="text-lg font-semibold">
              Foro
            </Link>
            <nav className="flex gap-6 text-sm">
              <Link
                href="/"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/transactions"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Transactions
              </Link>
              <Link
                href="/budget"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Budget
              </Link>
              <Link
                href="/analytics"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Analytics
              </Link>
              <Link
                href="/accounts"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Accounts
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1 container mx-auto px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
