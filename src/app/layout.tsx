import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReForm: Notice your movement change",
  description: "A personal movement-awareness coach that learns your fresh baseline.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to main content</a>{children}</body></html>;
}
