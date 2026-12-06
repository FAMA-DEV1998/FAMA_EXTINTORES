import { lazy, Suspense, useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// Cada parte se descarga por separado: el técnico no baja el panel y el panel no baja la app.
const WorkerPage = lazy(() => import("./features/worker/WorkerPage"));
const DashboardPage = lazy(() => import("./features/dashboard/DashboardPage"));

function Cargando() {
  return (
    <div className="h-dvh w-full flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-300" role="status">
      <div className="w-9 h-9 border-4 border-zinc-800 border-t-red-600 rounded-full animate-spin" />
      <p className="text-sm font-bold">Cargando FAMA…</p>
    </div>
  );
}
import LoginPage from "./features/auth/LoginPage";
import { leerSesion, cerrarSesion } from "./config/sesion";
import type { Usuario } from "./types";

/** PC (pantalla ancha con mouse): el administrador entra al panel; en celular o tablet, a la app. */
const esPC = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;

export default function App() {
  const [user, setUser] = useState<Usuario | null>(null);

  useEffect(() => {
    setUser(leerSesion());
  }, []);

  const handleLogin = (u: Usuario) => setUser(u);

  const handleLogout = () => {
    cerrarSesion();
    setUser(null);
  };

  if (!user) return <LoginPage onLogin={handleLogin} />;

  return (
    <BrowserRouter>
      <Suspense fallback={<Cargando />}>
      <Routes>
        <Route path="/" element={
          user.role === "boss" || (user.role === "admin" && esPC())
            ? <Navigate to="/dashboard" replace />
            : <WorkerPage user={user} onLogout={handleLogout} />
        } />
        <Route
          path="/dashboard/*"
          element={
            user.role === "admin" || user.role === "boss"
              ? <DashboardPage user={user} onLogout={handleLogout} />
              : <Navigate to="/" replace />
          }
        />
        <Route path="/app" element={<WorkerPage user={user} onLogout={handleLogout} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
