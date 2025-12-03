import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  kamarApi,
  kosApi,
  penghuniApi,
  Kamar,
  Kos,
  KamarStats,
  Penghuni,
  KamarPaymentStatus,
} from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Loader2,
  DoorOpen,
  Home,
  User,
  Calendar,
  Wrench,
  Search,
  LayoutGrid,
  List,
  ArrowLeft,
  Filter,
  RefreshCw,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Import custom components
import {
  KamarCard,
  KamarProfileSheet,
  KamarFormDialog,
  BookingDialog,
  CheckinDialog,
  CheckoutDialog,
  PindahKamarDialog,
} from "./components";

// Stats Card Component
interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  percentage?: number;
}

function StatsCard({
  title,
  value,
  icon: Icon,
  color,
  bgColor,
  percentage,
}: StatsCardProps) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${bgColor}`}
          >
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
          <div className="flex-1">
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{title}</p>
          </div>
          {percentage !== undefined && (
            <Badge variant="secondary" className="text-xs">
              {percentage}%
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function KamarPageNew() {
  const { kosId: urlKosId } = useParams<{ kosId: string }>();
  const navigate = useNavigate();
  const { activeKos } = useAuthStore();

  // Data state
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [currentKos, setCurrentKos] = useState<Kos | null>(null);
  const [stats, setStats] = useState<KamarStats | null>(null);
  const [penghuniMap, setPenghuniMap] = useState<
    Record<string, Penghuni | null>
  >({});
  const [paymentStatusMap, setPaymentStatusMap] = useState<
    Record<string, KamarPaymentStatus>
  >({});

  // UI state
  const [selectedKosId, setSelectedKosId] = useState<string>(urlKosId || "");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Dialog state
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [selectedKamar, setSelectedKamar] = useState<Kamar | null>(null);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingKamar, setEditingKamar] = useState<Kamar | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [bookingKamar, setBookingKamar] = useState<Kamar | null>(null);
  const [checkinDialogOpen, setCheckinDialogOpen] = useState(false);
  const [checkinKamar, setCheckinKamar] = useState<Kamar | null>(null);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [checkoutKamar, setCheckoutKamar] = useState<Kamar | null>(null);
  const [checkoutPenghuni, setCheckoutPenghuni] = useState<Penghuni | null>(
    null
  );
  const [pindahKamarDialogOpen, setPindahKamarDialogOpen] = useState(false);
  const [pindahKamarKamar, setPindahKamarKamar] = useState<Kamar | null>(null);
  const [pindahKamarPenghuni, setPindahKamarPenghuni] =
    useState<Penghuni | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingKamar, setDeletingKamar] = useState<Kamar | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Effects
  useEffect(() => {
    loadKosList();
  }, []);

  useEffect(() => {
    if (urlKosId) {
      setSelectedKosId(urlKosId);
    } else if (activeKos) {
      setSelectedKosId(activeKos.id);
    }
  }, [urlKosId, activeKos]);

  useEffect(() => {
    if (selectedKosId) {
      loadKamarData(selectedKosId);
      const kos = kosList.find((k) => k.id === selectedKosId);
      setCurrentKos(kos || null);
    }
  }, [selectedKosId, kosList]);

  // Data loading functions
  const loadKosList = async () => {
    try {
      const response = await kosApi.getAll();
      if (response.success && response.data) {
        setKosList(response.data);
        if (!urlKosId && !activeKos && response.data.length > 0) {
          setSelectedKosId(response.data[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to load kos list:", error);
    }
  };

  const loadKamarData = async (kosId: string) => {
    setLoading(true);
    try {
      const [kamarRes, statsRes, paymentRes] = await Promise.all([
        kamarApi.getByKos(kosId),
        kamarApi.getStats(kosId),
        kamarApi.getPaymentStatus(kosId),
      ]);

      if (kamarRes.success && kamarRes.data) {
        setKamarList(kamarRes.data);
        loadPenghuniForKamar(kamarRes.data);
      }
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (paymentRes.success && paymentRes.data) {
        const paymentMap: Record<string, KamarPaymentStatus> = {};
        paymentRes.data.forEach((status) => {
          paymentMap[status.kamar_id] = status;
        });
        setPaymentStatusMap(paymentMap);
      }
    } catch (error) {
      console.error("Failed to load kamar data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadPenghuniForKamar = async (kamarList: Kamar[]) => {
    const penghuniData: Record<string, Penghuni | null> = {};
    const terisiKamar = kamarList.filter((k) => k.status === "terisi");

    await Promise.all(
      terisiKamar.map(async (kamar) => {
        try {
          const response = await penghuniApi.getByKamar(kamar.id);
          if (response.success) {
            penghuniData[kamar.id] = response.data;
          }
        } catch (error) {
          penghuniData[kamar.id] = null;
        }
      })
    );

    setPenghuniMap(penghuniData);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadKamarData(selectedKosId);
    setRefreshing(false);
  };

  // Filtered kamar list
  const filteredKamarList = useMemo(() => {
    return kamarList.filter((kamar) => {
      const matchesSearch =
        kamar.nomor_kamar.toLowerCase().includes(searchQuery.toLowerCase()) ||
        kamar.tipe?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        penghuniMap[kamar.id]?.nama
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || kamar.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [kamarList, searchQuery, statusFilter, penghuniMap]);

  // Handlers
  const handleViewProfile = (kamar: Kamar) => {
    setSelectedKamar(kamar);
    setProfileSheetOpen(true);
  };

  const handleEdit = (kamar: Kamar) => {
    setEditingKamar(kamar);
    setFormDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const handleBooking = (kamar: Kamar) => {
    setBookingKamar(kamar);
    setBookingDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const handleCheckin = (kamar: Kamar) => {
    setCheckinKamar(kamar);
    setCheckinDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const handleCheckout = (kamar: Kamar, penghuni: Penghuni) => {
    setCheckoutKamar(kamar);
    setCheckoutPenghuni(penghuni);
    setCheckoutDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const handlePindahKamar = (kamar: Kamar, penghuni: Penghuni) => {
    setPindahKamarKamar(kamar);
    setPindahKamarPenghuni(penghuni);
    setPindahKamarDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const handleDelete = (kamar: Kamar) => {
    setDeletingKamar(kamar);
    setDeleteDialogOpen(true);
    setProfileSheetOpen(false);
  };

  const confirmDelete = async () => {
    if (!deletingKamar) return;
    setDeleting(true);
    try {
      const response = await kamarApi.delete(deletingKamar.id);
      if (response.success) {
        await loadKamarData(selectedKosId);
        setDeleteDialogOpen(false);
        setDeletingKamar(null);
      } else {
        alert(response.message);
      }
    } catch (error) {
      console.error("Failed to delete kamar:", error);
    } finally {
      setDeleting(false);
    }
  };

  const handleSuccess = async () => {
    await loadKamarData(selectedKosId);
    // Update selected kamar if profile sheet is open
    if (selectedKamar) {
      const updated = kamarList.find((k) => k.id === selectedKamar.id);
      if (updated) setSelectedKamar(updated);
    }
  };

  // Empty state
  if (kosList.length === 0 && !loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Kamar</h1>
          <p className="text-muted-foreground">Kelola kamar di setiap kos</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Home className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">Belum ada Kos</h3>
            <p className="text-muted-foreground">
              Tambahkan kos terlebih dahulu untuk mengelola kamar
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {urlKosId && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/kos")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div>
            <h1 className="text-2xl font-bold">
              {currentKos
                ? `Kamar - ${currentKos.nama_kos}`
                : "Manajemen Kamar"}
            </h1>
            <p className="text-muted-foreground">
              {currentKos?.alamat || "Kelola kamar di setiap kos"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!urlKosId && (
            <Select value={selectedKosId} onValueChange={setSelectedKosId}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Pilih Kos" />
              </SelectTrigger>
              <SelectContent>
                {kosList.map((kos) => (
                  <SelectItem key={kos.id} value={kos.id}>
                    {kos.nama_kos}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </Button>
          <Button
            onClick={() => {
              setEditingKamar(null);
              setFormDialogOpen(true);
            }}
            disabled={!selectedKosId}
          >
            <Plus className="h-4 w-4 mr-2" />
            Tambah Kamar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
          <StatsCard
            title="Total Kamar"
            value={stats.total}
            icon={Home}
            color="text-gray-600"
            bgColor="bg-gray-100"
          />
          <StatsCard
            title="Kosong"
            value={stats.kosong}
            icon={DoorOpen}
            color="text-emerald-600"
            bgColor="bg-emerald-100"
          />
          <StatsCard
            title="Terisi"
            value={stats.terisi}
            icon={User}
            color="text-blue-600"
            bgColor="bg-blue-100"
            percentage={stats.okupansi}
          />
          <StatsCard
            title="Booking"
            value={stats.booking}
            icon={Calendar}
            color="text-amber-600"
            bgColor="bg-amber-100"
          />
          <StatsCard
            title="Maintenance"
            value={stats.maintenance}
            icon={Wrench}
            color="text-red-600"
            bgColor="bg-red-100"
          />
        </div>
      )}

      {/* Filters & View Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari kamar, penghuni..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="kosong">Kosong</SelectItem>
              <SelectItem value="terisi">Terisi</SelectItem>
              <SelectItem value="booking">Booking</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1 border rounded-lg p-1">
          <Button
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("grid")}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("list")}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredKamarList.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <DoorOpen className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">
              {searchQuery || statusFilter !== "all"
                ? "Tidak ada kamar yang cocok"
                : "Belum ada kamar"}
            </h3>
            <p className="text-muted-foreground text-center">
              {searchQuery || statusFilter !== "all"
                ? "Coba ubah filter atau kata kunci pencarian"
                : "Tambahkan kamar baru untuk memulai"}
            </p>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        /* Grid View */
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredKamarList.map((kamar) => (
            <KamarCard
              key={kamar.id}
              kamar={kamar}
              penghuni={penghuniMap[kamar.id]}
              paymentStatus={paymentStatusMap[kamar.id]}
              onViewProfile={handleViewProfile}
            />
          ))}
        </div>
      ) : (
        /* List View */
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {filteredKamarList.map((kamar) => (
                <div
                  key={kamar.id}
                  className="flex items-center gap-4 p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => handleViewProfile(kamar)}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      kamar.status === "kosong"
                        ? "bg-emerald-100 text-emerald-600"
                        : kamar.status === "terisi"
                        ? "bg-blue-100 text-blue-600"
                        : kamar.status === "booking"
                        ? "bg-amber-100 text-amber-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {kamar.status === "kosong" ? (
                      <DoorOpen className="h-5 w-5" />
                    ) : kamar.status === "terisi" ? (
                      <User className="h-5 w-5" />
                    ) : kamar.status === "booking" ? (
                      <Calendar className="h-5 w-5" />
                    ) : (
                      <Wrench className="h-5 w-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{kamar.nomor_kamar}</span>
                      <Badge variant="outline" className="text-xs">
                        {kamar.tipe || "Standard"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {kamar.status === "terisi" && penghuniMap[kamar.id]
                        ? penghuniMap[kamar.id]?.nama
                        : kamar.status === "booking" && kamar.nama_booking
                        ? `Booking: ${kamar.nama_booking}`
                        : kamar.status.charAt(0).toUpperCase() +
                          kamar.status.slice(1)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        minimumFractionDigits: 0,
                      }).format(kamar.harga)}
                    </p>
                    <p className="text-xs text-muted-foreground">/bulan</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile Sheet */}
      <KamarProfileSheet
        kamar={selectedKamar}
        penghuni={selectedKamar ? penghuniMap[selectedKamar.id] : null}
        paymentStatus={
          selectedKamar ? paymentStatusMap[selectedKamar.id] : null
        }
        open={profileSheetOpen}
        onOpenChange={setProfileSheetOpen}
        onEdit={handleEdit}
        onBooking={handleBooking}
        onCheckin={handleCheckin}
        onCheckout={handleCheckout}
        onPindahKamar={handlePindahKamar}
        onDelete={handleDelete}
        onRefresh={handleSuccess}
      />

      {/* Form Dialog */}
      <KamarFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        kamar={editingKamar}
        kosId={selectedKosId}
        onSuccess={handleSuccess}
      />

      {/* Booking Dialog */}
      <BookingDialog
        open={bookingDialogOpen}
        onOpenChange={setBookingDialogOpen}
        kamar={bookingKamar}
        onSuccess={handleSuccess}
      />

      {/* Check-in Dialog */}
      <CheckinDialog
        open={checkinDialogOpen}
        onOpenChange={setCheckinDialogOpen}
        kamar={checkinKamar}
        onSuccess={handleSuccess}
      />

      {/* Check-out Dialog */}
      <CheckoutDialog
        open={checkoutDialogOpen}
        onOpenChange={setCheckoutDialogOpen}
        kamar={checkoutKamar}
        penghuni={checkoutPenghuni}
        onSuccess={handleSuccess}
      />

      {/* Pindah Kamar Dialog */}
      <PindahKamarDialog
        open={pindahKamarDialogOpen}
        onOpenChange={setPindahKamarDialogOpen}
        kamar={pindahKamarKamar}
        penghuni={pindahKamarPenghuni}
        kosId={selectedKosId}
        onSuccess={handleSuccess}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Kamar?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menghapus kamar{" "}
              <span className="font-semibold">
                {deletingKamar?.nomor_kamar}
              </span>
              . Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Hapus"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
