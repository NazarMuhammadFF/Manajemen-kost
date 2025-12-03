import { Penghuni } from "@/services/api";

// Extended status type - includes "booking" derived from kamar status
export type PenghuniDisplayStatus = "aktif" | "booking" | "nonaktif";

// Extended Penghuni with display properties
export interface PenghuniWithDisplay extends Penghuni {
  displayStatus: PenghuniDisplayStatus;
  kos_id?: string;
}

// Filter state
export interface PenghuniFilters {
  search: string;
  status: PenghuniDisplayStatus | "all";
  kosId: string | "all";
  sortBy: PenghunSortField;
  sortOrder: "asc" | "desc";
}

// Sort fields
export type PenghunSortField =
  | "nama"
  | "tanggal_masuk"
  | "nama_kos"
  | "nomor_kamar";

// Pagination state
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}

// Stats
export interface PenghuniStats {
  total: number;
  aktif: number;
  booking: number;
  nonaktif: number;
}

// Sort options for UI
export const sortOptions: { value: PenghunSortField; label: string }[] = [
  { value: "nama", label: "Nama" },
  { value: "tanggal_masuk", label: "Tanggal Masuk" },
  { value: "nama_kos", label: "Nama Kos" },
  { value: "nomor_kamar", label: "Nomor Kamar" },
];

// Page size options
export const pageSizeOptions = [25, 50, 100];

// Status config for badges
export const statusConfig: Record<
  PenghuniDisplayStatus,
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "destructive";
    className: string;
  }
> = {
  aktif: {
    label: "Aktif",
    variant: "default",
    className: "bg-emerald-500 hover:bg-emerald-600 text-white",
  },
  booking: {
    label: "Booking",
    variant: "secondary",
    className: "bg-amber-500 hover:bg-amber-600 text-white",
  },
  nonaktif: {
    label: "Nonaktif",
    variant: "outline",
    className: "bg-slate-200 text-slate-600 hover:bg-slate-300",
  },
};

// Helper to determine display status
export function getDisplayStatus(
  penghuni: Penghuni,
  _kamarStatus?: string
): PenghuniDisplayStatus {
  // Now status comes directly from penghuni: aktif/booking/nonaktif
  if (penghuni.status === "booking" || penghuni.tipe_kontrak === "booking") {
    return "booking";
  }

  if (penghuni.status === "nonaktif" || penghuni.tanggal_keluar) {
    return "nonaktif";
  }

  if (penghuni.status === "aktif" || penghuni.tipe_kontrak === "aktif") {
    return "aktif";
  }

  // Default to nonaktif for penghuni without kontrak
  return "nonaktif";
}

// Helper to filter penghuni
export function filterPenghuni(
  list: PenghuniWithDisplay[],
  filters: PenghuniFilters
): PenghuniWithDisplay[] {
  return list.filter((p) => {
    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesSearch =
        p.nama.toLowerCase().includes(searchLower) ||
        p.kontak?.toLowerCase().includes(searchLower) ||
        p.email?.toLowerCase().includes(searchLower) ||
        p.nomor_kamar?.toLowerCase().includes(searchLower) ||
        p.nama_kos?.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (filters.status !== "all" && p.displayStatus !== filters.status) {
      return false;
    }

    // Kos filter
    if (filters.kosId !== "all" && p.kos_id !== filters.kosId) {
      return false;
    }

    return true;
  });
}

// Helper to sort penghuni
export function sortPenghuni(
  list: PenghuniWithDisplay[],
  sortBy: PenghunSortField,
  sortOrder: "asc" | "desc"
): PenghuniWithDisplay[] {
  return [...list].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "nama":
        comparison = a.nama.localeCompare(b.nama);
        break;
      case "tanggal_masuk":
        const dateA = a.tanggal_masuk ? new Date(a.tanggal_masuk).getTime() : 0;
        const dateB = b.tanggal_masuk ? new Date(b.tanggal_masuk).getTime() : 0;
        comparison = dateA - dateB;
        break;
      case "nama_kos":
        comparison = (a.nama_kos || "").localeCompare(b.nama_kos || "");
        break;
      case "nomor_kamar":
        comparison = (a.nomor_kamar || "").localeCompare(b.nomor_kamar || "");
        break;
    }

    return sortOrder === "asc" ? comparison : -comparison;
  });
}

// Helper to paginate
export function paginatePenghuni(
  list: PenghuniWithDisplay[],
  page: number,
  pageSize: number
): PenghuniWithDisplay[] {
  const start = (page - 1) * pageSize;
  return list.slice(start, start + pageSize);
}

// Calculate stats
export function calculateStats(list: PenghuniWithDisplay[]): PenghuniStats {
  return list.reduce(
    (acc, p) => {
      acc.total++;
      acc[p.displayStatus]++;
      return acc;
    },
    { total: 0, aktif: 0, booking: 0, nonaktif: 0 }
  );
}
