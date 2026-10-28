import { AdminNavbar } from "@/components/admin/admin-navbar";

export const metadata = {
  title: "Admin Console | Khao Hatke",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0E0B08] text-ink flex flex-col">
      <AdminNavbar />
      <main className="flex-1 py-8">{children}</main>
    </div>
  );
}
