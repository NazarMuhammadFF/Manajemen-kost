import { useState, useEffect } from "react";
import {
  Kamar,
  Penghuni,
  penghuniApi,
  kontrakApi,
  AssignPenghuniRequest,
} from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Calendar,
  User,
  Phone,
  Mail,
  CreditCard,
  FileText,
  UserPlus,
  Users,
  Search,
} from "lucide-react";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kamar: Kamar | null;
  onSuccess: () => void;
}

export function BookingDialog({
  open,
  onOpenChange,
  kamar,
  onSuccess,
}: BookingDialogProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"new" | "existing">("existing");
  const [availablePenghuni, setAvailablePenghuni] = useState<Penghuni[]>([]);
  const [loadingPenghuni, setLoadingPenghuni] = useState(false);
  const [selectedPenghuniId, setSelectedPenghuniId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState({
    nama: "",
    kontak: "",
    email: "",
    nik: "",
    tanggal_booking: new Date().toISOString().split("T")[0],
    deposit: "",
    catatan: "",
  });

  // Load available penghuni when dialog opens
  useEffect(() => {
    if (open) {
      loadAvailablePenghuni();
      // Reset form
      setFormData({
        nama: "",
        kontak: "",
        email: "",
        nik: "",
        tanggal_booking: new Date().toISOString().split("T")[0],
        deposit: "",
        catatan: "",
      });
      setSelectedPenghuniId("");
      setActiveTab("existing");
    }
  }, [open]);

  const loadAvailablePenghuni = async () => {
    setLoadingPenghuni(true);
    try {
      const response = await penghuniApi.getAvailable();
      if (response.success && response.data) {
        setAvailablePenghuni(response.data);
      }
    } catch (error) {
      console.error("Failed to load available penghuni:", error);
    } finally {
      setLoadingPenghuni(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      // Reset form on close
      setFormData({
        nama: "",
        kontak: "",
        email: "",
        nik: "",
        tanggal_booking: new Date().toISOString().split("T")[0],
        deposit: "",
        catatan: "",
      });
      setSelectedPenghuniId("");
      setActiveTab("existing");
      setSearchQuery("");
    }
    onOpenChange(isOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kamar) return;

    // Validate
    if (activeTab === "new" && !formData.nama.trim()) {
      alert("Nama penghuni harus diisi");
      return;
    }
    if (activeTab === "existing" && !selectedPenghuniId) {
      alert("Pilih penghuni terlebih dahulu");
      return;
    }

    setSaving(true);
    try {
      const request: AssignPenghuniRequest = {
        kamar_id: kamar.id,
        tipe_kontrak: "booking",
        tanggal_mulai: formData.tanggal_booking,
        deposit: formData.deposit ? parseFloat(formData.deposit) : undefined,
        catatan: formData.catatan || undefined,
      };

      if (activeTab === "existing") {
        // Use existing penghuni
        request.penghuni_id = selectedPenghuniId;
      } else {
        // Create new penghuni
        request.nama = formData.nama;
        request.kontak = formData.kontak || undefined;
        request.email = formData.email || undefined;
        request.nik = formData.nik || undefined;
      }

      const response = await kontrakApi.assignPenghuni(request);

      if (response.success) {
        onSuccess();
        handleOpenChange(false);
      } else {
        alert(response.message || "Gagal membuat booking");
      }
    } catch (error) {
      console.error("Failed to create booking:", error);
      alert("Terjadi kesalahan saat memproses booking");
    } finally {
      setSaving(false);
    }
  };

  if (!kamar) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
              <Calendar className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <span>Buat Booking</span>
              <p className="text-sm font-normal text-muted-foreground">
                Kamar {kamar.nomor_kamar}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {/* Penghuni Selection */}
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "new" | "existing")}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="existing" className="gap-2">
                  <Users className="h-4 w-4" />
                  Penghuni Existing
                </TabsTrigger>
                <TabsTrigger value="new" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Penghuni Baru
                </TabsTrigger>
              </TabsList>

              {/* Existing Penghuni */}
              <TabsContent value="existing" className="mt-4">
                <div className="space-y-3">
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Cari nama, kontak, email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  
                  <Label>Pilih Penghuni</Label>
                  {loadingPenghuni ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : availablePenghuni.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>Tidak ada penghuni yang tersedia</p>
                      <p className="text-sm">
                        Semua penghuni sudah memiliki kamar aktif
                      </p>
                    </div>
                  ) : (
                    <Select
                      value={selectedPenghuniId}
                      onValueChange={setSelectedPenghuniId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih penghuni..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availablePenghuni
                          .filter((p) => {
                            if (!searchQuery) return true;
                            const query = searchQuery.toLowerCase();
                            return (
                              p.nama.toLowerCase().includes(query) ||
                              (p.kontak && p.kontak.toLowerCase().includes(query)) ||
                              (p.email && p.email.toLowerCase().includes(query)) ||
                              (p.nik && p.nik.includes(query))
                            );
                          })
                          .map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{p.nama}</span>
                                {p.kontak && (
                                  <span className="text-muted-foreground">
                                    • {p.kontak}
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </TabsContent>

              {/* New Penghuni Form */}
              <TabsContent value="new" className="space-y-4 mt-4">
                {/* Nama - Required */}
                <div className="space-y-2">
                  <Label htmlFor="nama" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="text-red-500">*</span> Nama Lengkap
                  </Label>
                  <Input
                    id="nama"
                    value={formData.nama}
                    onChange={(e) =>
                      setFormData({ ...formData, nama: e.target.value })
                    }
                    placeholder="Nama lengkap calon penghuni"
                  />
                </div>

                {/* Kontak & Email */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="kontak" className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      No. HP
                    </Label>
                    <Input
                      id="kontak"
                      value={formData.kontak}
                      onChange={(e) =>
                        setFormData({ ...formData, kontak: e.target.value })
                      }
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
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
                  <Label htmlFor="nik">NIK (KTP)</Label>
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
              </TabsContent>
            </Tabs>

            <Separator />

            {/* Booking Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="tanggal_booking"
                  className="flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Tanggal Rencana Masuk
                </Label>
                <Input
                  id="tanggal_booking"
                  type="date"
                  value={formData.tanggal_booking}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tanggal_booking: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deposit" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Deposit / DP
                </Label>
                <Input
                  id="deposit"
                  type="number"
                  value={formData.deposit}
                  onChange={(e) =>
                    setFormData({ ...formData, deposit: e.target.value })
                  }
                  placeholder="0"
                />
              </div>
            </div>

            {/* Catatan */}
            <div className="space-y-2">
              <Label htmlFor="catatan" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Catatan
              </Label>
              <Textarea
                id="catatan"
                value={formData.catatan}
                onChange={(e) =>
                  setFormData({ ...formData, catatan: e.target.value })
                }
                placeholder="Catatan tambahan, permintaan khusus, dll"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                saving || (activeTab === "existing" && !selectedPenghuniId)
              }
              className="bg-amber-600 hover:bg-amber-700"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4 mr-2" />
                  Simpan Booking
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
