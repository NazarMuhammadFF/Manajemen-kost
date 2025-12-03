import { Kamar, Penghuni, KamarPaymentStatus } from "@/services/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DoorOpen,
  User,
  Calendar,
  Eye,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Wrench,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KamarCardProps {
  kamar: Kamar;
  penghuni?: Penghuni | null;
  paymentStatus?: KamarPaymentStatus | null;
  onViewProfile: (kamar: Kamar) => void;
}

const statusConfig = {
  kosong: {
    label: "Kosong",
    color: "bg-emerald-500",
    bgLight: "bg-emerald-50 border-emerald-200",
    icon: DoorOpen,
    textColor: "text-emerald-700",
  },
  terisi: {
    label: "Terisi",
    color: "bg-blue-500",
    bgLight: "bg-blue-50 border-blue-200",
    icon: User,
    textColor: "text-blue-700",
  },
  booking: {
    label: "Booking",
    color: "bg-amber-500",
    bgLight: "bg-amber-50 border-amber-200",
    icon: Calendar,
    textColor: "text-amber-700",
  },
  maintenance: {
    label: "Maintenance",
    color: "bg-red-500",
    bgLight: "bg-red-50 border-red-200",
    icon: Wrench,
    textColor: "text-red-700",
  },
};

const paymentStatusConfig: Record<
  string,
  { label: string; color: string; icon: React.ElementType }
> = {
  belum_ada_tagihan: {
    label: "Belum ada tagihan",
    color: "text-gray-500",
    icon: AlertCircle,
  },
  belum_bayar: {
    label: "Belum bayar",
    color: "text-red-600",
    icon: AlertTriangle,
  },
  sebagian_dibayar: {
    label: "Sebagian",
    color: "text-amber-600",
    icon: CreditCard,
  },
  menunggu_verifikasi: {
    label: "Verifikasi",
    color: "text-blue-600",
    icon: Clock,
  },
  lunas: {
    label: "Lunas",
    color: "text-emerald-600",
    icon: CheckCircle2,
  },
  telat: {
    label: "Telat",
    color: "text-red-600",
    icon: AlertTriangle,
  },
};

export function KamarCard({
  kamar,
  penghuni,
  paymentStatus,
  onViewProfile,
}: KamarCardProps) {
  const status = statusConfig[kamar.status] || statusConfig.kosong;
  const StatusIcon = status.icon;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const PaymentBadge = () => {
    if (kamar.status !== "terisi" || !paymentStatus) return null;

    const config =
      paymentStatusConfig[paymentStatus.status_pembayaran] ||
      paymentStatusConfig.belum_ada_tagihan;
    const Icon = config.icon;

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                config.color
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{config.label}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            <div className="space-y-1">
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
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <Card
      className={cn(
        "group relative overflow-hidden transition-all duration-200 hover:shadow-md cursor-pointer border-2",
        status.bgLight
      )}
      onClick={() => onViewProfile(kamar)}
    >
      {/* Status indicator strip */}
      <div className={cn("absolute top-0 left-0 right-0 h-1", status.color)} />

      <CardContent className="p-4 pt-5">
        {/* Header: Nomor Kamar & Status */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg",
                status.color,
                "text-white"
              )}
            >
              <StatusIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-none">
                {kamar.nomor_kamar}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {kamar.tipe || "Standard"}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn("text-xs font-medium", status.textColor)}
          >
            {status.label}
          </Badge>
        </div>

        {/* Price */}
        <div className="mb-3">
          <p className="text-sm font-semibold text-foreground">
            {formatCurrency(kamar.harga)}
            <span className="text-xs font-normal text-muted-foreground">
              /bulan
            </span>
          </p>
        </div>

        {/* Penghuni Info (if terisi) */}
        {kamar.status === "terisi" && penghuni && (
          <div className="flex items-center gap-2 p-2 rounded-md bg-background/80 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <User className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{penghuni.nama}</p>
              <p className="text-xs text-muted-foreground truncate">
                {penghuni.kontak || "Tidak ada kontak"}
              </p>
            </div>
          </div>
        )}

        {/* Booking Info (if booking) */}
        {kamar.status === "booking" && kamar.nama_booking && (
          <div className="flex items-center gap-2 p-2 rounded-md bg-background/80 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
              <Calendar className="h-4 w-4 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {kamar.nama_booking}
              </p>
              <p className="text-xs text-muted-foreground">
                {kamar.tanggal_booking
                  ? new Date(kamar.tanggal_booking).toLocaleDateString(
                      "id-ID",
                      {
                        day: "numeric",
                        month: "short",
                      }
                    )
                  : "Tanggal belum ditentukan"}
              </p>
            </div>
          </div>
        )}

        {/* Footer: Payment Status & View Button */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-dashed">
          <PaymentBadge />
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              onViewProfile(kamar);
            }}
          >
            <Eye className="h-3.5 w-3.5 mr-1" />
            Lihat Detail
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
