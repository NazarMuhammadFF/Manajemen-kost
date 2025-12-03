import { useState } from "react";
import { Kamar, Penghuni, kamarApi } from "@/services/api";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LogOut, User, Calendar, CreditCard } from "lucide-react";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kamar: Kamar | null;
  penghuni: Penghuni | null;
  onSuccess: () => void;
}

export function CheckoutDialog({
  open,
  onOpenChange,
  kamar,
  penghuni,
  onSuccess,
}: CheckoutDialogProps) {
  const [saving, setSaving] = useState(false);
  const [tanggalKeluar, setTanggalKeluar] = useState(
    new Date().toISOString().split("T")[0]
  );

  const handleCheckout = async () => {
    if (!kamar || !penghuni) return;
    setSaving(true);

    try {
      // 1. Update penghuni status to 'keluar' and set tanggal_keluar
      // Note: This assumes you have an update endpoint that handles this
      // For now, we'll just update the kamar status

      // Update kamar status to kosong
      const response = await kamarApi.update(kamar.id, {
        status: "kosong",
      });

      if (response.success) {
        // TODO: Update penghuni with tanggal_keluar and status = 'keluar'
        // await penghuniApi.checkout(penghuni.id, { tanggal_keluar: tanggalKeluar });

        onSuccess();
        onOpenChange(false);
      }
    } catch (error) {
      console.error("Failed to checkout:", error);
    } finally {
      setSaving(false);
    }
  };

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

  if (!kamar || !penghuni) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
              <LogOut className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <span>Check-out Penghuni</span>
              <p className="text-sm font-normal text-muted-foreground">
                Kamar {kamar.nomor_kamar}
              </p>
            </div>
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4 pt-2">
              {/* Penghuni Info */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{penghuni.nama}</p>
                  <p className="text-xs text-muted-foreground">
                    Masuk: {formatDate(penghuni.tanggal_masuk)}
                  </p>
                </div>
              </div>

              {/* Deposit Info */}
              {penghuni.deposit > 0 && (
                <div className="flex items-center justify-between p-3 rounded-lg border bg-amber-50 border-amber-200">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-amber-600" />
                    <span className="text-sm text-amber-700">Deposit</span>
                  </div>
                  <span className="font-semibold text-amber-700">
                    {formatCurrency(penghuni.deposit)}
                  </span>
                </div>
              )}

              {/* Tanggal Keluar */}
              <div className="space-y-2">
                <Label
                  htmlFor="tanggal_keluar"
                  className="flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Tanggal Keluar
                </Label>
                <Input
                  id="tanggal_keluar"
                  type="date"
                  value={tanggalKeluar}
                  onChange={(e) => setTanggalKeluar(e.target.value)}
                />
              </div>

              <p className="text-sm text-muted-foreground">
                Status kamar akan berubah menjadi <strong>Kosong</strong>{" "}
                setelah check-out.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleCheckout}
            disabled={saving}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <LogOut className="h-4 w-4 mr-2" />
                Check-out
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
