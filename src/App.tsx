import { Routes, Route } from "react-router-dom";
import { AuthGuard, GuestGuard } from "@/components/guards";
import { MainLayout } from "@/components/layouts";
import { LoginPage } from "@/pages/auth";
import { DashboardPage } from "@/pages/dashboard";
import { UsersPage } from "@/pages/users";
import { KosPage } from "@/pages/kos";
import { KamarPage } from "@/pages/kamar";
import { PenghuniPage } from "@/pages/penghuni";

function App() {
  return (
    <Routes>
      {/* Guest Routes (not logged in) */}
      <Route element={<GuestGuard />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected Routes (logged in) */}
      <Route element={<AuthGuard />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/penghuni" element={<PenghuniPage />} />
          <Route path="/kos" element={<KosPage />} />
          <Route path="/kos/:kosId/kamar" element={<KamarPage />} />
          <Route path="/kamar" element={<KamarPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
