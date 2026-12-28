import "./globals.css";
import Header from "@/components/Header";

export const metadata = {
  title: "ReTube — a clean-room YouTube-style app",
  description:
    "A from-scratch video sharing app rebuilt with the Replica skill. Not affiliated with YouTube.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text">
        <Header />
        <main className="mx-auto max-w-content px-3 sm:px-5 pt-[72px] pb-16">{children}</main>
      </body>
    </html>
  );
}
