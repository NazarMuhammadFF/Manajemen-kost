import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore, useUserRole } from "@/stores";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Home,
  Users,
  DoorOpen,
  LogOut,
  ChevronDown,
  Settings,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function MainLayout() {
  const { user, activeKos, logout } = useAuthStore();
  const { isSuperAdmin } = useUserRole();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/", icon: Home, label: "Dashboard", show: true },
    { to: "/kos", icon: Building2, label: "Manajemen Kos", show: isSuperAdmin },
    { to: "/users", icon: Users, label: "Manajemen Pengurus", show: isSuperAdmin },
    { to: "/penghuni", icon: UserCheck, label: "Penghuni", show: isSuperAdmin },
    { to: "/kamar", icon: DoorOpen, label: "Kamar", show: !!activeKos },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r bg-white">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center border-b px-6">
            <Building2 className="mr-2 h-6 w-6 text-primary" />
            <span className="text-lg font-bold">Kost Bahagia</span>
          </div>

          {/* Active Kos Selector (if not super admin) */}
          {activeKos && (
            <div className="border-b p-4">
              <div className="flex items-center justify-between rounded-lg bg-primary/10 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Kos Aktif</p>
                  <p className="font-medium">{activeKos.nama_kos}</p>
                </div>
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-4">
            {navItems
              .filter((item) => item.show)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
          </nav>

          {/* User Info & Logout */}
          <div className="border-t p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                {user?.nama.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="truncate text-sm font-medium">{user?.nama}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {isSuperAdmin ? "Super Admin" : user?.email}
                </p>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 min-h-screen">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
