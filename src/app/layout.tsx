import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { MatchJobProvider } from "@/components/match-job";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/current-user";

const authEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

async function getSidebarUser() {
  try {
    const [me, org] = await Promise.all([
      getCurrentUser(),
      prisma.organization.findFirst({ orderBy: { createdAt: "asc" } }),
    ]);
    return {
      userName: me?.name ?? "ゲスト",
      orgName: org?.name ?? "",
    };
  } catch {
    return { userName: "ゲスト", orgName: "" };
  }
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Caduceus — 人材・案件マッチング",
  description: "SES業界向け 人材・案件マッチング自動化プラットフォーム",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { userName, orgName } = await getSidebarUser();
  const tree = (
    <html lang="ja" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full">
        <MatchJobProvider>
          <div className="flex h-screen overflow-hidden">
            <Sidebar userName={userName} orgName={orgName} authEnabled={authEnabled} />
            <main className="flex-1 overflow-y-auto">{children}</main>
          </div>
        </MatchJobProvider>
      </body>
    </html>
  );
  return authEnabled ? <ClerkProvider>{tree}</ClerkProvider> : tree;
}
