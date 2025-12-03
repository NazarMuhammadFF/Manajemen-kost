import { useState, useEffect } from "react";
import { Kamar, Penghuni, kontrakApi, kamarApi } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { ArrowRightLeft, DoorOpen, User, Loader2 } from "lucide-react";

interface PindahKamarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kamar: Kamar | null;
  penghuni: Penghuni | null;
  kosId: string;
  onSuccess: () => void;
}

export function PindahKamarDialog({
  open,
  onOpenChange,
  kamar,
  penghuni,
  kosId,
  onSuccess,
}: PindahKamarDialogProps) {
  const [loading, setLoading] = useState(false);
  const [availableRooms, setAvailableRooms] = useState<Kamar[]>([]);
  const [formData, setFormData] = useState({
    kamar_id_baru: "",
    tanggal_pindah: new Date().toISOString().split("T")[0],
    deposit_baru: "",
    catatan: "",
  });

  // Load available rooms when dialog opens
  useEffect(() => {
    if (open && kosId) {
      loadAvailableRooms();
    }
  }, [open, kosId]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setFormData({
        kamar_id_baru: "",
        tanggal_pindah: new Date().toISOString().split("T")[0],
        deposit_baru: "",
        catatan: "",
      });
    }
  }, [open]);

  const loadAvailableRooms = async () => {
    try {
      const response = await kamarApi.getByKos(kosId);
      if (response.success && response.data) {
        // Filter only kosong rooms and exclude current room
        const emptyRooms = response.data.filter(
          (k) => k.status === "kosong" && k.id !== kamar?.id
        );
        setAvailableRooms(emptyRooms);
      }
    } catch (error) {
      console.error("Failed to load rooms:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kamar || !penghuni || !formData.kamar_id_baru) return;

    setLoading(true);
    try {
      // Get kontrak for this kamar
      const kontrakRes = await kontrakApi.getByKamar(kamar.id);
      if (!kontrakRes.success || !kontrakRes.data) {
        alert("Kontrak aktif tidak ditemukan untuk kamar ini");
        return;
      }

      const response = await kontrakApi.pindahKamar({
        kontrak_id: kontrakRes.data.id,
        kamar_id_baru: formData.kamar_id_baru,
        tanggal_pindah: formData.tanggal_pindah,
        deposit_baru: formData.deposit_baru
          ? parseFloat(formData.deposit_baru)
          : undefined,
        catatan: formData.catatan || undefined,
      });

      if (response.success) {
        onSuccess();
        onOpenChange(false);
      } else {
        alert(response.message || "Gagal pindah kamar");
      }
    } catch (error) {
      console.error("Failed to pindah kamar:", error);
      alert("Terjadi kesalahan saat pindah kamar");
    } finally {
      setLoading(false);
    }
  };

  if (!kamar || !penghuni) return null;

  const selectedRoom = availableRooms.find(
    (r) => r.id === formData.kamar_id_baru
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Info Kamar Saat Ini */}
            <div className="rounded-md bg-muted p-3 space-y-2">
              <div className="text-sm font-medium">Kamar Saat Ini</div>
              <div className="flex items-center gap-2">
                <DoorOpen className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{kamar.nomor_kamar}</span>
                {kamar.tipe && <Badge variant="outline">{kamar.tipe}</Badge>}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                {penghuni.nama}
              </div>
            </div>

            {/* Pilih Kamar Baru */}
            <div className="space-y-2">
              <Label htmlFor="kamar_id_baru">Kamar Tujuan *</Label>
              <Select
                value={formData.kamar_id_baru}
                onValueChange={(value) =>
                  setFormData({ ...formData, kamar_id_baru: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih kamar tujuan" />
                </SelectTrigger>
                <SelectContent>
                  {availableRooms.length === 0 ? (
                    <SelectItem value="_none" disabled>
                      Tidak ada kamar kosong
                    </SelectItem>
                  ) : (
                    availableRooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.nomor_kamar} {room.tipe && `(${room.tipe})`} - Rp{" "}
                        {room.harga.toLocaleString("id-ID")}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {availableRooms.length === 0 && (
                <p className="text-xs text-amber-600">
                  Tidak ada kamar kosong yang tersedia di kos ini
                </p>
              )}
            </div>

            {/* Preview kamar tujuan */}
            {selectedRoom && (
              <div className="rounded-md bg-green-50 border border-green-200 p-3 space-y-1">
                <div className="text-sm font-medium text-green-700">
                  Kamar Tujuan
                </div>
                <div className="flex items-center gap-2">
                  <DoorOpen className="h-4 w-4 text-green-600" />
                  <span className="font-medium">
                    {selectedRoom.nomor_kamar}
                  </span>
                  {selectedRoom.tipe && (
                    <Badge variant="outline">{selectedRoom.tipe}</Badge>
                  )}
                </div>
                <div className="text-sm text-green-600">
                  Harga: Rp {selectedRoom.harga.toLocaleString("id-ID")}/bulan
                </div>
              </div>
            )}

            {/* Tanggal Pindah */}
            <div className="space-y-2">
              <Label htmlFor="tanggal_pindah">Tanggal Pindah *</Label>
              <Input
                id="tanggal_pindah"
                type="date"
                value={formData.tanggal_pindah}
                onChange={(e) =>
                  setFormData({ ...formData, tanggal_pindah: e.target.value })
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
                value={formData.deposit_baru}
                onChange={(e) =>
                  setFormData({ ...formData, deposit_baru: e.target.value })
                }
                placeholder="Kosongkan jika tidak ada deposit tambahan"
              />
            </div>

            {/* Catatan */}
            <div className="space-y-2">
              <Label htmlFor="catatan_pindah">Catatan (Opsional)</Label>
              <Textarea
                id="catatan_pindah"
                value={formData.catatan}
                onChange={(e) =>
                  setFormData({ ...formData, catatan: e.target.value })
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
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.kamar_id_baru}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Pindahkan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
