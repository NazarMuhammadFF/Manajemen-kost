import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Kos } from "@/services/api";
import {
  PenghuniFilters,
  PenghuniDisplayStatus,
  PenghunSortField,
  sortOptions,
  statusConfig,
} from "../types";
import { cn } from "@/lib/utils";

interface PenghuniFilterBarProps {
  filters: PenghuniFilters;
  onFiltersChange: (filters: PenghuniFilters) => void;
  kosList: Kos[];
  totalFiltered: number;
  totalAll: number;
}

export function PenghuniFilterBar({
  filters,
  onFiltersChange,
  kosList,
  totalFiltered,
  totalAll,
}: PenghuniFilterBarProps) {
  const hasActiveFilters =
    filters.search || filters.status !== "all" || filters.kosId !== "all";

  const updateFilter = <K extends keyof PenghuniFilters>(
    key: K,
    value: PenghuniFilters[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      ...filters,
      search: "",
      status: "all",
      kosId: "all",
    });
  };

  const toggleSortOrder = () => {
    updateFilter("sortOrder", filters.sortOrder === "asc" ? "desc" : "asc");
  };

  const statusOptions: {
    value: PenghuniDisplayStatus | "all";
    label: string;
  }[] = [
    { value: "all", label: "Semua Status" },
    { value: "aktif", label: "Aktif" },
    { value: "booking", label: "Booking" },
    { value: "nonaktif", label: "Nonaktif" },
  ];

  return (
    <div className="space-y-3">
      {/* Main Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari nama, telepon, email, kamar..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="pl-9 pr-9"
          />
          {filters.search && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => updateFilter("search", "")}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Status Filter */}
        <Select
          value={filters.status}
          onValueChange={(value) =>
            updateFilter("status", value as PenghuniDisplayStatus | "all")
          }
        >
          <SelectTrigger className="w-[150px]">
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex items-center gap-2">
                  {option.value !== "all" && (
                    <div
                      className={cn(
                        "h-2 w-2 rounded-full",
                        option.value === "aktif" && "bg-emerald-500",
                        option.value === "booking" && "bg-amber-500",
                        option.value === "nonaktif" && "bg-slate-400"
                      )}
                    />
                  )}
                  {option.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Kos Filter */}
        <Select
          value={filters.kosId}
          onValueChange={(value) => updateFilter("kosId", value)}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Semua Kos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kos</SelectItem>
            {kosList.map((kos) => (
              <SelectItem key={kos.id} value={kos.id}>
                {kos.nama_kos}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Sort Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <ArrowUpDown className="h-4 w-4" />
              Urutkan
              {filters.sortOrder === "asc" ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Urutkan berdasarkan</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={filters.sortBy}
              onValueChange={(value: string) =>
                updateFilter("sortBy", value as PenghunSortField)
              }
            >
              {sortOptions.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  {option.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={toggleSortOrder}
              >
                {filters.sortOrder === "asc" ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    Ascending (A-Z)
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Descending (Z-A)
                  </>
                )}
              </Button>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="gap-1.5 text-muted-foreground"
          >
            <X className="h-4 w-4" />
            Reset
          </Button>
        )}
      </div>

      {/* Active Filters & Count Row */}
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Active filter badges */}
          {filters.status !== "all" && (
            <Badge variant="secondary" className="gap-1 pl-2">
              Status:{" "}
              <span
                className={cn(
                  statusConfig[filters.status].className,
                  "px-1.5 py-0.5 rounded text-xs"
                )}
              >
                {statusConfig[filters.status].label}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 ml-1 hover:bg-transparent"
                onClick={() => updateFilter("status", "all")}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}
          {filters.kosId !== "all" && (
            <Badge variant="secondary" className="gap-1">
              Kos: {kosList.find((k) => k.id === filters.kosId)?.nama_kos}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 ml-1 hover:bg-transparent"
                onClick={() => updateFilter("kosId", "all")}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}
          {filters.search && (
            <Badge variant="secondary" className="gap-1">
              Pencarian: "{filters.search}"
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 ml-1 hover:bg-transparent"
                onClick={() => updateFilter("search", "")}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}
        </div>

        {/* Results count */}
        <p className="text-sm text-muted-foreground">
          Menampilkan{" "}
          <span className="font-medium text-foreground">{totalFiltered}</span>{" "}
          dari <span className="font-medium text-foreground">{totalAll}</span>{" "}
          penghuni
        </p>
      </div>
    </div>
  );
}
