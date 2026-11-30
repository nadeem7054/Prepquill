import "./globals.css";
import SharedShell from "../components/SharedShell";

export const viewport = {
  themeColor: "#111C32",
};

export const metadata = {
  title: {
    default: "Prepquill",
    template: "%s | Prepquill",
  },
  description: "Prepare smarter. Interview better.",
  applicationName: "Prepquill",
  appleWebApp: {
    capable: true,
    title: "Prepquill",
    statusBarStyle: "black-translucent" as const,
  },
  icons: {
    icon: "/prepquill-symbol.svg",
    apple: "/prepquill-symbol.svg",
  },
  manifest: "/capacitor-manifest.webmanifest",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SharedShell>{children}</SharedShell>
      </body>
    </html>
  );
}
