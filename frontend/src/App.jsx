import { Header } from "./components/ui.jsx";
import { useAuth } from "./contexts/AuthContext.jsx";
import { AdminDashboard } from "./pages/AdminDashboard.jsx";
import { EmployeeDashboard } from "./pages/EmployeeDashboard.jsx";
import { LoginPage } from "./pages/Login.jsx";
import { ManagerDashboard } from "./pages/ManagerDashboard.jsx";

export function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <main className="login-page"><div className="panel">Loading MeritFlow...</div></main>;
  if (!user) return <LoginPage />;

  const Dashboard = user.role === "admin" ? AdminDashboard : user.role === "manager" ? ManagerDashboard : EmployeeDashboard;

  return (
    <div className="app">
      <Header user={user} onLogout={logout} />
      <main className="main">
        <Dashboard />
      </main>
    </div>
  );
}
