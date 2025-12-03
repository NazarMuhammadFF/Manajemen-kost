import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { kosApi, authApi, Kos, User } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Building2,
  MapPin,
  Crown,
  DoorOpen,
  Search,
  RefreshCw,
  ArrowLeft,
  Home,
  Wifi,
  Car,
  ChefHat,
  Bath,
  Tv,
  Wind,
  Shirt,
  Droplets,
  Sofa,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Map fasilitas ke icon
const fasilitasIconMap: Record<string, React.ReactNode> = {
  wifi: <Wifi className="h-3 w-3" />,
  parkir: <Car className="h-3 w-3" />,
  dapur: <ChefHat className="h-3 w-3" />,
  mandi: <Bath className="h-3 w-3" />,
  tv: <Tv className="h-3 w-3" />,
  ac: <Wind className="h-3 w-3" />,
  laundry: <Shirt className="h-3 w-3" />,
  panas: <Droplets className="h-3 w-3" />,
  tamu: <Sofa className="h-3 w-3" />,
  listrik: <Zap className="h-3 w-3" />,
};

const getFasilitasIcon = (fasilitas: string) => {
  const key = fasilitas.toLowerCase().trim();
  for (const [k, icon] of Object.entries(fasilitasIconMap)) {
    if (key.includes(k)) return icon;
  }
  return <Home className="h-3 w-3" />;
};

export function KosPage() {
  const navigate = useNavigate();
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingKos, setEditingKos] = useState<Kos | null>(null);
  const [deletingKos, setDeletingKos] = useState<Kos | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    nama_kos: "",
    alamat: "",
    fasilitas: "",
    aturan: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [kosRes, usersRes] = await Promise.all([
        kosApi.getAll(),
        authApi.getAllUsers(),
      ]);
      if (kosRes.success && kosRes.data) {
        setKosList(kosRes.data);
      }
      if (usersRes.success && usersRes.data) {
        setUsers(usersRes.data.filter((u) => !u.is_super_admin));
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredKos = useMemo(() => {
    if (!searchQuery) return kosList;
    return kosList.filter(
      (kos) =>
        kos.nama_kos.toLowerCase().includes(searchQuery.toLowerCase()) ||
        kos.alamat?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [kosList, searchQuery]);

  const openCreateDialog = () => {
    setEditingKos(null);
    setFormData({
      nama_kos: "",
      alamat: "",
      fasilitas: "",
      aturan: "",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (kos: Kos) => {
    setEditingKos(kos);
    setFormData({
      nama_kos: kos.nama_kos,
      alamat: kos.alamat || "",
      fasilitas: kos.fasilitas || "",
      aturan: kos.aturan || "",
    });
    setDialogOpen(true);
  };

  const openDeleteDialog = (kos: Kos) => {
    setDeletingKos(kos);
    setDeleteDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingKos) {
        const response = await kosApi.update(editingKos.id, {
          nama_kos: formData.nama_kos,
          alamat: formData.alamat || undefined,
          fasilitas: formData.fasilitas || undefined,
          aturan: formData.aturan || undefined,
        });
        if (response.success) {
          await loadData();
          setDialogOpen(false);
        }
      } else {
        const response = await kosApi.create({
          nama_kos: formData.nama_kos,
          alamat: formData.alamat || undefined,
          fasilitas: formData.fasilitas || undefined,
          aturan: formData.aturan || undefined,
        });
        if (response.success) {
          await loadData();
          setDialogOpen(false);
        }
      }
    } catch (error) {
      console.error("Failed to save kos:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingKos) return;
    setSaving(true);

    try {
      const response = await kosApi.delete(deletingKos.id);
      if (response.success) {
        await loadData();
        setDeleteDialogOpen(false);
        setDeletingKos(null);
      } else {
        alert(response.message);
      }
    } catch (error) {
      console.error("Failed to delete kos:", error);
    } finally {
      setSaving(false);
    }
  };

  const getPemilikName = (pemilikId?: string) => {
    if (!pemilikId) return null;
    const user = users.find((u) => u.id === pemilikId);
    return user?.nama || null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Building2 className="h-6 w-6" />
              Manajemen Kos
            </h1>
            <p className="text-muted-foreground">
              Kelola daftar properti kos Anda
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={loadData} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Kos
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Kos</p>
                <p className="text-2xl font-bold">{kosList.length}</p>
              </div>
              <Building2 className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-muted-foreground mb-2">Info</p>
            <p className="text-sm text-muted-foreground">
              Untuk menambahkan Admin atau Pemilik ke kos, silakan ke halaman{" "}
              <Button variant="link" className="p-0 h-auto text-primary" onClick={() => navigate("/users")}>
                Manajemen Pengurus
              </Button>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cari nama atau alamat kos..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredKos.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">
              {searchQuery ? "Kos tidak ditemukan" : "Belum ada Kos"}
            </h3>
            <p className="text-muted-foreground">
              {searchQuery
                ? "Coba kata kunci lain"
                : "Mulai dengan menambahkan kos pertama Anda"}
            </p>
            {!searchQuery && (
              <Button className="mt-4" onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Tambah Kos
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredKos.map((kos) => {
            const pemilik = getPemilikName(kos.pemilik_id);
            return (
              <Card key={kos.id} className="overflow-hidden group hover:shadow-lg transition-all">
                <CardContent className="p-0">
                  {/* Header with gradient */}
                  <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                          <Building2 className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{kos.nama_kos}</h3>
                          {kos.alamat && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate max-w-[180px]">{kos.alamat}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-4">
                    {/* Pemilik */}
                    {pemilik && (
                      <div className="flex items-center gap-2 text-sm">
                        <Crown className="h-4 w-4 text-amber-500" />
                        <span className="text-muted-foreground">Pemilik:</span>
                        <span className="font-medium">{pemilik}</span>
                      </div>
                    )}

                    {/* Fasilitas */}
                    {kos.fasilitas && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-2">Fasilitas</p>
                        <div className="flex flex-wrap gap-1.5">
                          {kos.fasilitas.split(",").slice(0, 5).map((f, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-xs gap-1 bg-slate-100 hover:bg-slate-200"
                            >
                              {getFasilitasIcon(f)}
                              {f.trim()}
                            </Badge>
                          ))}
                          {kos.fasilitas.split(",").length > 5 && (
                            <Badge variant="outline" className="text-xs">
                              +{kos.fasilitas.split(",").length - 5} lagi
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Kelola Kamar - Primary Action */}
                    <Button
                      className="w-full"
                      onClick={() => navigate(`/kos/${kos.id}/kamar`)}
                    >
                      <DoorOpen className="mr-2 h-4 w-4" />
                      Kelola Kamar
                    </Button>

                    {/* Secondary Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => openEditDialog(kos)}
                      >
                        <Pencil className="mr-1 h-3 w-3" />
                        Edit Info
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDeleteDialog(kos)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingKos ? "Edit Kos" : "Tambah Kos Baru"}
            </DialogTitle>
            <DialogDescription>
              {editingKos
                ? "Perbarui informasi kos"
                : "Tambahkan properti kos baru ke sistem"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nama_kos">Nama Kos *</Label>
                <Input
                  id="nama_kos"
                  value={formData.nama_kos}
                  onChange={(e) =>
                    setFormData({ ...formData, nama_kos: e.target.value })
                  }
                  placeholder="Kos Mawar Indah"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alamat">Alamat</Label>
                <Input
                  id="alamat"
                  value={formData.alamat}
                  onChange={(e) =>
                    setFormData({ ...formData, alamat: e.target.value })
                  }
                  placeholder="Jl. Contoh No. 123"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fasilitas">
                  Fasilitas (pisahkan dengan koma)
                </Label>
                <Input
                  id="fasilitas"
                  value={formData.fasilitas}
                  onChange={(e) =>
                    setFormData({ ...formData, fasilitas: e.target.value })
                  }
                  placeholder="WiFi, Parkir, Dapur Bersama"
                />
                <p className="text-xs text-muted-foreground">
                  Contoh: WiFi, Parkir, Dapur, AC, TV, Laundry
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="aturan">Aturan Kos</Label>
                <Textarea
                  id="aturan"
                  value={formData.aturan}
                  onChange={(e) =>
                    setFormData({ ...formData, aturan: e.target.value })
                  }
                  placeholder="Peraturan kos..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingKos ? "Simpan" : "Tambah"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Kos</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus kos "{deletingKos?.nama_kos}"?
              Tindakan ini tidak dapat dibatalkan dan akan menghapus semua data kamar yang terkait.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
