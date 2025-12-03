import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  penghuniApi,
  kosApi,
  kamarApi,
  seedApi,
  Kos,
  Kamar,
} from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Plus,
  Loader2,
  Users,
  UserCheck,
  Clock,
  UserX,
  LayoutGrid,
  List,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  Database,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PenghuniWithDisplay,
  PenghuniFilters,
  PaginationState,
  filterPenghuni,
  sortPenghuni,
  paginatePenghuni,
  calculateStats,
  getDisplayStatus,
} from "./types";
import {
  PenghuniCard,
  PenghuniProfileSheet,
  PenghuniFormDialog,
  PenghuniFilterBar,
  PenghuniTable,
} from "./components";

// Stats Card Component
interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  className?: string;
  onClick?: () => void;
  active?: boolean;
}

function StatsCard({
  title,
  value,
  icon,
  className,
  onClick,
  active,
}: StatsCardProps) {
  return (
    <Card
      className={cn(
        "cursor-pointer transition-all hover:shadow-md",
        active && "ring-2 ring-primary",
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <div className="p-2 rounded-full bg-muted">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PenghuniPage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const isSuperAdmin = currentUser?.is_super_admin ?? false;

  // Data state
  const [allPenghuni, setAllPenghuni] = useState<PenghuniWithDisplay[]>([]);
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View state
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");

  // Filter state
  const [filters, setFilters] = useState<PenghuniFilters>({
    search: "",
    status: "all",
    kosId: "all",
    sortBy: "nama",
    sortOrder: "asc",
  });

  // Pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    pageSize: 25,
    total: 0,
  });

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingPenghuni, setEditingPenghuni] =
    useState<PenghuniWithDisplay | null>(null);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [selectedPenghuni, setSelectedPenghuni] =
    useState<PenghuniWithDisplay | null>(null);

  // Load data
  useEffect(() => {
    if (!isSuperAdmin) {
      setError(
        "Anda tidak memiliki akses ke halaman ini. Hanya Super Admin yang dapat mengakses."
      );
      setLoading(false);
      return;
    }
    loadData();
  }, [isSuperAdmin]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [penghuniRes, kosRes] = await Promise.all([
        penghuniApi.getAll(),
        kosApi.getAll(),
      ]);

      if (penghuniRes.success && penghuniRes.data) {
        // Load kamar data to get kos_id for each penghuni
        const kamarIds = [
          ...new Set(
            penghuniRes.data
              .filter((p) => p.kamar_id)
              .map((p) => p.kamar_id as string)
          ),
        ];
        const kamarMapTemp: Record<string, Kamar> = {};

        // Load kamar data in parallel (batch of 10)
        for (let i = 0; i < kamarIds.length; i += 10) {
          const batch = kamarIds.slice(i, i + 10);
          const results = await Promise.all(
            batch.map((id) => kamarApi.getById(id).catch(() => null))
          );
          results.forEach((res, idx) => {
            if (res?.success && res.data) {
              kamarMapTemp[batch[idx]] = res.data;
            }
          });
        }

        // Transform to PenghuniWithDisplay
        const withDisplay: PenghuniWithDisplay[] = penghuniRes.data.map((p) => {
          const kamar = p.kamar_id ? kamarMapTemp[p.kamar_id] : undefined;
          return {
            ...p,
            displayStatus: getDisplayStatus(p, kamar?.status),
            kos_id: kamar?.kos_id,
          };
        });
        setAllPenghuni(withDisplay);
      }

      if (kosRes.success && kosRes.data) {
        setKosList(kosRes.data);
      }
    } catch (err) {
      console.error("Failed to load data:", err);
      setError("Gagal memuat data. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Filtered & sorted penghuni
  const { filteredPenghuni, paginatedPenghuni, stats } = useMemo(() => {
    // Filter
    const filtered = filterPenghuni(allPenghuni, filters);

    // Sort
    const sorted = sortPenghuni(filtered, filters.sortBy, filters.sortOrder);

    // Calculate stats
    const stats = calculateStats(allPenghuni);

    // Paginate
    const paginated = paginatePenghuni(
      sorted,
      pagination.page,
      pagination.pageSize
    );

    return {
      filteredPenghuni: sorted,
      paginatedPenghuni: paginated,
      stats,
    };
  }, [allPenghuni, filters, pagination.page, pagination.pageSize]);

  // Update total when filtered changes
  useEffect(() => {
    setPagination((prev) => ({
      ...prev,
      total: filteredPenghuni.length,
      page: 1, // Reset to first page when filters change
    }));
  }, [filteredPenghuni.length, filters]);

  // Handlers
  const handleViewProfile = useCallback((penghuni: PenghuniWithDisplay) => {
    setSelectedPenghuni(penghuni);
    setProfileSheetOpen(true);
  }, []);

  const handleEdit = useCallback((penghuni: PenghuniWithDisplay) => {
    setEditingPenghuni(penghuni);
    setFormDialogOpen(true);
    setProfileSheetOpen(false);
  }, []);

  const handleCreate = useCallback(() => {
    setEditingPenghuni(null);
    setFormDialogOpen(true);
  }, []);

  const handleCheckout = useCallback((penghuni: PenghuniWithDisplay) => {
    // TODO: Implement checkout dialog
    console.log("Checkout:", penghuni);
    alert("Fitur checkout akan diimplementasikan di modul Kamar");
  }, []);

  const handleMoveRoom = useCallback((penghuni: PenghuniWithDisplay) => {
    // TODO: Implement move room dialog
    console.log("Move room:", penghuni);
    alert("Fitur pindah kamar akan diimplementasikan");
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  }, []);

  const handlePageSizeChange = useCallback((pageSize: number) => {
    setPagination((prev) => ({ ...prev, pageSize, page: 1 }));
  }, []);

  const handleStatusFilterClick = useCallback(
    (status: PenghuniFilters["status"]) => {
      setFilters((prev) => ({
        ...prev,
        status: prev.status === status ? "all" : status,
      }));
    },
    []
  );

  // Access denied
  if (!isSuperAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Penghuni</h1>
          <p className="text-muted-foreground">Kelola data penghuni kos</p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Akses Ditolak</AlertTitle>
          <AlertDescription>
            Halaman ini hanya dapat diakses oleh Super Admin.
            <Button
              variant="link"
              className="p-0 h-auto ml-1"
              onClick={() => navigate("/")}
            >
              Kembali ke Dashboard
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Manajemen Penghuni</h1>
            <p className="text-muted-foreground">
              Kelola data penghuni kos dari semua lokasi
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Seed Data Buttons - Development Only */}
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              if (confirm("Hapus semua data penghuni?")) {
                setLoading(true);
                try {
                  const res = await seedApi.clearPenghuni();
                  if (res.success) {
                    alert("Data penghuni berhasil dihapus!");
                    loadData();
                  } else {
                    alert("Gagal menghapus data: " + res.message);
                  }
                } catch (err) {
                  alert("Error: " + err);
                } finally {
                  setLoading(false);
                }
              }
            }}
            disabled={loading}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Clear Data
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              if (confirm("Generate 70 data penghuni baru?")) {
                setLoading(true);
                try {
                  const res = await seedApi.seedPenghuni();
                  if (res.success) {
                    alert(res.data || "Berhasil membuat data penghuni!");
                    loadData();
                  } else {
                    alert("Gagal seed data: " + res.message);
                  }
                } catch (err) {
                  alert("Error: " + err);
                } finally {
                  setLoading(false);
                }
              }
            }}
            disabled={loading}
            className="text-blue-600 hover:text-blue-700"
          >
            <Database className="mr-2 h-4 w-4" />
            Seed 70 Data
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Penghuni
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard
              title="Total Penghuni"
              value={stats.total}
              icon={<Users className="h-5 w-5 text-slate-600" />}
              onClick={() => handleStatusFilterClick("all")}
              active={filters.status === "all"}
            />
            <StatsCard
              title="Aktif"
              value={stats.aktif}
              icon={<UserCheck className="h-5 w-5 text-emerald-600" />}
              className="border-l-4 border-l-emerald-500"
              onClick={() => handleStatusFilterClick("aktif")}
              active={filters.status === "aktif"}
            />
            <StatsCard
              title="Booking"
              value={stats.booking}
              icon={<Clock className="h-5 w-5 text-amber-600" />}
              className="border-l-4 border-l-amber-500"
              onClick={() => handleStatusFilterClick("booking")}
              active={filters.status === "booking"}
            />
            <StatsCard
              title="Nonaktif"
              value={stats.nonaktif}
              icon={<UserX className="h-5 w-5 text-slate-500" />}
              className="border-l-4 border-l-slate-400"
              onClick={() => handleStatusFilterClick("nonaktif")}
              active={filters.status === "nonaktif"}
            />
          </div>

          {/* Filter Bar */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <PenghuniFilterBar
                  filters={filters}
                  onFiltersChange={setFilters}
                  kosList={kosList}
                  totalFiltered={filteredPenghuni.length}
                  totalAll={allPenghuni.length}
                />

                {/* View Mode Toggle */}
                <div className="flex items-center gap-1 ml-4">
                  <Button
                    variant={viewMode === "grid" ? "default" : "outline"}
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setViewMode("grid")}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "table" ? "default" : "outline"}
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setViewMode("table")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Content */}
          {viewMode === "grid" ? (
            // Grid View
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedPenghuni.length === 0 ? (
                <div className="col-span-full py-16 text-center text-muted-foreground">
                  Tidak ada penghuni yang ditemukan
                </div>
              ) : (
                paginatedPenghuni.map((p) => (
                  <PenghuniCard
                    key={p.id}
                    penghuni={p}
                    onViewProfile={handleViewProfile}
                  />
                ))
              )}
            </div>
          ) : (
            // Table View
            <PenghuniTable
              penghuni={paginatedPenghuni}
              pagination={pagination}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onViewProfile={handleViewProfile}
            />
          )}

          {/* Grid Pagination (for grid view) */}
          {viewMode === "grid" &&
            filteredPenghuni.length > pagination.pageSize && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Halaman {pagination.page} dari{" "}
                  {Math.ceil(filteredPenghuni.length / pagination.pageSize)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={
                    pagination.page >=
                    Math.ceil(filteredPenghuni.length / pagination.pageSize)
                  }
                >
                  Next
                </Button>
              </div>
            )}
        </>
      )}

      {/* Profile Sheet */}
      <PenghuniProfileSheet
        penghuni={selectedPenghuni}
        open={profileSheetOpen}
        onOpenChange={setProfileSheetOpen}
        onEdit={handleEdit}
        onCheckout={handleCheckout}
        onMoveRoom={handleMoveRoom}
        onDeleted={loadData}
      />

      {/* Form Dialog */}
      <PenghuniFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        penghuni={editingPenghuni}
        kosList={kosList}
        onSuccess={loadData}
      />
    </div>
  );
}
