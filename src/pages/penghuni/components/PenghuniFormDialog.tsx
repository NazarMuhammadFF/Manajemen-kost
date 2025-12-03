import { useState, useEffect } from "react";
import {
  Penghuni,
  CreatePenghuniRequest,
  UpdatePenghuniRequest,
  penghuniApi,
  Kos,
  Kamar,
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  User,
  Phone,
  Mail,
  IdCard,
  CreditCard,
  FileText,
  Home,
} from "lucide-react";

interface PenghuniFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  penghuni?: Penghuni | null;
  kosList: Kos[];
  onSuccess: () => void;
}

export function PenghuniFormDialog({
  open,
  onOpenChange,
  penghuni,
  kosList,
  onSuccess,
}: PenghuniFormDialogProps) {
  const [saving, setSaving] = useState(false);
  const [selectedKosId, setSelectedKosId] = useState<string>("");
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [loadingKamar, setLoadingKamar] = useState(false);

  const [formData, setFormData] = useState({
    nama: "",
    kontak: "",
    email: "",
    nik: "",
    kamar_id: "",
    tanggal_masuk: "",
    deposit: "",
    catatan: "",
  });

  const isEdit = !!penghuni;

  // Reset form when dialog opens/closes or penghuni changes
  useEffect(() => {
    if (open) {
      if (penghuni) {
        setFormData({
          nama: penghuni.nama,
          kontak: penghuni.kontak || "",
          email: penghuni.email || "",
          nik: penghuni.nik || "",
          kamar_id: penghuni.kamar_id || "",
          tanggal_masuk: penghuni.tanggal_masuk?.split("T")[0] || "",
          deposit: penghuni.deposit?.toString() || "",
          catatan: penghuni.catatan || "",
        });
        // If editing, try to find the kos for the selected kamar
        // This is simplified - in real app you might need to fetch this
        setSelectedKosId("");
      } else {
        setFormData({
          nama: "",
          kontak: "",
          email: "",
          nik: "",
          kamar_id: "",
          tanggal_masuk: new Date().toISOString().split("T")[0],
          deposit: "",
          catatan: "",
        });
        setSelectedKosId("");
      }
      setKamarList([]);
    }
  }, [open, penghuni]);

  // Load kamar when kos is selected
  useEffect(() => {
    if (selectedKosId && !isEdit) {
      loadKamar(selectedKosId);
    }
  }, [selectedKosId, isEdit]);

  const loadKamar = async (kosId: string) => {
    setLoadingKamar(true);
    try {
      const response = await kamarApi.getByKos(kosId);
      if (response.success && response.data) {
        // Filter only available rooms (kosong)
        const availableKamar = response.data.filter(
          (k) => k.status === "kosong"
        );
        setKamarList(availableKamar);
      }
    } catch (error) {
      console.error("Failed to load kamar:", error);
    } finally {
      setLoadingKamar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nama.trim()) {
      alert("Nama penghuni harus diisi");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && penghuni) {
        // Update - only personal info, no deposit (managed by kontrak)
        const request: UpdatePenghuniRequest = {
          nama: formData.nama,
          kontak: formData.kontak || undefined,
          email: formData.email || undefined,
          nik: formData.nik || undefined,
          catatan: formData.catatan || undefined,
        };
        const response = await penghuniApi.update(penghuni.id, request);
        if (response.success) {
          onSuccess();
          onOpenChange(false);
        } else {
          alert(response.message || "Gagal memperbarui penghuni");
        }
      } else {
        // Create - only personal info (kamar assignment via kontrak)
        const request: CreatePenghuniRequest = {
          nama: formData.nama,
          kontak: formData.kontak || undefined,
          email: formData.email || undefined,
          nik: formData.nik || undefined,
          catatan: formData.catatan || undefined,
        };
        const response = await penghuniApi.create(request);
        if (response.success) {
          onSuccess();
          onOpenChange(false);
        } else {
          alert(response.message || "Gagal menambah penghuni");
        }
      }
    } catch (error) {
      console.error("Failed to save penghuni:", error);
      alert("Terjadi kesalahan saat menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  // Format currency input
  const handleDepositChange = (value: string) => {
    // Remove non-numeric characters
    const numericValue = value.replace(/[^\d]/g, "");
    setFormData({ ...formData, deposit: numericValue });
  };

  // Format display value for deposit
  const formatDepositDisplay = (value: string) => {
    if (!value) return "";
    const num = parseInt(value);
    if (isNaN(num)) return "";
    return num.toLocaleString("id-ID");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            {isEdit ? "Edit Penghuni" : "Tambah Penghuni Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui informasi penghuni"
              : "Tambah penghuni baru ke sistem"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Nama */}
            <div className="space-y-2">
              <Label htmlFor="nama" className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Nama Lengkap <span className="text-destructive">*</span>
              </Label>
              <Input
                id="nama"
                value={formData.nama}
                onChange={(e) =>
                  setFormData({ ...formData, nama: e.target.value })
                }
                placeholder="Masukkan nama lengkap"
                required
              />
            </div>

            {/* Kontak & Email */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="kontak" className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  No. Telepon
                </Label>
                <Input
                  id="kontak"
                  type="tel"
                  value={formData.kontak}
                  onChange={(e) =>
                    setFormData({ ...formData, kontak: e.target.value })
                  }
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="email@example.com"
                />
              </div>
            </div>

            {/* NIK */}
            <div className="space-y-2">
              <Label htmlFor="nik" className="flex items-center gap-1.5">
                <IdCard className="h-3.5 w-3.5" />
                NIK (KTP)
              </Label>
              <Input
                id="nik"
                value={formData.nik}
                onChange={(e) =>
                  setFormData({ ...formData, nik: e.target.value })
                }
                placeholder="16 digit NIK"
                maxLength={16}
              />
            </div>

            {/* Room Selection - Only for Create */}
            {!isEdit && (
              <>
                {/* Kos Selection */}
                <div className="space-y-2">
                  <Label htmlFor="kos" className="flex items-center gap-1.5">
                    <Home className="h-3.5 w-3.5" />
                    Pilih Kos (Opsional)
                  </Label>
                  <Select
                    value={selectedKosId}
                    onValueChange={setSelectedKosId}
                  >
                    <SelectTrigger id="kos">
                      <SelectValue placeholder="Pilih kos untuk assign kamar" />
                    </SelectTrigger>
                    <SelectContent>
                      {kosList.map((kos) => (
                        <SelectItem key={kos.id} value={kos.id}>
                          {kos.nama_kos}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Kamar Selection */}
                {selectedKosId && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="kamar"
                      className="flex items-center gap-1.5"
                    >
                      <Home className="h-3.5 w-3.5" />
                      Pilih Kamar
                    </Label>
                    <Select
                      value={formData.kamar_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, kamar_id: value })
                      }
                      disabled={loadingKamar}
                    >
                      <SelectTrigger id="kamar">
                        <SelectValue
                          placeholder={
                            loadingKamar
                              ? "Memuat kamar..."
                              : kamarList.length === 0
                              ? "Tidak ada kamar tersedia"
                              : "Pilih kamar"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {kamarList.map((kamar) => (
                          <SelectItem key={kamar.id} value={kamar.id}>
                            Kamar {kamar.nomor_kamar} - {kamar.tipe} (
                            {new Intl.NumberFormat("id-ID", {
                              style: "currency",
                              currency: "IDR",
                              minimumFractionDigits: 0,
                            }).format(kamar.harga)}
                            )
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Tanggal Masuk */}
                <div className="space-y-2">
                  <Label
                    htmlFor="tanggal_masuk"
                    className="flex items-center gap-1.5"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Tanggal Masuk
                  </Label>
                  <Input
                    id="tanggal_masuk"
                    type="date"
                    value={formData.tanggal_masuk}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tanggal_masuk: e.target.value,
                      })
                    }
                  />
                </div>
              </>
            )}

            {/* Deposit */}
            <div className="space-y-2">
              <Label htmlFor="deposit" className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5" />
                Deposit
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  Rp
                </span>
                <Input
                  id="deposit"
                  type="text"
                  value={formatDepositDisplay(formData.deposit)}
                  onChange={(e) => handleDepositChange(e.target.value)}
                  placeholder="0"
                  className="pl-10"
                />
              </div>
            </div>

            {/* Catatan */}
            <div className="space-y-2">
              <Label htmlFor="catatan" className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Catatan
              </Label>
              <Textarea
                id="catatan"
                value={formData.catatan}
                onChange={(e) =>
                  setFormData({ ...formData, catatan: e.target.value })
                }
                placeholder="Catatan tambahan (opsional)"
                rows={3}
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : isEdit ? (
                "Simpan Perubahan"
              ) : (
                "Tambah Penghuni"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
