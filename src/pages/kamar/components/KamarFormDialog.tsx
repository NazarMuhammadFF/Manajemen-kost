import { useState, useEffect } from "react";
import {
  Kamar,
  CreateKamarRequest,
  UpdateKamarRequest,
  kamarApi,
} from "@/services/api";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Home, List } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface KamarFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kamar?: Kamar | null;
  kosId: string;
  onSuccess: () => void;
}

const tipeKamarOptions = [
  { value: "Single", label: "Single", description: "1 orang" },
  { value: "Double", label: "Double", description: "2 orang" },
  { value: "Triple", label: "Triple", description: "3 orang" },
  { value: "VIP", label: "VIP", description: "Premium" },
  { value: "Standard", label: "Standard", description: "Standar" },
  { value: "Deluxe", label: "Deluxe", description: "Mewah" },
];

const fasilitasPreset = [
  "AC",
  "WiFi",
  "Kamar Mandi Dalam",
  "TV",
  "Lemari",
  "Meja",
  "Kursi",
  "Kasur",
  "Kipas Angin",
  "Dapur Bersama",
];

export function KamarFormDialog({
  open,
  onOpenChange,
  kamar,
  kosId,
  onSuccess,
}: KamarFormDialogProps) {
  const isEdit = !!kamar;
  const [saving, setSaving] = useState(false);
  const [selectedFasilitas, setSelectedFasilitas] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    nomor_kamar: "",
    tipe: "",
    harga: "",
    fasilitas: "",
    catatan: "",
  });

  useEffect(() => {
    if (open) {
      if (kamar) {
        setFormData({
          nomor_kamar: kamar.nomor_kamar,
          tipe: kamar.tipe || "",
          harga: kamar.harga.toString(),
          fasilitas: kamar.fasilitas || "",
          catatan: "",
        });
        // Parse existing fasilitas
        if (kamar.fasilitas) {
          setSelectedFasilitas(kamar.fasilitas.split(",").map((f) => f.trim()));
        } else {
          setSelectedFasilitas([]);
        }
      } else {
        setFormData({
          nomor_kamar: "",
          tipe: "Standard",
          harga: "",
          fasilitas: "",
          catatan: "",
        });
        setSelectedFasilitas([]);
      }
    }
  }, [open, kamar]);

  const toggleFasilitas = (fasilitas: string) => {
    setSelectedFasilitas((prev) => {
      const newFasilitas = prev.includes(fasilitas)
        ? prev.filter((f) => f !== fasilitas)
        : [...prev, fasilitas];
      return newFasilitas;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const fasilitasStr = selectedFasilitas.join(", ");

      if (isEdit && kamar) {
        const updateData: UpdateKamarRequest = {
          nomor_kamar: formData.nomor_kamar,
          tipe: formData.tipe || undefined,
          harga: parseFloat(formData.harga) || 0,
          fasilitas: fasilitasStr || undefined,
        };
        const response = await kamarApi.update(kamar.id, updateData);
        if (response.success) {
          onSuccess();
          onOpenChange(false);
        }
      } else {
        const createData: CreateKamarRequest = {
          kos_id: kosId,
          nomor_kamar: formData.nomor_kamar,
          tipe: formData.tipe || undefined,
          harga: parseFloat(formData.harga) || 0,
          fasilitas: fasilitasStr || undefined,
        };
        const response = await kamarApi.create(createData);
        if (response.success) {
          onSuccess();
          onOpenChange(false);
        }
      }
    } catch (error) {
      console.error("Failed to save kamar:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Home className="h-5 w-5" />
            {isEdit ? "Edit Kamar" : "Tambah Kamar Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Edit informasi kamar ${kamar?.nomor_kamar}`
              : "Tambahkan kamar baru ke kos"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-5 py-4">
            {/* Nomor Kamar & Tipe - Side by Side */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="nomor_kamar"
                  className="flex items-center gap-1"
                >
                  <span className="text-red-500">*</span> Nomor Kamar
                </Label>
                <Input
                  id="nomor_kamar"
                  value={formData.nomor_kamar}
                  onChange={(e) =>
                    setFormData({ ...formData, nomor_kamar: e.target.value })
                  }
                  placeholder="A1, 101, dll"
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
                    <SelectValue placeholder="Pilih tipe" />
                  </SelectTrigger>
                  <SelectContent>
                    {tipeKamarOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <div className="flex items-center gap-2">
                          <span>{opt.label}</span>
                          <span className="text-xs text-muted-foreground">
                            ({opt.description})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Harga */}
            <div className="space-y-2">
              <Label htmlFor="harga" className="flex items-center gap-1">
                <span className="text-red-500">*</span> Harga per Bulan
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  Rp
                </span>
                <Input
                  id="harga"
                  type="number"
                  value={formData.harga}
                  onChange={(e) =>
                    setFormData({ ...formData, harga: e.target.value })
                  }
                  placeholder="0"
                  className="pl-10"
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {formData.harga &&
                  `= ${new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    minimumFractionDigits: 0,
                  }).format(parseFloat(formData.harga) || 0)}`}
              </p>
            </div>

            {/* Fasilitas */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <List className="h-4 w-4" />
                Fasilitas
              </Label>
              <div className="flex flex-wrap gap-2">
                {fasilitasPreset.map((f) => (
                  <Badge
                    key={f}
                    variant={
                      selectedFasilitas.includes(f) ? "default" : "outline"
                    }
                    className="cursor-pointer hover:bg-primary/80 transition-colors"
                    onClick={() => toggleFasilitas(f)}
                  >
                    {f}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Klik untuk memilih/hapus fasilitas
              </p>
            </div>

            {/* Custom Fasilitas */}
            <div className="space-y-2">
              <Label htmlFor="fasilitas_custom">Fasilitas Tambahan</Label>
              <Input
                id="fasilitas_custom"
                value={selectedFasilitas
                  .filter((f) => !fasilitasPreset.includes(f))
                  .join(", ")}
                onChange={(e) => {
                  const customFasilitas = e.target.value
                    .split(",")
                    .map((f) => f.trim())
                    .filter((f) => f);
                  const presetSelected = selectedFasilitas.filter((f) =>
                    fasilitasPreset.includes(f)
                  );
                  setSelectedFasilitas([...presetSelected, ...customFasilitas]);
                }}
                placeholder="Pisahkan dengan koma"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Menyimpan...
                </>
              ) : isEdit ? (
                "Simpan Perubahan"
              ) : (
                "Tambah Kamar"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
