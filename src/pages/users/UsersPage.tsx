import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { authApi, kosApi, User, Role, Kos } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Shield,
  Users,
  Building2,
  AlertCircle,
  Search,
  UserCog,
  Crown,
  ArrowLeft,
  RefreshCw,
  Mail,
  Calendar,
  X,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface UserWithRoles extends User {
  roles: { id: string; kos_id: string; kos_nama: string; role_nama: string }[];
}

export function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const navigate = useNavigate();
  const isSuperAdmin = currentUser?.is_super_admin ?? false;

  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<Role[]>([]);
  const [kosList, setKosList] = useState<Kos[]>([]);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");

  // Dialog states
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithRoles | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserWithRoles | null>(null);
  const [assigningUser, setAssigningUser] = useState<UserWithRoles | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    nama: "",
    email: "",
    password: "",
  });

  // Assign form state
  const [assignData, setAssignData] = useState({
    kos_id: "",
    role_id: "",
  });

  useEffect(() => {
    if (!isSuperAdmin) {
      setError("Anda tidak memiliki akses ke halaman ini.");
      return;
    }
    loadData();
  }, [isSuperAdmin]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes, kosRes] = await Promise.all([
        authApi.getAllUsers(),
        authApi.getAllRoles(),
        kosApi.getAll(),
      ]);

      if (rolesRes.success && rolesRes.data) {
        setRoles(rolesRes.data.filter((r) => r.nama_role !== "SUPER_ADMIN"));
      }
      if (kosRes.success && kosRes.data) {
        setKosList(kosRes.data);
      }

      if (usersRes.success && usersRes.data) {
        const usersWithRoles: UserWithRoles[] = await Promise.all(
          usersRes.data.map(async (u) => {
            if (u.is_super_admin) {
              return { ...u, roles: [] };
            }
            try {
              const res = await authApi.getUserRoles(u.id);
              return {
                ...u,
                roles: res.success && res.data ? res.data : [],
              };
            } catch {
              return { ...u, roles: [] };
            }
          })
        );
        setUsers(usersWithRoles);
      }
    } catch (err) {
      console.error("Failed to load data:", err);
      setError("Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => {
    const superAdmins = users.filter((u) => u.is_super_admin).length;
    const admins = users.filter(
      (u) => !u.is_super_admin && u.roles.some((r) => r.role_nama === "ADMIN_KOS")
    ).length;
    const pemilik = users.filter(
      (u) => !u.is_super_admin && u.roles.some((r) => r.role_nama === "PEMILIK")
    ).length;
    const belumAssign = users.filter(
      (u) => !u.is_super_admin && u.roles.length === 0
    ).length;
    return { superAdmins, admins, pemilik, belumAssign, total: users.length };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase());

      if (filterRole === "all") return matchSearch;
      if (filterRole === "super_admin") return matchSearch && u.is_super_admin;
      if (filterRole === "admin_kos")
        return matchSearch && u.roles.some((r) => r.role_nama === "ADMIN_KOS");
      if (filterRole === "pemilik")
        return matchSearch && u.roles.some((r) => r.role_nama === "PEMILIK");
      if (filterRole === "belum_assign")
        return matchSearch && !u.is_super_admin && u.roles.length === 0;
      return matchSearch;
    });
  }, [users, searchQuery, filterRole]);

  const openCreateDialog = () => {
    setEditingUser(null);
    setFormData({ nama: "", email: "", password: "" });
    setUserDialogOpen(true);
  };

  const openEditDialog = (user: UserWithRoles) => {
    setEditingUser(user);
    setFormData({ nama: user.nama, email: user.email, password: "" });
    setUserDialogOpen(true);
  };

  const openAssignDialog = (user: UserWithRoles) => {
    setAssigningUser(user);
    setAssignData({ kos_id: "", role_id: "" });
    setAssignDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const response = await authApi.updateUser(editingUser.id, {
          nama: formData.nama,
          email: formData.email,
          password: formData.password || undefined,
        });
        if (response.success) {
          await loadData();
          setUserDialogOpen(false);
        }
      } else {
        const response = await authApi.createUser({
          nama: formData.nama,
          email: formData.email,
          password: formData.password,
        });
        if (response.success) {
          await loadData();
          setUserDialogOpen(false);
        }
      }
    } catch (error) {
      console.error("Failed to save user:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setSaving(true);
    try {
      const response = await authApi.deleteUser(deletingUser.id);
      if (response.success) {
        await loadData();
        setDeleteDialogOpen(false);
        setDeletingUser(null);
      } else {
        alert(response.message);
      }
    } catch (error) {
      console.error("Failed to delete user:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningUser) return;
    setSaving(true);
    try {
      const response = await authApi.assignUserToKos({
        user_id: assigningUser.id,
        kos_id: assignData.kos_id,
        role_id: assignData.role_id,
      });
      if (response.success) {
        await loadData();
        setAssignDialogOpen(false);
      } else {
        alert(response.message);
      }
    } catch (error) {
      console.error("Failed to assign:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRole = async (userKosId: string) => {
    if (!confirm("Hapus role ini dari user?")) return;
    try {
      const response = await authApi.removeUserFromKos(userKosId);
      if (response.success) {
        await loadData();
      } else {
        alert(response.message);
      }
    } catch (error) {
      console.error("Failed to remove role:", error);
    }
  };

  const getInitials = (nama: string) => {
    return nama
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (!isSuperAdmin) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Akses Ditolak</AlertTitle>
          <AlertDescription>
            Halaman ini hanya dapat diakses oleh Super Admin.
            <Button variant="link" className="p-0 h-auto ml-1" onClick={() => navigate("/")}>
              Kembali ke Dashboard
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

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
              <UserCog className="h-6 w-6" />
              Manajemen Pengurus
            </h1>
            <p className="text-muted-foreground">Kelola akun Admin dan Pemilik Kos</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={loadData} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          <Button onClick={openCreateDialog}>
            <UserPlus className="mr-2 h-4 w-4" />
            Tambah Pengurus
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card
          className={cn("cursor-pointer transition-all hover:shadow-md", filterRole === "all" && "ring-2 ring-primary")}
          onClick={() => setFilterRole("all")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card
          className={cn("cursor-pointer transition-all hover:shadow-md border-l-4 border-l-violet-500", filterRole === "super_admin" && "ring-2 ring-primary")}
          onClick={() => setFilterRole("super_admin")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Super Admin</p>
                <p className="text-2xl font-bold">{stats.superAdmins}</p>
              </div>
              <Shield className="h-8 w-8 text-violet-500" />
            </div>
          </CardContent>
        </Card>
        <Card
          className={cn("cursor-pointer transition-all hover:shadow-md border-l-4 border-l-blue-500", filterRole === "admin_kos" && "ring-2 ring-primary")}
          onClick={() => setFilterRole("admin_kos")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Admin Kos</p>
                <p className="text-2xl font-bold">{stats.admins}</p>
              </div>
              <UserCog className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card
          className={cn("cursor-pointer transition-all hover:shadow-md border-l-4 border-l-amber-500", filterRole === "pemilik" && "ring-2 ring-primary")}
          onClick={() => setFilterRole("pemilik")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pemilik</p>
                <p className="text-2xl font-bold">{stats.pemilik}</p>
              </div>
              <Crown className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card
          className={cn("cursor-pointer transition-all hover:shadow-md border-l-4 border-l-slate-400", filterRole === "belum_assign" && "ring-2 ring-primary")}
          onClick={() => setFilterRole("belum_assign")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Belum Assign</p>
                <p className="text-2xl font-bold">{stats.belumAssign}</p>
              </div>
              <Users className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Cari nama atau email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
      </div>

      {/* Users List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">Tidak ada pengurus</h3>
            <p className="text-muted-foreground">{searchQuery ? "Coba kata kunci lain" : "Tambahkan pengurus baru"}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((user) => (
            <Card key={user.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className={cn("p-4", user.is_super_admin ? "bg-gradient-to-r from-violet-500/10 to-purple-500/10" : "bg-muted/30")}>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className={cn(user.is_super_admin ? "bg-violet-100 text-violet-700" : "bg-primary/10 text-primary")}>
                        {getInitials(user.nama)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold truncate">{user.nama}</h3>
                        {user.is_super_admin && (
                          <Badge className="bg-violet-500 hover:bg-violet-600 gap-1">
                            <Shield className="h-3 w-3" />
                            Super Admin
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 truncate">
                        <Mail className="h-3 w-3" />
                        {user.email}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Calendar className="h-3 w-3" />
                        Bergabung {new Date(user.created_at).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                  </div>
                </div>

                {!user.is_super_admin && (
                  <div className="p-4 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Role & Kos yang Dikelola</p>
                    {user.roles.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">Belum di-assign ke kos manapun</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {user.roles.map((r, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className={cn("gap-1 pr-1", r.role_nama === "ADMIN_KOS" ? "border-blue-300 bg-blue-50 text-blue-700" : "border-amber-300 bg-amber-50 text-amber-700")}
                          >
                            {r.role_nama === "ADMIN_KOS" ? <UserCog className="h-3 w-3" /> : <Crown className="h-3 w-3" />}
                            <span className="truncate max-w-[120px]">
                              {r.role_nama === "ADMIN_KOS" ? "Admin" : "Pemilik"} - {r.kos_nama}
                            </span>
                            <button onClick={() => handleRemoveRole(r.id)} className="ml-1 hover:bg-black/10 rounded p-0.5">
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 border-t bg-muted/20 flex gap-2">
                  {!user.is_super_admin && (
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openAssignDialog(user)}>
                      <Plus className="mr-1 h-3 w-3" />
                      Assign Kos
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => openEditDialog(user)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                  {!user.is_super_admin && (
                    <Button variant="outline" size="sm" onClick={() => { setDeletingUser(user); setDeleteDialogOpen(true); }}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit User Dialog */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit Pengurus" : "Tambah Pengurus Baru"}</DialogTitle>
            <DialogDescription>{editingUser ? "Perbarui informasi pengurus" : "Buat akun baru untuk Admin atau Pemilik Kos"}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nama">Nama Lengkap</Label>
                <Input id="nama" value={formData.nama} onChange={(e) => setFormData({ ...formData, nama: e.target.value })} placeholder="Nama lengkap" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password {editingUser && "(kosongkan jika tidak diubah)"}</Label>
                <Input id="password" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="********" required={!editingUser} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserDialogOpen(false)}>Batal</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingUser ? "Simpan" : "Tambah"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Role Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign ke Kos</DialogTitle>
            <DialogDescription>Tambahkan "{assigningUser?.nama}" sebagai pengelola kos</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssign}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Pilih Kos</Label>
                <Select value={assignData.kos_id} onValueChange={(value) => setAssignData({ ...assignData, kos_id: value })}>
                  <SelectTrigger><SelectValue placeholder="Pilih kos..." /></SelectTrigger>
                  <SelectContent>
                    {kosList.map((kos) => (
                      <SelectItem key={kos.id} value={kos.id}>
                        <div className="flex items-center gap-2"><Building2 className="h-4 w-4" />{kos.nama_kos}</div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pilih Role</Label>
                <Select value={assignData.role_id} onValueChange={(value) => setAssignData({ ...assignData, role_id: value })}>
                  <SelectTrigger><SelectValue placeholder="Pilih role..." /></SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        <div className="flex items-center gap-2">
                          {role.nama_role === "ADMIN_KOS" ? <UserCog className="h-4 w-4 text-blue-500" /> : <Crown className="h-4 w-4 text-amber-500" />}
                          {role.nama_role === "ADMIN_KOS" ? "Admin Kos" : "Pemilik"}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {assignData.kos_id && assignData.role_id && (
                <div className="rounded-lg bg-muted p-3 text-sm">
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">{assigningUser?.nama}</span> akan menjadi{" "}
                    <span className="font-medium text-foreground">{roles.find((r) => r.id === assignData.role_id)?.nama_role === "ADMIN_KOS" ? "Admin" : "Pemilik"}</span> di{" "}
                    <span className="font-medium text-foreground">{kosList.find((k) => k.id === assignData.kos_id)?.nama_kos}</span>
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAssignDialogOpen(false)}>Batal</Button>
              <Button type="submit" disabled={saving || !assignData.kos_id || !assignData.role_id}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Pengurus</DialogTitle>
            <DialogDescription>Apakah Anda yakin ingin menghapus "{deletingUser?.nama}"? Tindakan ini tidak dapat dibatalkan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Batal</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
