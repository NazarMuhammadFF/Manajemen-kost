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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
  LogIn,
  User,
  Phone,
  Mail,
  CreditCard,
  Calendar,
  FileText,
  UserPlus,
  Users,
  Search,
} from "lucide-react";

interface CheckinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kamar: Kamar | null;
  onSuccess: () => void;
}

export function CheckinDialog({
  open,
  onOpenChange,
  kamar,
  onSuccess,
}: CheckinDialogProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"new" | "existing">("new");
  const [availablePenghuni, setAvailablePenghuni] = useState<Penghuni[]>([]);
  const [loadingPenghuni, setLoadingPenghuni] = useState(false);
  const [selectedPenghuniId, setSelectedPenghuniId] = useState<string>("");
  const [kontrakType, setKontrakType] = useState<"aktif" | "booking">("aktif");
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState({
    nama: "",
    kontak: "",
    email: "",
    nik: "",
    tanggal_mulai: new Date().toISOString().split("T")[0],
    deposit: "",
    catatan: "",
  });

  // Load available penghuni when dialog opens
  useEffect(() => {
    if (open) {
      loadAvailablePenghuni();
      // Pre-fill from booking data if kamar is booked
      if (kamar?.status === "booking") {
        setFormData({
          nama: kamar.nama_booking || "",
          kontak: kamar.kontak_booking || "",
          email: "",
          nik: "",
          tanggal_mulai:
            kamar.tanggal_booking || new Date().toISOString().split("T")[0],
          deposit: "",
          catatan: kamar.catatan_booking || "",
        });
        // If from booking, default to aktif (check-in)
        setKontrakType("aktif");
      }
    }
  }, [open, kamar]);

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
        tanggal_mulai: new Date().toISOString().split("T")[0],
        deposit: "",
        catatan: "",
      });
      setSelectedPenghuniId("");
      setActiveTab("new");
      setKontrakType("aktif");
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
        tipe_kontrak: kontrakType,
        tanggal_mulai: formData.tanggal_mulai,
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
        alert(response.message || "Gagal assign penghuni ke kamar");
      }
    } catch (error) {
      console.error("Failed to assign penghuni:", error);
      alert("Terjadi kesalahan saat memproses");
    } finally {
      setSaving(false);
    }
  };

  if (!kamar) return null;

  const isFromBooking = kamar.status === "booking";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
              <LogIn className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <span>
                {isFromBooking ? "Check-in Penghuni" : "Assign Penghuni"}
              </span>
              <p className="text-sm font-normal text-muted-foreground">
                Kamar {kamar.nomor_kamar}
                {isFromBooking && (
                  <span className="text-amber-600 ml-1">(dari Booking)</span>
                )}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {/* Kontrak Type */}
            {!isFromBooking && (
              <div className="space-y-3">
                <Label>Tipe Kontrak</Label>
                <RadioGroup
                  value={kontrakType}
                  onValueChange={(v) =>
                    setKontrakType(v as "aktif" | "booking")
                  }
                  className="grid grid-cols-2 gap-4"
                >
                  <Label
                    htmlFor="kontrak-aktif"
                    className={`flex items-center space-x-2 border rounded-lg p-3 cursor-pointer transition-colors ${
                      kontrakType === "aktif"
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    <RadioGroupItem value="aktif" id="kontrak-aktif" />
                    <div>
                      <div className="font-medium">Check-in Langsung</div>
                      <div className="text-xs text-muted-foreground">
                        Penghuni langsung aktif
                      </div>
                    </div>
                  </Label>
                  <Label
                    htmlFor="kontrak-booking"
                    className={`flex items-center space-x-2 border rounded-lg p-3 cursor-pointer transition-colors ${
                      kontrakType === "booking"
                        ? "border-amber-500 bg-amber-50"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    <RadioGroupItem value="booking" id="kontrak-booking" />
                    <div>
                      <div className="font-medium">Booking</div>
                      <div className="text-xs text-muted-foreground">
                        Reservasi kamar
                      </div>
                    </div>
                  </Label>
                </RadioGroup>
              </div>
            )}

            <Separator />

            {/* Penghuni Selection */}
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "new" | "existing")}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="new" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Penghuni Baru
                </TabsTrigger>
                <TabsTrigger value="existing" className="gap-2">
                  <Users className="h-4 w-4" />
                  Penghuni Existing
                </TabsTrigger>
              </TabsList>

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
                    placeholder="Nama lengkap penghuni"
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
            </Tabs>

            <Separator />

            {/* Kontrak Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="tanggal_mulai"
                  className="flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Tanggal {kontrakType === "booking" ? "Booking" : "Masuk"}
                </Label>
                <Input
                  id="tanggal_mulai"
                  type="date"
                  value={formData.tanggal_mulai}
                  onChange={(e) =>
                    setFormData({ ...formData, tanggal_mulai: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deposit" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Deposit (Rp)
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
                placeholder="Catatan tambahan"
                rows={2}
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
                saving ||
                (activeTab === "existing" && !selectedPenghuniId) ||
                (activeTab === "new" && !formData.nama.trim())
              }
              className={
                kontrakType === "aktif"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-amber-600 hover:bg-amber-700"
              }
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 mr-2" />
                  {kontrakType === "aktif" ? "Check-in" : "Booking"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
