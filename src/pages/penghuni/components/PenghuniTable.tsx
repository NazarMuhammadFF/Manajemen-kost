import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Phone,
  Mail,
  Home,
  Building,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PenghuniWithDisplay,
  statusConfig,
  PaginationState,
  pageSizeOptions,
} from "../types";

interface PenghuniTableProps {
  penghuni: PenghuniWithDisplay[];
  pagination: PaginationState;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onViewProfile: (penghuni: PenghuniWithDisplay) => void;
}

export function PenghuniTable({
  penghuni,
  pagination,
  onPageChange,
  onPageSizeChange,
  onViewProfile,
}: PenghuniTableProps) {
  const { page, pageSize, total } = pagination;
  const totalPages = Math.ceil(total / pageSize);
  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, total);

  // Get initials for avatar
  const getInitials = (name: string) =>
    name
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

  // Truncate text
  const truncate = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + "...";
  };

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[250px]">Penghuni</TableHead>
              <TableHead className="w-[180px]">Kontak</TableHead>
              <TableHead className="w-[200px]">Kamar & Kos</TableHead>
              <TableHead className="w-[120px]">Tanggal Masuk</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead className="w-[80px] text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {penghuni.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-muted-foreground"
                >
                  Tidak ada penghuni yang ditemukan
                </TableCell>
              </TableRow>
            ) : (
              penghuni.map((p) => {
                const status = statusConfig[p.displayStatus];
                return (
                  <TableRow
                    key={p.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onViewProfile(p)}
                  >
                    {/* Penghuni (Name + Avatar) */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0">
                          <AvatarFallback
                            className={cn(
                              "text-xs font-medium",
                              p.displayStatus === "aktif" &&
                                "bg-emerald-100 text-emerald-700",
                              p.displayStatus === "booking" &&
                                "bg-amber-100 text-amber-700",
                              p.displayStatus === "nonaktif" &&
                                "bg-slate-100 text-slate-600"
                            )}
                          >
                            {getInitials(p.nama)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{p.nama}</p>
                          {p.nik && (
                            <p className="text-xs text-muted-foreground font-mono">
                              NIK: {truncate(p.nik, 10)}...
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Kontak */}
                    <TableCell>
                      <div className="space-y-0.5">
                        {p.kontak ? (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span>{p.kontak}</span>
                          </div>
                        ) : null}
                        {p.email ? (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Mail className="h-3 w-3" />
                                  <span className="truncate max-w-[120px]">
                                    {p.email}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>{p.email}</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ) : null}
                        {!p.kontak && !p.email && (
                          <span className="text-muted-foreground text-sm">
                            -
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Kamar & Kos */}
                    <TableCell>
                      {p.nomor_kamar ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-sm font-medium">
                            <Home className="h-3.5 w-3.5 text-primary" />
                            Kamar {p.nomor_kamar}
                          </div>
                          {p.nama_kos && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Building className="h-3 w-3" />
                              {p.nama_kos}
                            </div>
                          )}
                        </div>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          Belum assign
                        </Badge>
                      )}
                    </TableCell>

                    {/* Tanggal Masuk */}
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(p.tanggal_masuk)}
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Badge className={cn("text-xs", status.className)}>
                        {status.label}
                      </Badge>
                    </TableCell>

                    {/* Aksi */}
                    <TableCell className="text-center">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewProfile(p);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Lihat Detail</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-between">
          {/* Page size selector */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Tampilkan</span>
            <Select
              value={pageSize.toString()}
              onValueChange={(value) => onPageSizeChange(parseInt(value))}
            >
              <SelectTrigger className="w-[70px] h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">per halaman</span>
          </div>

          {/* Page info & navigation */}
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {startIndex}-{endIndex} dari {total}
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => onPageChange(1)}
                disabled={page === 1}
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {/* Page numbers */}
              <div className="flex items-center gap-1 mx-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={page === pageNum ? "default" : "outline"}
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onPageChange(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>

              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => onPageChange(totalPages)}
                disabled={page === totalPages}
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
