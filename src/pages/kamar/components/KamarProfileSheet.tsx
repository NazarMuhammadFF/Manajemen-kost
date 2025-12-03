import { useState } from "react";
import { Kamar, Penghuni, KamarPaymentStatus, kamarApi } from "@/services/api";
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
  DoorOpen,
  User,
  Calendar,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  Phone,
  Mail,
  CreditCard,
  Clock,
  Wrench,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Home,
  ArrowRightLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KamarProfileSheetProps {
  kamar: Kamar | null;
  penghuni: Penghuni | null;
  paymentStatus: KamarPaymentStatus | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (kamar: Kamar) => void;
  onBooking: (kamar: Kamar) => void;
  onCheckin: (kamar: Kamar) => void;
  onCheckout: (kamar: Kamar, penghuni: Penghuni) => void;
  onPindahKamar: (kamar: Kamar, penghuni: Penghuni) => void;
  onDelete: (kamar: Kamar) => void;
  onRefresh: () => void;
}

const statusConfig = {
  kosong: {
    label: "Kosong",
    color: "bg-emerald-500",
    variant: "default" as const,
    icon: DoorOpen,
  },
  terisi: {
    label: "Terisi",
    color: "bg-blue-500",
    variant: "default" as const,
    icon: User,
  },
  booking: {
    label: "Booking",
    color: "bg-amber-500",
    variant: "secondary" as const,
    icon: Calendar,
  },
  maintenance: {
    label: "Maintenance",
    color: "bg-red-500",
    variant: "destructive" as const,
    icon: Wrench,
  },
};

const paymentStatusConfig: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: React.ElementType;
  }
> = {
  belum_ada_tagihan: {
    label: "Belum ada tagihan",
    variant: "outline",
    icon: AlertCircle,
  },
  belum_bayar: {
    label: "Belum bayar",
    variant: "destructive",
    icon: AlertTriangle,
  },
  sebagian_dibayar: {
    label: "Sebagian dibayar",
    variant: "secondary",
    icon: CreditCard,
  },
  menunggu_verifikasi: {
    label: "Menunggu verifikasi",
    variant: "secondary",
    icon: Clock,
  },
  lunas: {
    label: "Lunas",
    variant: "default",
    icon: CheckCircle2,
  },
  telat: {
    label: "Telat bayar",
    variant: "destructive",
    icon: AlertTriangle,
  },
};

export function KamarProfileSheet({
  kamar,
  penghuni,
  paymentStatus,
  open,
  onOpenChange,
  onEdit,
  onBooking,
  onCheckin,
  onCheckout,
  onPindahKamar,
  onDelete,
  onRefresh,
}: KamarProfileSheetProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cancelBookingDialogOpen, setCancelBookingDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!kamar) return null;

  const status = statusConfig[kamar.status] || statusConfig.kosong;
  const StatusIcon = status.icon;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const handleCancelBooking = async () => {
    setLoading(true);
    try {
      await kamarApi.update(kamar.id, {
        status: "kosong",
        tanggal_booking: undefined,
        nama_booking: undefined,
        kontak_booking: undefined,
        catatan_booking: undefined,
      });
      onRefresh();
      setCancelBookingDialogOpen(false);
    } catch (error) {
      console.error("Failed to cancel booking:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      onDelete(kamar);
      setDeleteDialogOpen(false);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to delete:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get quick actions based on status
  const getQuickActions = () => {
    const actions: React.ReactNode[] = [];

    if (kamar.status === "kosong") {
      actions.push(
        <Button
          key="booking"
          variant="outline"
          className="flex-1"
          onClick={() => onBooking(kamar)}
        >
          <Calendar className="h-4 w-4 mr-2" />
          Booking
        </Button>,
        <Button
          key="checkin"
          className="flex-1 bg-emerald-600 hover:bg-emerald-700"
          onClick={() => onCheckin(kamar)}
        >
          <LogIn className="h-4 w-4 mr-2" />
          Check-in
        </Button>
      );
    }

    if (kamar.status === "booking") {
      actions.push(
        <Button
          key="edit-booking"
          variant="outline"
          className="flex-1"
          onClick={() => onBooking(kamar)}
        >
          <CalendarClock className="h-4 w-4 mr-2" />
          Edit Booking
        </Button>,
        <Button
          key="checkin"
          className="flex-1 bg-emerald-600 hover:bg-emerald-700"
          onClick={() => onCheckin(kamar)}
        >
          <LogIn className="h-4 w-4 mr-2" />
          Check-in
        </Button>
      );
    }

    if (kamar.status === "terisi" && penghuni) {
      actions.push(
        <Button
          key="pindah"
          variant="outline"
          className="flex-1 text-orange-600 border-orange-300 hover:bg-orange-50"
          onClick={() => onPindahKamar(kamar, penghuni)}
        >
          <ArrowRightLeft className="h-4 w-4 mr-2" />
          Pindah Kamar
        </Button>,
        <Button
          key="checkout"
          variant="outline"
          className="flex-1 text-amber-600 border-amber-300 hover:bg-amber-50"
          onClick={() => onCheckout(kamar, penghuni)}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Check-out
        </Button>
      );
    }

    if (kamar.status === "maintenance") {
      actions.push(
        <Button
          key="set-available"
          className="flex-1"
          onClick={async () => {
            setLoading(true);
            try {
              await kamarApi.update(kamar.id, { status: "kosong" });
              onRefresh();
            } finally {
              setLoading(false);
            }
          }}
        >
          <CheckCircle2 className="h-4 w-4 mr-2" />
          Set Tersedia
        </Button>
      );
    }

    return actions;
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
          {/* Header */}
          <div className={cn("p-6 pb-4", status.color, "text-white")}>
            <SheetHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                  <StatusIcon className="h-7 w-7" />
                </div>
                <div>
                  <SheetTitle className="text-2xl font-bold text-white">
                    Kamar {kamar.nomor_kamar}
                  </SheetTitle>
                  <SheetDescription className="text-white/80">
                    {kamar.tipe || "Standard"} • {status.label}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
          </div>

          {/* Content */}
          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {/* Quick Actions */}
              <div className="flex gap-2">{getQuickActions()}</div>

              {/* Price & Info Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Home className="h-4 w-4" />
                    Informasi Kamar
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Harga</span>
                    <span className="font-semibold text-lg">
                      {formatCurrency(kamar.harga)}
                      <span className="text-xs font-normal text-muted-foreground">
                        /bulan
                      </span>
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Tipe</span>
                    <span className="font-medium">
                      {kamar.tipe || "Standard"}
                    </span>
                  </div>
                  {kamar.fasilitas && (
                    <>
                      <Separator />
                      <div>
                        <span className="text-sm text-muted-foreground block mb-2">
                          Fasilitas
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {kamar.fasilitas.split(",").map((f, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-xs"
                            >
                              {f.trim()}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Penghuni Card (if terisi) */}
              {kamar.status === "terisi" && penghuni && (
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Penghuni Aktif
                      </CardTitle>
                      {paymentStatus && (
                        <Badge
                          variant={
                            paymentStatusConfig[paymentStatus.status_pembayaran]
                              ?.variant || "outline"
                          }
                          className="text-xs"
                        >
                          {paymentStatusConfig[paymentStatus.status_pembayaran]
                            ?.label || "Unknown"}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{penghuni.nama}</p>
                        <p className="text-xs text-muted-foreground">
                          Masuk: {formatDate(penghuni.tanggal_masuk)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{penghuni.kontak || "-"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">
                          {penghuni.email || "-"}
                        </span>
                      </div>
                    </div>

                    {penghuni.deposit > 0 && (
                      <div className="p-3 rounded-lg bg-muted/50">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">
                            Deposit
                          </span>
                          <span className="font-semibold">
                            {formatCurrency(penghuni.deposit)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Payment Status Detail */}
                    {paymentStatus && paymentStatus.total_tagihan > 0 && (
                      <div className="p-3 rounded-lg border space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Tagihan Bulan Ini
                          </span>
                          <span className="font-medium">
                            {formatCurrency(paymentStatus.total_tagihan)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Dibayar</span>
                          <span className="font-medium text-emerald-600">
                            {formatCurrency(paymentStatus.total_dibayar)}
                          </span>
                        </div>
                        {paymentStatus.jatuh_tempo && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              Jatuh Tempo
                            </span>
                            <span className="font-medium">
                              {formatDate(paymentStatus.jatuh_tempo)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Booking Card (if booking) */}
              {kamar.status === "booking" && (
                <Card className="border-amber-200 bg-amber-50/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2 text-amber-700">
                      <Calendar className="h-4 w-4" />
                      Info Booking
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                        <User className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-semibold">
                          {kamar.nama_booking || "Belum ada nama"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {kamar.kontak_booking || "Tidak ada kontak"}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-white border">
                      <div className="flex items-center gap-2 text-sm">
                        <CalendarClock className="h-4 w-4 text-amber-600" />
                        <span className="text-muted-foreground">
                          Tanggal Masuk:
                        </span>
                        <span className="font-medium">
                          {formatDate(kamar.tanggal_booking)}
                        </span>
                      </div>
                    </div>

                    {kamar.catatan_booking && (
                      <div className="p-3 rounded-lg bg-white border text-sm">
                        <p className="text-muted-foreground mb-1">Catatan:</p>
                        <p>{kamar.catatan_booking}</p>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => setCancelBookingDialogOpen(true)}
                    >
                      Batalkan Booking
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Maintenance Card */}
              {kamar.status === "maintenance" && (
                <Card className="border-red-200 bg-red-50/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                        <Wrench className="h-6 w-6 text-red-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-red-700">
                          Sedang Maintenance
                        </p>
                        <p className="text-sm text-red-600/80">
                          Kamar tidak tersedia untuk disewakan
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Additional Info */}
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Dibuat: {formatDate(kamar.created_at)}</p>
                <p>Diperbarui: {formatDate(kamar.updated_at)}</p>
              </div>
            </div>
          </ScrollArea>

          {/* Footer Actions */}
          <div className="border-t p-4 bg-muted/30">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onEdit(kamar)}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Edit Kamar
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Hapus Kamar?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menghapus kamar{" "}
              <span className="font-semibold">{kamar.nomor_kamar}</span>.
              Tindakan ini tidak dapat dibatalkan.
              {kamar.status === "terisi" && (
                <span className="block mt-2 text-red-600">
                  ⚠️ Kamar ini sedang ditempati!
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Booking Confirmation */}
      <AlertDialog
        open={cancelBookingDialogOpen}
        onOpenChange={setCancelBookingDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Booking?</AlertDialogTitle>
            <AlertDialogDescription>
              Booking untuk{" "}
              <span className="font-semibold">{kamar.nama_booking}</span> akan
              dibatalkan. Data booking akan dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelBooking}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Ya, Batalkan"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
