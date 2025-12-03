import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  kamarApi,
  kosApi,
  penghuniApi,
  kontrakApi,
  Kamar,
  Kos,
  KamarStats,
  Penghuni,
  KamarPaymentStatus,
} from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  DoorOpen,
  Home,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  ArrowRightLeft,
  User,
  Eye,
  Calendar,
  Phone,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  UserPlus,
  LogIn,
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

const statusOptions = [
  { value: "kosong", label: "Kosong", color: "success" as const },
  { value: "terisi", label: "Terisi", color: "warning" as const },
  { value: "booking", label: "Booking", color: "secondary" as const },
  { value: "maintenance", label: "Maintenance", color: "destructive" as const },
];

const tipeKamarOptions = [
  "Single",
  "Double",
  "Triple",
  "VIP",
  "Standard",
  "Deluxe",
];

export function KamarPage() {
  const { kosId: urlKosId } = useParams<{ kosId: string }>();
  const navigate = useNavigate();
  const { activeKos } = useAuthStore();
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [currentKos, setCurrentKos] = useState<Kos | null>(null);
  const [stats, setStats] = useState<KamarStats | null>(null);
  const [selectedKosId, setSelectedKosId] = useState<string>(urlKosId || "");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingKamar, setEditingKamar] = useState<Kamar | null>(null);
  const [deletingKamar, setDeletingKamar] = useState<Kamar | null>(null);
  const [saving, setSaving] = useState(false);

  // Penghuni state
  const [penghuniMap, setPenghuniMap] = useState<
    Record<string, Penghuni | null>
  >({});
  const [viewPenghuniDialogOpen, setViewPenghuniDialogOpen] = useState(false);
  const [selectedPenghuni, setSelectedPenghuni] = useState<Penghuni | null>(
    null
  );
  const [selectedKamarForView, setSelectedKamarForView] =
    useState<Kamar | null>(null);

  // Payment status state
  const [paymentStatusMap, setPaymentStatusMap] = useState<
    Record<string, KamarPaymentStatus>
  >({});

  // Booking dialog state
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [bookingKamar, setBookingKamar] = useState<Kamar | null>(null);
  const [bookingFormData, setBookingFormData] = useState({
    tanggal_booking: "",
    nama_booking: "",
    kontak_booking: "",
    catatan_booking: "",
  });

  // Check-in dialog state (booking/kosong -> terisi)
  const [checkinDialogOpen, setCheckinDialogOpen] = useState(false);
  const [checkinKamar, setCheckinKamar] = useState<Kamar | null>(null);
  const [checkinFormData, setCheckinFormData] = useState({
    nama: "",
    kontak: "",
    email: "",
    nik: "",
    tanggal_masuk: new Date().toISOString().split("T")[0],
    deposit: "",
    catatan: "",
  });

  // Status change confirmation dialog
  const [statusChangeDialogOpen, setStatusChangeDialogOpen] = useState(false);
  const [statusChangeKamar, setStatusChangeKamar] = useState<Kamar | null>(
    null
  );
  const [statusChangeTarget, setStatusChangeTarget] = useState<string>("");

  // Pindah kamar dialog state
  const [pindahKamarDialogOpen, setPindahKamarDialogOpen] = useState(false);
  const [pindahKamarData, setPindahKamarData] = useState<{
    kamar: Kamar;
    penghuni: Penghuni;
    kontrakId: string;
  } | null>(null);
  const [pindahKamarFormData, setPindahKamarFormData] = useState({
    kamar_id_baru: "",
    tanggal_pindah: new Date().toISOString().split("T")[0],
    deposit_baru: "",
    catatan: "",
  });

  // Form state
  const [formData, setFormData] = useState({
    kos_id: "",
    nomor_kamar: "",
    tipe: "",
    harga: "",
    fasilitas: "",
    status: "kosong",
  });

  useEffect(() => {
    loadKosList();
  }, []);

  useEffect(() => {
    // Priority: URL param > activeKos > first kos from list
    if (urlKosId) {
      setSelectedKosId(urlKosId);
    } else if (activeKos) {
      setSelectedKosId(activeKos.id);
    }
  }, [urlKosId, activeKos]);

  useEffect(() => {
    if (selectedKosId) {
      loadKamarData(selectedKosId);
      // Set current kos info
      const kos = kosList.find((k) => k.id === selectedKosId);
      setCurrentKos(kos || null);
    }
  }, [selectedKosId, kosList]);

  const loadKosList = async () => {
    try {
      const response = await kosApi.getAll();
      if (response.success && response.data) {
        setKosList(response.data);
        // Auto select first kos if no URL param and no active kos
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
        // Load penghuni for each kamar that is 'terisi'
        loadPenghuniForKamar(kamarRes.data);
      }
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (paymentRes.success && paymentRes.data) {
        // Create a map by kamar_id for easy lookup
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

    // Get penghuni for rooms that are 'terisi'
    const terisiKamar = kamarList.filter((k) => k.status === "terisi");

    await Promise.all(
      terisiKamar.map(async (kamar) => {
        try {
          const response = await penghuniApi.getByKamar(kamar.id);
          if (response.success) {
            penghuniData[kamar.id] = response.data;
          }
        } catch (error) {
          console.error(
            `Failed to load penghuni for kamar ${kamar.id}:`,
            error
          );
          penghuniData[kamar.id] = null;
        }
      })
    );

    setPenghuniMap(penghuniData);
  };

  const openViewPenghuniDialog = (kamar: Kamar) => {
    setSelectedKamarForView(kamar);
    setSelectedPenghuni(penghuniMap[kamar.id] || null);
    setViewPenghuniDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingKamar(null);
    setFormData({
      kos_id: selectedKosId,
      nomor_kamar: "",
      tipe: "",
      harga: "",
      fasilitas: "",
      status: "kosong",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (kamar: Kamar) => {
    setEditingKamar(kamar);
    setFormData({
      kos_id: kamar.kos_id,
      nomor_kamar: kamar.nomor_kamar,
      tipe: kamar.tipe || "",
      harga: kamar.harga.toString(),
      fasilitas: kamar.fasilitas || "",
      status: kamar.status,
    });
    setDialogOpen(true);
  };

  const openDeleteDialog = (kamar: Kamar) => {
    setDeletingKamar(kamar);
    setDeleteDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        kos_id: formData.kos_id,
        nomor_kamar: formData.nomor_kamar,
        tipe: formData.tipe || undefined,
        harga: parseFloat(formData.harga) || 0,
        fasilitas: formData.fasilitas || undefined,
        status: formData.status,
      };

      if (editingKamar) {
        const response = await kamarApi.update(editingKamar.id, payload);
        if (response.success) {
          await loadKamarData(selectedKosId);
          setDialogOpen(false);
        }
      } else {
        const response = await kamarApi.create(payload);
        if (response.success) {
          await loadKamarData(selectedKosId);
          setDialogOpen(false);
        }
      }
    } catch (error) {
      console.error("Failed to save kamar:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingKamar) return;
    setSaving(true);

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
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (kamar: Kamar, newStatus: string) => {
    // If changing to booking, open booking dialog
    if (newStatus === "booking") {
      openBookingDialog(kamar);
      return;
    }

    // If changing to terisi, open check-in dialog
    if (newStatus === "terisi") {
      openCheckinDialog(kamar);
      return;
    }

    // If changing from terisi to kosong/maintenance, show confirmation
    if (
      kamar.status === "terisi" &&
      (newStatus === "kosong" || newStatus === "maintenance")
    ) {
      setStatusChangeKamar(kamar);
      setStatusChangeTarget(newStatus);
      setStatusChangeDialogOpen(true);
      return;
    }

    // If changing from booking to kosong/maintenance, just confirm
    if (
      kamar.status === "booking" &&
      (newStatus === "kosong" || newStatus === "maintenance")
    ) {
      setStatusChangeKamar(kamar);
      setStatusChangeTarget(newStatus);
      setStatusChangeDialogOpen(true);
      return;
    }

    // Direct status update for other cases
    try {
      const response = await kamarApi.update(kamar.id, { status: newStatus });
      if (response.success) {
        await loadKamarData(selectedKosId);
      }
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  // Check-in handlers (booking/kosong -> terisi)
  const openCheckinDialog = (kamar: Kamar) => {
    setCheckinKamar(kamar);
    // Pre-fill from booking data if exists
    setCheckinFormData({
      nama: kamar.nama_booking || "",
      kontak: kamar.kontak_booking || "",
      email: "",
      nik: "",
      tanggal_masuk:
        kamar.tanggal_booking || new Date().toISOString().split("T")[0],
      deposit: "",
      catatan: kamar.catatan_booking || "",
    });
    setCheckinDialogOpen(true);
  };

  const handleCheckinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinKamar) return;
    setSaving(true);

    try {
      // Use kontrak API to assign penghuni to kamar
      const response = await kontrakApi.assignPenghuni({
        kamar_id: checkinKamar.id,
        tipe_kontrak: "aktif",
        tanggal_mulai:
          checkinFormData.tanggal_masuk ||
          new Date().toISOString().split("T")[0],
        nama: checkinFormData.nama,
        kontak: checkinFormData.kontak || undefined,
        email: checkinFormData.email || undefined,
        nik: checkinFormData.nik || undefined,
        deposit: checkinFormData.deposit
          ? parseFloat(checkinFormData.deposit)
          : undefined,
        catatan: checkinFormData.catatan || undefined,
      });

      if (response.success) {
        await loadKamarData(selectedKosId);
        setCheckinDialogOpen(false);
        setCheckinKamar(null);
      } else {
        alert(response.message || "Gagal membuat penghuni");
      }
    } catch (error) {
      console.error("Failed to check-in:", error);
      alert("Terjadi kesalahan saat check-in");
    } finally {
      setSaving(false);
    }
  };

  // Status change confirmation handler
  const handleConfirmStatusChange = async () => {
    if (!statusChangeKamar || !statusChangeTarget) return;
    setSaving(true);

    try {
      // If changing from terisi, we might want to checkout the penghuni first
      if (
        statusChangeKamar.status === "terisi" &&
        penghuniMap[statusChangeKamar.id]
      ) {
        // Update penghuni status to 'keluar' and clear kamar_id
        const penghuni = penghuniMap[statusChangeKamar.id];
        if (penghuni) {
          // We'll just update the kamar status - penghuni handling can be done separately
          // In a more complete system, we'd call a checkout API
        }
      }

      const response = await kamarApi.update(statusChangeKamar.id, {
        status: statusChangeTarget,
      });
      if (response.success) {
        await loadKamarData(selectedKosId);
        setStatusChangeDialogOpen(false);
        setStatusChangeKamar(null);
        setStatusChangeTarget("");
      }
    } catch (error) {
      console.error("Failed to change status:", error);
    } finally {
      setSaving(false);
    }
  };

  // Pindah Kamar handlers
  const openPindahKamarDialog = async (kamar: Kamar) => {
    // Get penghuni and kontrak info for this kamar
    const penghuni = penghuniMap[kamar.id];
    if (!penghuni) {
      alert("Penghuni tidak ditemukan untuk kamar ini");
      return;
    }

    try {
      // Get active kontrak for this kamar
      const kontrakRes = await kontrakApi.getByKamar(kamar.id);
      if (!kontrakRes.success || !kontrakRes.data) {
        alert("Kontrak aktif tidak ditemukan untuk kamar ini");
        return;
      }

      setPindahKamarData({
        kamar,
        penghuni,
        kontrakId: kontrakRes.data.id,
      });
      setPindahKamarFormData({
        kamar_id_baru: "",
        tanggal_pindah: new Date().toISOString().split("T")[0],
        deposit_baru: "",
        catatan: "",
      });
      setPindahKamarDialogOpen(true);
    } catch (error) {
      console.error("Failed to get kontrak:", error);
      alert("Gagal mengambil data kontrak");
    }
  };

  const handlePindahKamarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pindahKamarData || !pindahKamarFormData.kamar_id_baru) return;
    setSaving(true);

    try {
      const response = await kontrakApi.pindahKamar({
        kontrak_id: pindahKamarData.kontrakId,
        kamar_id_baru: pindahKamarFormData.kamar_id_baru,
        tanggal_pindah: pindahKamarFormData.tanggal_pindah,
        deposit_baru: pindahKamarFormData.deposit_baru
          ? parseFloat(pindahKamarFormData.deposit_baru)
          : undefined,
        catatan: pindahKamarFormData.catatan || undefined,
      });

      if (response.success) {
        await loadKamarData(selectedKosId);
        setPindahKamarDialogOpen(false);
        setPindahKamarData(null);
      } else {
        alert(response.message || "Gagal pindah kamar");
      }
    } catch (error) {
      console.error("Failed to pindah kamar:", error);
      alert("Terjadi kesalahan saat pindah kamar");
    } finally {
      setSaving(false);
    }
  };

  // Get available rooms for pindah kamar (kosong status, same kos)
  const getAvailableRoomsForPindah = () => {
    if (!pindahKamarData) return [];
    return kamarList.filter(
      (k) => k.status === "kosong" && k.id !== pindahKamarData.kamar.id
    );
  };

  // Booking handlers
  const openBookingDialog = (kamar: Kamar) => {
    setBookingKamar(kamar);
    setBookingFormData({
      tanggal_booking: kamar.tanggal_booking || "",
      nama_booking: kamar.nama_booking || "",
      kontak_booking: kamar.kontak_booking || "",
      catatan_booking: kamar.catatan_booking || "",
    });
    setBookingDialogOpen(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingKamar) return;
    setSaving(true);

    try {
      const response = await kamarApi.update(bookingKamar.id, {
        status: "booking",
        tanggal_booking: bookingFormData.tanggal_booking || undefined,
        nama_booking: bookingFormData.nama_booking || undefined,
        kontak_booking: bookingFormData.kontak_booking || undefined,
        catatan_booking: bookingFormData.catatan_booking || undefined,
      });
      if (response.success) {
        await loadKamarData(selectedKosId);
        setBookingDialogOpen(false);
        setBookingKamar(null);
      }
    } catch (error) {
      console.error("Failed to save booking:", error);
    } finally {
      setSaving(false);
    }
  };

  // Payment status helpers
  const getPaymentStatusBadge = (kamarId: string) => {
    const paymentStatus = paymentStatusMap[kamarId];
    if (!paymentStatus) return null;

    const statusConfig: Record<
      string,
      {
        label: string;
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: React.ReactNode;
      }
    > = {
      belum_ada_tagihan: {
        label: "Belum ada tagihan",
        variant: "outline",
        icon: <AlertCircle className="h-3 w-3" />,
      },
      belum_bayar: {
        label: "Belum bayar",
        variant: "destructive",
        icon: <AlertTriangle className="h-3 w-3" />,
      },
      sebagian_dibayar: {
        label: "Sebagian dibayar",
        variant: "secondary",
        icon: <CreditCard className="h-3 w-3" />,
      },
      menunggu_verifikasi: {
        label: "Menunggu verifikasi",
        variant: "secondary",
        icon: <Clock className="h-3 w-3" />,
      },
      lunas: {
        label: "Lunas",
        variant: "default",
        icon: <CheckCircle2 className="h-3 w-3" />,
      },
      telat: {
        label: "Telat bayar",
        variant: "destructive",
        icon: <AlertTriangle className="h-3 w-3" />,
      },
    };

    const config =
      statusConfig[paymentStatus.status_pembayaran] ||
      statusConfig.belum_ada_tagihan;

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant={config.variant}
              className="gap-1 text-xs cursor-help"
            >
              {config.icon}
              {config.label}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              <div>
                Bulan: {paymentStatus.bulan}/{paymentStatus.tahun}
              </div>
              {paymentStatus.total_tagihan > 0 && (
                <>
                  <div>
                    Tagihan: {formatCurrency(paymentStatus.total_tagihan)}
                  </div>
                  <div>
                    Dibayar: {formatCurrency(paymentStatus.total_dibayar)}
                  </div>
                </>
              )}
              {paymentStatus.jatuh_tempo && (
                <div>
                  Jatuh tempo:{" "}
                  {new Date(paymentStatus.jatuh_tempo).toLocaleDateString(
                    "id-ID"
                  )}
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = statusOptions.find((s) => s.value === status);
    return (
      <Badge variant={statusConfig?.color || "secondary"}>
        {statusConfig?.label || status}
      </Badge>
    );
  };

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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Back button when accessed from kos page */}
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
        <div className="flex items-center gap-4">
          {/* Show kos selector only when not accessed from URL */}
          {!urlKosId && (
            <Select value={selectedKosId} onValueChange={setSelectedKosId}>
              <SelectTrigger className="w-[200px]">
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
          <Button onClick={openCreateDialog} disabled={!selectedKosId}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Kamar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Kamar</CardTitle>
              <DoorOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Kosong</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.kosong}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Terisi</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.terisi}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Booking</CardTitle>
              <CalendarClock className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.booking || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Maintenance</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.maintenance}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Kamar Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : kamarList.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <DoorOpen className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">Belum ada Kamar</h3>
            <p className="text-muted-foreground">
              Mulai dengan menambahkan kamar pertama
            </p>
            <Button className="mt-4" onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Kamar
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Kamar</CardTitle>
            <CardDescription>
              {kosList.find((k) => k.id === selectedKosId)?.nama_kos}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Kamar</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Harga/Bulan</TableHead>
                  <TableHead>Penghuni / Booking</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pembayaran</TableHead>
                  <TableHead className="w-[120px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kamarList.map((kamar) => (
                  <TableRow key={kamar.id}>
                    <TableCell className="font-medium">
                      {kamar.nomor_kamar}
                    </TableCell>
                    <TableCell>{kamar.tipe || "-"}</TableCell>
                    <TableCell>{formatCurrency(kamar.harga)}</TableCell>
                    <TableCell>
                      {/* Terisi - Show Penghuni */}
                      {kamar.status === "terisi" && penghuniMap[kamar.id] ? (
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div className="text-sm">
                            <div className="font-medium">
                              {penghuniMap[kamar.id]?.nama}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {penghuniMap[kamar.id]?.kontak || "-"}
                            </div>
                          </div>
                        </div>
                      ) : kamar.status === "terisi" ? (
                        <span className="text-sm text-muted-foreground italic">
                          Memuat...
                        </span>
                      ) : kamar.status === "booking" ? (
                        /* Booking - Show Booking Info */
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-2 cursor-help">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                                  <Calendar className="h-4 w-4 text-blue-600" />
                                </div>
                                <div className="text-sm">
                                  <div className="font-medium text-blue-700">
                                    {kamar.nama_booking || "Booking"}
                                  </div>
                                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    <CalendarClock className="h-3 w-3" />
                                    {formatDate(kamar.tanggal_booking)}
                                  </div>
                                </div>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <div className="space-y-1 text-xs">
                                <div className="font-medium">Info Booking</div>
                                {kamar.nama_booking && (
                                  <div className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {kamar.nama_booking}
                                  </div>
                                )}
                                {kamar.kontak_booking && (
                                  <div className="flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {kamar.kontak_booking}
                                  </div>
                                )}
                                {kamar.tanggal_booking && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    Tgl masuk:{" "}
                                    {formatDate(kamar.tanggal_booking)}
                                  </div>
                                )}
                                {kamar.catatan_booking && (
                                  <div className="mt-1 pt-1 border-t text-muted-foreground">
                                    {kamar.catatan_booking}
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={kamar.status}
                        onValueChange={(value) =>
                          handleUpdateStatus(kamar, value)
                        }
                      >
                        <SelectTrigger className="w-[130px]">
                          {getStatusBadge(kamar.status)}
                        </SelectTrigger>
                        <SelectContent>
                          {statusOptions.map((status) => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {/* Payment Status - only for terisi */}
                      {kamar.status === "terisi" ? (
                        getPaymentStatusBadge(kamar.id)
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {/* Booking Action - for kosong rooms */}
                        {kamar.status === "kosong" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setBookingKamar(kamar);
                              setBookingFormData({
                                nama_booking: "",
                                kontak_booking: "",
                                tanggal_booking: "",
                                catatan_booking: "",
                              });
                              setBookingDialogOpen(true);
                            }}
                            title="Buat Booking"
                          >
                            <Calendar className="h-4 w-4 text-blue-600" />
                          </Button>
                        )}
                        {/* Edit Booking - for booking rooms */}
                        {kamar.status === "booking" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setBookingKamar(kamar);
                              setBookingFormData({
                                nama_booking: kamar.nama_booking || "",
                                kontak_booking: kamar.kontak_booking || "",
                                tanggal_booking: kamar.tanggal_booking || "",
                                catatan_booking: kamar.catatan_booking || "",
                              });
                              setBookingDialogOpen(true);
                            }}
                            title="Edit Booking"
                          >
                            <CalendarClock className="h-4 w-4 text-blue-600" />
                          </Button>
                        )}
                        {/* Check-in button - for booking and kosong rooms */}
                        {(kamar.status === "booking" ||
                          kamar.status === "kosong") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openCheckinDialog(kamar)}
                            title="Check-in Penghuni"
                            className="hover:bg-green-50"
                          >
                            <LogIn className="h-4 w-4 text-green-600" />
                          </Button>
                        )}
                        {kamar.status === "terisi" && penghuniMap[kamar.id] && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openViewPenghuniDialog(kamar)}
                              title="Lihat Detail Penghuni"
                            >
                              <Eye className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openPindahKamarDialog(kamar)}
                              title="Pindah Kamar"
                              className="hover:bg-orange-50"
                            >
                              <ArrowRightLeft className="h-4 w-4 text-orange-600" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(kamar)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteDialog(kamar)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingKamar ? "Edit Kamar" : "Tambah Kamar Baru"}
            </DialogTitle>
            <DialogDescription>
              {editingKamar
                ? "Perbarui informasi kamar"
                : "Tambahkan kamar baru ke kos"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nomor_kamar">Nomor Kamar *</Label>
                <Input
                  id="nomor_kamar"
                  value={formData.nomor_kamar}
                  onChange={(e) =>
                    setFormData({ ...formData, nomor_kamar: e.target.value })
                  }
                  placeholder="A1, 101, dst"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tipe">Tipe Kamar</Label>
                <Select
                  value={formData.tipe}
                  onValueChange={(value) =>
                    setFormData({ ...formData, tipe: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih tipe kamar" />
                  </SelectTrigger>
                  <SelectContent>
                    {tipeKamarOptions.map((tipe) => (
                      <SelectItem key={tipe} value={tipe}>
                        {tipe}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="harga">Harga Bulanan (Rp) *</Label>
                <Input
                  id="harga"
                  type="number"
                  value={formData.harga}
                  onChange={(e) =>
                    setFormData({ ...formData, harga: e.target.value })
                  }
                  placeholder="1500000"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fasilitas">
                  Fasilitas (pisahkan dengan koma)
                </Label>
                <Textarea
                  id="fasilitas"
                  value={formData.fasilitas}
                  onChange={(e) =>
                    setFormData({ ...formData, fasilitas: e.target.value })
                  }
                  placeholder="AC, Kasur, Lemari, Meja Belajar"
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingKamar ? "Simpan" : "Tambah"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Kamar</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus kamar "
              {deletingKamar?.nomor_kamar}"? Tindakan ini tidak dapat
              dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Penghuni Dialog */}
      <Dialog
        open={viewPenghuniDialogOpen}
        onOpenChange={setViewPenghuniDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Detail Penghuni - Kamar {selectedKamarForView?.nomor_kamar}
            </DialogTitle>
            <DialogDescription>
              Informasi penghuni yang menempati kamar ini
            </DialogDescription>
          </DialogHeader>
          {selectedPenghuni ? (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    {selectedPenghuni.nama}
                  </h3>
                  <Badge variant="default">Aktif</Badge>
                </div>
              </div>

              <div className="grid gap-3 rounded-lg border p-4">
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-sm text-muted-foreground">Kontak:</span>
                  <span className="col-span-2 text-sm font-medium">
                    {selectedPenghuni.kontak || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-sm text-muted-foreground">Email:</span>
                  <span className="col-span-2 text-sm font-medium">
                    {selectedPenghuni.email || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-sm text-muted-foreground">NIK:</span>
                  <span className="col-span-2 text-sm font-mono">
                    {selectedPenghuni.nik || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-sm text-muted-foreground">Masuk:</span>
                  <span className="col-span-2 text-sm font-medium">
                    {selectedPenghuni.tanggal_masuk
                      ? new Date(
                          selectedPenghuni.tanggal_masuk
                        ).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "-"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-sm text-muted-foreground">
                    Deposit:
                  </span>
                  <span className="col-span-2 text-sm font-medium">
                    {formatCurrency(selectedPenghuni.deposit || 0)}
                  </span>
                </div>
                {selectedPenghuni.catatan && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-sm text-muted-foreground">
                      Catatan:
                    </span>
                    <span className="col-span-2 text-sm">
                      {selectedPenghuni.catatan}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewPenghuniDialogOpen(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              {bookingKamar?.status === "booking"
                ? "Edit Booking"
                : "Buat Booking"}
            </DialogTitle>
            <DialogDescription>
              Booking kamar{" "}
              <span className="font-semibold">{bookingKamar?.nomor_kamar}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBookingSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nama_booking">Nama Calon Penghuni *</Label>
                <Input
                  id="nama_booking"
                  value={bookingFormData.nama_booking}
                  onChange={(e) =>
                    setBookingFormData({
                      ...bookingFormData,
                      nama_booking: e.target.value,
                    })
                  }
                  placeholder="Nama lengkap"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kontak_booking">Kontak</Label>
                <Input
                  id="kontak_booking"
                  value={bookingFormData.kontak_booking}
                  onChange={(e) =>
                    setBookingFormData({
                      ...bookingFormData,
                      kontak_booking: e.target.value,
                    })
                  }
                  placeholder="No. HP atau Email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tanggal_booking">Tanggal Masuk</Label>
                <Input
                  id="tanggal_booking"
                  type="date"
                  value={bookingFormData.tanggal_booking}
                  onChange={(e) =>
                    setBookingFormData({
                      ...bookingFormData,
                      tanggal_booking: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="catatan_booking">Catatan</Label>
                <Textarea
                  id="catatan_booking"
                  value={bookingFormData.catatan_booking}
                  onChange={(e) =>
                    setBookingFormData({
                      ...bookingFormData,
                      catatan_booking: e.target.value,
                    })
                  }
                  placeholder="Catatan tambahan (DP, permintaan khusus, dll)"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBookingDialogOpen(false)}
              >
                Batal
              </Button>
              {bookingKamar?.status === "booking" && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={async () => {
                    if (!bookingKamar) return;
                    try {
                      await kamarApi.update(bookingKamar.id, {
                        status: "kosong",
                        tanggal_booking: undefined,
                        nama_booking: undefined,
                        kontak_booking: undefined,
                        catatan_booking: undefined,
                      });
                      await loadKamarData(selectedKosId);
                      setBookingDialogOpen(false);
                      setBookingKamar(null);
                    } catch (error) {
                      console.error("Failed to cancel booking:", error);
                    }
                  }}
                >
                  Batalkan Booking
                </Button>
              )}
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Booking"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Check-in Dialog */}
      <Dialog open={checkinDialogOpen} onOpenChange={setCheckinDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="h-5 w-5 text-green-600" />
              Check-in Penghuni
            </DialogTitle>
            <DialogDescription>
              Check-in ke kamar{" "}
              <span className="font-semibold">{checkinKamar?.nomor_kamar}</span>
              {checkinKamar?.status === "booking" && (
                <span className="text-blue-600 ml-1">(dari Booking)</span>
              )}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCheckinSubmit}>
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
              <div className="space-y-2">
                <Label htmlFor="checkin_nama">Nama Penghuni *</Label>
                <Input
                  id="checkin_nama"
                  value={checkinFormData.nama}
                  onChange={(e) =>
                    setCheckinFormData({
                      ...checkinFormData,
                      nama: e.target.value,
                    })
                  }
                  placeholder="Nama lengkap"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="checkin_kontak">No. HP</Label>
                  <Input
                    id="checkin_kontak"
                    value={checkinFormData.kontak}
                    onChange={(e) =>
                      setCheckinFormData({
                        ...checkinFormData,
                        kontak: e.target.value,
                      })
                    }
                    placeholder="08xxxxxxxxxx"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkin_email">Email</Label>
                  <Input
                    id="checkin_email"
                    type="email"
                    value={checkinFormData.email}
                    onChange={(e) =>
                      setCheckinFormData({
                        ...checkinFormData,
                        email: e.target.value,
                      })
                    }
                    placeholder="email@example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkin_nik">NIK (KTP)</Label>
                <Input
                  id="checkin_nik"
                  value={checkinFormData.nik}
                  onChange={(e) =>
                    setCheckinFormData({
                      ...checkinFormData,
                      nik: e.target.value,
                    })
                  }
                  placeholder="16 digit NIK"
                  maxLength={16}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="checkin_tanggal">Tanggal Masuk</Label>
                  <Input
                    id="checkin_tanggal"
                    type="date"
                    value={checkinFormData.tanggal_masuk}
                    onChange={(e) =>
                      setCheckinFormData({
                        ...checkinFormData,
                        tanggal_masuk: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkin_deposit">Deposit (Rp)</Label>
                  <Input
                    id="checkin_deposit"
                    type="number"
                    value={checkinFormData.deposit}
                    onChange={(e) =>
                      setCheckinFormData({
                        ...checkinFormData,
                        deposit: e.target.value,
                      })
                    }
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkin_catatan">Catatan</Label>
                <Textarea
                  id="checkin_catatan"
                  value={checkinFormData.catatan}
                  onChange={(e) =>
                    setCheckinFormData({
                      ...checkinFormData,
                      catatan: e.target.value,
                    })
                  }
                  placeholder="Catatan tambahan"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCheckinDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-green-600 hover:bg-green-700"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Check-in
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Status Change Confirmation Dialog */}
      <AlertDialog
        open={statusChangeDialogOpen}
        onOpenChange={setStatusChangeDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Konfirmasi Perubahan Status
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Anda akan mengubah status kamar{" "}
                  <span className="font-semibold">
                    {statusChangeKamar?.nomor_kamar}
                  </span>{" "}
                  dari{" "}
                  <Badge variant="outline">{statusChangeKamar?.status}</Badge>{" "}
                  menjadi{" "}
                  <Badge
                    variant={
                      statusChangeTarget === "kosong"
                        ? "default"
                        : "destructive"
                    }
                  >
                    {statusChangeTarget}
                  </Badge>
                </p>
                {statusChangeKamar?.status === "terisi" && (
                  <p className="text-amber-600 text-sm">
                    ⚠️ Kamar ini sedang ditempati. Penghuni akan tetap tercatat
                    di sistem.
                  </p>
                )}
                {statusChangeKamar?.status === "booking" && (
                  <p className="text-amber-600 text-sm">
                    ⚠️ Data booking ({statusChangeKamar?.nama_booking}) akan
                    dihapus.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmStatusChange}
              disabled={saving}
              className={
                statusChangeTarget === "kosong"
                  ? ""
                  : "bg-destructive hover:bg-destructive/90"
              }
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Memproses...
                </>
              ) : (
                "Ya, Ubah Status"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Pindah Kamar Dialog */}
      <Dialog
        open={pindahKamarDialogOpen}
        onOpenChange={setPindahKamarDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-orange-600" />
              Pindah Kamar
            </DialogTitle>
            <DialogDescription>
              Pindahkan penghuni ke kamar lain yang kosong
            </DialogDescription>
          </DialogHeader>
          {pindahKamarData && (
            <form onSubmit={handlePindahKamarSubmit}>
              <div className="space-y-4 py-4">
                {/* Info Kamar Saat Ini */}
                <div className="rounded-md bg-muted p-3 space-y-2">
                  <div className="text-sm font-medium">Kamar Saat Ini</div>
                  <div className="flex items-center gap-2">
                    <DoorOpen className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">
                      {pindahKamarData.kamar.nomor_kamar}
                    </span>
                    {pindahKamarData.kamar.tipe && (
                      <Badge variant="outline">
                        {pindahKamarData.kamar.tipe}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    {pindahKamarData.penghuni.nama}
                  </div>
                </div>

                {/* Pilih Kamar Baru */}
                <div className="space-y-2">
                  <Label htmlFor="kamar_id_baru">Kamar Tujuan *</Label>
                  <Select
                    value={pindahKamarFormData.kamar_id_baru}
                    onValueChange={(value) =>
                      setPindahKamarFormData({
                        ...pindahKamarFormData,
                        kamar_id_baru: value,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih kamar tujuan" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableRoomsForPindah().length === 0 ? (
                        <SelectItem value="_none" disabled>
                          Tidak ada kamar kosong
                        </SelectItem>
                      ) : (
                        getAvailableRoomsForPindah().map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            {room.nomor_kamar} {room.tipe && `(${room.tipe})`} -
                            Rp {room.harga.toLocaleString("id-ID")}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {getAvailableRoomsForPindah().length === 0 && (
                    <p className="text-xs text-amber-600">
                      Tidak ada kamar kosong yang tersedia di kos ini
                    </p>
                  )}
                </div>

                {/* Tanggal Pindah */}
                <div className="space-y-2">
                  <Label htmlFor="tanggal_pindah">Tanggal Pindah *</Label>
                  <Input
                    id="tanggal_pindah"
                    type="date"
                    value={pindahKamarFormData.tanggal_pindah}
                    onChange={(e) =>
                      setPindahKamarFormData({
                        ...pindahKamarFormData,
                        tanggal_pindah: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                {/* Deposit Baru (Optional) */}
                <div className="space-y-2">
                  <Label htmlFor="deposit_baru">Deposit Baru (Opsional)</Label>
                  <Input
                    id="deposit_baru"
                    type="number"
                    value={pindahKamarFormData.deposit_baru}
                    onChange={(e) =>
                      setPindahKamarFormData({
                        ...pindahKamarFormData,
                        deposit_baru: e.target.value,
                      })
                    }
                    placeholder="Kosongkan jika tidak ada deposit tambahan"
                  />
                </div>

                {/* Catatan */}
                <div className="space-y-2">
                  <Label htmlFor="catatan_pindah">Catatan (Opsional)</Label>
                  <Textarea
                    id="catatan_pindah"
                    value={pindahKamarFormData.catatan}
                    onChange={(e) =>
                      setPindahKamarFormData({
                        ...pindahKamarFormData,
                        catatan: e.target.value,
                      })
                    }
                    placeholder="Alasan pindah kamar, dll"
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPindahKamarDialogOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={saving || !pindahKamarFormData.kamar_id_baru}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Pindahkan
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
