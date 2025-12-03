import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// Types
export interface User {
  id: string;
  nama: string;
  email: string;
  is_super_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserKosWithRole {
  id: string;
  user_id: string;
  kos_id: string;
  kos_nama: string;
  role_id: string;
  role_nama: string;
}

export interface Kos {
  id: string;
  nama_kos: string;
  alamat?: string;
  fasilitas?: string;
  aturan?: string;
  pemilik_id?: string;
  created_at: string;
  updated_at: string;
}

// Auth Store
interface AuthState {
  user: User | null;
  roles: UserKosWithRole[];
  activeKos: Kos | null;
  isAuthenticated: boolean;

  // Actions
  setUser: (user: User, roles: UserKosWithRole[]) => void;
  setActiveKos: (kos: Kos | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      roles: [],
      activeKos: null,
      isAuthenticated: false,

      setUser: (user, roles) =>
        set({
          user,
          roles,
          isAuthenticated: true,
        }),

      setActiveKos: (kos) => set({ activeKos: kos }),

      logout: () =>
        set({
          user: null,
          roles: [],
          activeKos: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: "kost-bahagia-auth",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// Helper to check role
export const useUserRole = () => {
  const { user, roles, activeKos } = useAuthStore();

  const isSuperAdmin = user?.is_super_admin ?? false;

  const isAdminKos = (kosId?: string) => {
    if (isSuperAdmin) return true;
    const targetKos = kosId ?? activeKos?.id;
    return roles.some(
      (r) => r.kos_id === targetKos && r.role_nama === "ADMIN_KOS"
    );
  };

  const isPemilik = (kosId?: string) => {
    if (isSuperAdmin) return true;
    const targetKos = kosId ?? activeKos?.id;
    return roles.some(
      (r) => r.kos_id === targetKos && r.role_nama === "PEMILIK"
    );
  };

  const canManageKos = (kosId?: string) => {
    return isSuperAdmin || isAdminKos(kosId);
  };

  const canViewKos = (kosId?: string) => {
    return isSuperAdmin || isAdminKos(kosId) || isPemilik(kosId);
  };

  return {
    isSuperAdmin,
    isAdminKos,
    isPemilik,
    canManageKos,
    canViewKos,
  };
};
