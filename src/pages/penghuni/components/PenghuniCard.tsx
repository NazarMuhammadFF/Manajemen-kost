import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Phone,
  Mail,
  Home,
  Building,
  Calendar,
  Eye,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PenghuniWithDisplay, statusConfig } from "../types";

interface PenghuniCardProps {
  penghuni: PenghuniWithDisplay;
  onViewProfile: (penghuni: PenghuniWithDisplay) => void;
}

export function PenghuniCard({ penghuni, onViewProfile }: PenghuniCardProps) {
  const status = statusConfig[penghuni.displayStatus];

  // Get initials for avatar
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

  // Truncate text
  const truncate = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + "...";
  };

  return (
    <Card
      className={cn(
        "group relative overflow-hidden transition-all hover:shadow-md cursor-pointer",
        "border-l-4",
        penghuni.displayStatus === "aktif" && "border-l-emerald-500",
        penghuni.displayStatus === "booking" && "border-l-amber-500",
        penghuni.displayStatus === "nonaktif" && "border-l-slate-400"
      )}
      onClick={() => onViewProfile(penghuni)}
    >
      <CardContent className="p-4">
        {/* Header: Avatar + Name + Status */}
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12 shrink-0">
            <AvatarFallback
              className={cn(
                "text-sm font-medium",
                penghuni.displayStatus === "aktif" &&
                  "bg-emerald-100 text-emerald-700",
                penghuni.displayStatus === "booking" &&
                  "bg-amber-100 text-amber-700",
                penghuni.displayStatus === "nonaktif" &&
                  "bg-slate-100 text-slate-600"
              )}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base truncate">
                {penghuni.nama}
              </h3>
              <Badge className={cn("shrink-0 text-xs", status.className)}>
                {status.label}
              </Badge>
            </div>

            {/* Contact Info */}
            <div className="mt-1 space-y-0.5">
              {penghuni.kontak && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Phone className="h-3 w-3" />
                  <span>{penghuni.kontak}</span>
                </div>
              )}
              {penghuni.email && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        <span className="truncate">
                          {truncate(penghuni.email, 20)}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>{penghuni.email}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="my-3 border-t" />

        {/* Room & Kos Info */}
        <div className="space-y-2">
          {penghuni.nomor_kamar ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-sm">
                <Home className="h-4 w-4 text-primary" />
                <span className="font-medium">
                  Kamar {penghuni.nomor_kamar}
                </span>
              </div>
              {penghuni.nama_kos && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Building className="h-3 w-3" />
                  <span>{penghuni.nama_kos}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Home className="h-4 w-4" />
              <span className="italic">Belum assign kamar</span>
            </div>
          )}

          {/* Entry Date */}
          {penghuni.tanggal_masuk && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>Masuk: {formatDate(penghuni.tanggal_masuk)}</span>
            </div>
          )}

          {/* Deposit */}
          {penghuni.deposit > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CreditCard className="h-3 w-3" />
              <span>Deposit: {formatCurrency(penghuni.deposit)}</span>
            </div>
          )}
        </div>

        {/* Hover Action */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="sm" variant="secondary" className="gap-1.5 shadow-sm">
            <Eye className="h-4 w-4" />
            Lihat Detail
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
