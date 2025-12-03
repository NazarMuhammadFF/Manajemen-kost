import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  User,
  Phone,
  Mail,
  CreditCard,
  Calendar,
  Home,
  Building,
  Pencil,
  Trash2,
  LogOut,
  ArrowRightLeft,
  FileText,
  Loader2,
  Clock,
  IdCard,
  History,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { penghuniApi, kontrakApi, KontrakPenghuni } from "@/services/api";
import { PenghuniWithDisplay, statusConfig } from "../types";

interface PenghuniProfileSheetProps {
  penghuni: PenghuniWithDisplay | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (penghuni: PenghuniWithDisplay) => void;
  onCheckout: (penghuni: PenghuniWithDisplay) => void;
  onMoveRoom: (penghuni: PenghuniWithDisplay) => void;
  onCheckin?: (penghuni: PenghuniWithDisplay) => void;
  onDeleted: () => void;
}

// Kontrak status config
const kontrakStatusConfig: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
  }
> = {
  aktif: {
    label: "Aktif",
    icon: CheckCircle2,
    className: "bg-emerald-100 text-emerald-700",
  },
  booking: {
    label: "Booking",
    icon: AlertCircle,
    className: "bg-amber-100 text-amber-700",
  },
  selesai: {
    label: "Selesai",
    icon: CheckCircle2,
    className: "bg-slate-100 text-slate-600",
  },
  dibatalkan: {
    label: "Dibatalkan",
    icon: XCircle,
    className: "bg-red-100 text-red-700",
  },
};

export function PenghuniProfileSheet({
  penghuni,
  open,
  onOpenChange,
  onEdit,
  onCheckout,
  onMoveRoom,
  onCheckin,
  onDeleted,
}: PenghuniProfileSheetProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [kontrakHistory, setKontrakHistory] = useState<KontrakPenghuni[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load kontrak history when sheet opens
  useEffect(() => {
    if (open && penghuni) {
      loadKontrakHistory();
    }
  }, [open, penghuni?.id]);

  const loadKontrakHistory = async () => {
    if (!penghuni) return;
    setLoadingHistory(true);
    try {
      const response = await kontrakApi.getByPenghuni(penghuni.id);
      if (response.success && response.data) {
        setKontrakHistory(response.data);
      }
    } catch (error) {
      console.error("Failed to load kontrak history:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (!penghuni) return null;

  const status = statusConfig[penghuni.displayStatus];

  // Get initials
  const initials = penghuni.nama
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Format date
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Format short date
  const formatShortDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Calculate duration
  const calculateDuration = () => {
    if (!penghuni.tanggal_masuk) return null;
    const start = new Date(penghuni.tanggal_masuk);
    const end = penghuni.tanggal_keluar
      ? new Date(penghuni.tanggal_keluar)
      : new Date();
    const months = Math.floor(
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );
    const days = Math.floor(
      ((end.getTime() - start.getTime()) % (1000 * 60 * 60 * 24 * 30)) /
        (1000 * 60 * 60 * 24)
    );
    if (months > 0) {
      return `${months} bulan ${days > 0 ? `${days} hari` : ""}`;
    }
    return `${days} hari`;
  };

  const handleDelete = async () => {
    // Check if penghuni has active kontrak
    if (
      penghuni.displayStatus === "aktif" ||
      penghuni.displayStatus === "booking"
    ) {
      alert(
        "Tidak dapat menghapus penghuni yang masih memiliki kontrak aktif. Lakukan checkout terlebih dahulu."
      );
      setDeleteDialogOpen(false);
      return;
    }

    setDeleting(true);
    try {
      const response = await penghuniApi.delete(penghuni.id);
      if (response.success) {
        setDeleteDialogOpen(false);
        onOpenChange(false);
        onDeleted();
      } else {
        alert(response.message || "Gagal menghapus penghuni");
      }
    } catch (error) {
      console.error("Failed to delete penghuni:", error);
      alert("Terjadi kesalahan saat menghapus penghuni");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
          {/* Header with colored banner */}
          <div
            className={cn(
              "px-6 pt-6 pb-4",
              penghuni.displayStatus === "aktif" && "bg-emerald-50",
              penghuni.displayStatus === "booking" && "bg-amber-50",
              penghuni.displayStatus === "nonaktif" && "bg-slate-100"
            )}
          >
            <SheetHeader>
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16 shrink-0 border-2 border-white shadow-sm">
                  <AvatarFallback
                    className={cn(
                      "text-lg font-semibold",
                      penghuni.displayStatus === "aktif" &&
                        "bg-emerald-200 text-emerald-800",
                      penghuni.displayStatus === "booking" &&
                        "bg-amber-200 text-amber-800",
                      penghuni.displayStatus === "nonaktif" &&
                        "bg-slate-200 text-slate-700"
                    )}
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <SheetTitle className="text-xl truncate">
                      {penghuni.nama}
                    </SheetTitle>
                    <Badge className={cn("shrink-0", status.className)}>
                      {status.label}
                    </Badge>
                  </div>
                  <SheetDescription className="text-sm">
                    {penghuni.nomor_kamar
                      ? `Kamar ${penghuni.nomor_kamar} • ${
                          penghuni.nama_kos || "Unknown Kos"
                        }`
                      : "Belum assign kamar"}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
          </div>

          {/* Scrollable Content */}
          <ScrollArea className="flex-1 px-6">
            <div className="py-4 space-y-4">
              {/* Contact Info Card */}
              <Card>
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    Informasi Kontak
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Phone */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        Telepon
                      </div>
                      <p className="text-sm font-medium">
                        {penghuni.kontak || "-"}
                      </p>
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        Email
                      </div>
                      <p className="text-sm font-medium break-all">
                        {penghuni.email || "-"}
                      </p>
                    </div>

                    {/* NIK */}
                    <div className="col-span-2 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <IdCard className="h-3 w-3" />
                        NIK
                      </div>
                      <p className="text-sm font-mono">{penghuni.nik || "-"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Room Info Card */}
              <Card>
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Home className="h-4 w-4 text-primary" />
                    Informasi Kamar
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Room Number */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Home className="h-3 w-3" />
                        Kamar
                      </div>
                      <p className="text-sm font-medium">
                        {penghuni.nomor_kamar || "-"}
                      </p>
                    </div>

                    {/* Kos Name */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Building className="h-3 w-3" />
                        Kos
                      </div>
                      <p className="text-sm font-medium">
                        {penghuni.nama_kos || "-"}
                      </p>
                    </div>

                    {/* Entry Date */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        Tanggal Masuk
                      </div>
                      <p className="text-sm font-medium">
                        {penghuni.tanggal_masuk
                          ? formatShortDate(penghuni.tanggal_masuk)
                          : "-"}
                      </p>
                    </div>

                    {/* Exit Date / Duration */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {penghuni.tanggal_keluar ? "Tanggal Keluar" : "Durasi"}
                      </div>
                      <p className="text-sm font-medium">
                        {penghuni.tanggal_keluar
                          ? formatShortDate(penghuni.tanggal_keluar)
                          : calculateDuration() || "-"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Financial Card */}
              <Card>
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-primary" />
                    Informasi Keuangan
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Deposit
                    </span>
                    <span className="text-lg font-semibold text-primary">
                      {formatCurrency(penghuni.deposit)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Notes Card */}
              {penghuni.catatan && (
                <Card>
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      Catatan
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0">
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {penghuni.catatan}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Kontrak History Card */}
              <Card>
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" />
                    Riwayat Kontrak
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0">
                  {loadingHistory ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : kontrakHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Belum ada riwayat kontrak
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {kontrakHistory.map((kontrak) => {
                        const statusCfg =
                          kontrakStatusConfig[kontrak.tipe_kontrak] ||
                          kontrakStatusConfig.selesai;
                        const StatusIcon = statusCfg.icon;
                        return (
                          <div
                            key={kontrak.id}
                            className={cn(
                              "p-3 rounded-lg border",
                              kontrak.tipe_kontrak === "aktif" &&
                                "border-emerald-200 bg-emerald-50/50",
                              kontrak.tipe_kontrak === "booking" &&
                                "border-amber-200 bg-amber-50/50",
                              kontrak.tipe_kontrak === "selesai" &&
                                "border-slate-200 bg-slate-50/50",
                              kontrak.tipe_kontrak === "dibatalkan" &&
                                "border-red-200 bg-red-50/50"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <Home className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium text-sm">
                                  Kamar {kontrak.nomor_kamar}
                                </span>
                                {kontrak.nama_kos && (
                                  <span className="text-xs text-muted-foreground">
                                    • {kontrak.nama_kos}
                                  </span>
                                )}
                              </div>
                              <Badge
                                variant="secondary"
                                className={cn("text-xs", statusCfg.className)}
                              >
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusCfg.label}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                              <div>
                                <span className="text-muted-foreground">
                                  Mulai:{" "}
                                </span>
                                <span className="text-foreground">
                                  {formatShortDate(kontrak.tanggal_mulai)}
                                </span>
                              </div>
                              {kontrak.tanggal_selesai && (
                                <div>
                                  <span className="text-muted-foreground">
                                    Selesai:{" "}
                                  </span>
                                  <span className="text-foreground">
                                    {formatShortDate(kontrak.tanggal_selesai)}
                                  </span>
                                </div>
                              )}
                              {kontrak.deposit > 0 && (
                                <div className="col-span-2">
                                  <span className="text-muted-foreground">
                                    Deposit:{" "}
                                  </span>
                                  <span className="text-foreground font-medium">
                                    {formatCurrency(kontrak.deposit)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Metadata */}
              <div className="text-xs text-muted-foreground space-y-1 pt-2">
                <p>Dibuat: {formatDate(penghuni.created_at)}</p>
                <p>Diperbarui: {formatDate(penghuni.updated_at)}</p>
              </div>
            </div>
          </ScrollArea>

          {/* Quick Actions for Booking */}
          {penghuni.displayStatus === "booking" && (
            <>
              <Separator />
              <div className="px-6 py-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Aksi Cepat
                </p>
                <div className="flex gap-2">
                  {onCheckin && (
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => onCheckin(penghuni)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Check-in
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => onCheckout(penghuni)}
                  >
                    <XCircle className="h-4 w-4" />
                    Batalkan Booking
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Quick Actions for Active */}
          {penghuni.displayStatus === "aktif" && (
            <>
              <Separator />
              <div className="px-6 py-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Aksi Cepat
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => onMoveRoom(penghuni)}
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    Pindah Kamar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    onClick={() => onCheckout(penghuni)}
                  >
                    <LogOut className="h-4 w-4" />
                    Checkout
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Footer Actions */}
          <Separator />
          <div className="px-6 py-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => onEdit(penghuni)}
            >
              <Pencil className="h-4 w-4" />
              Edit Data
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Penghuni?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda yakin ingin menghapus penghuni "{penghuni.nama}"? Tindakan
              ini tidak dapat dibatalkan dan akan menghapus semua data terkait.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
