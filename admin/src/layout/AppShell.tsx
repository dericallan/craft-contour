import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/products", label: "Products" },
  { to: "/categories", label: "Categories" },
  { to: "/orders", label: "Orders" },
  { to: "/coupons", label: "Coupons" },
  { to: "/appointments", label: "Appointments" },
  { to: "/customers", label: "Customers" },
  { to: "/reports", label: "Reports" },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-ivory text-charcoal">
      <aside className="flex w-56 shrink-0 flex-col border-r border-warm-beige bg-white">
        <div className="px-4 py-5 text-lg font-semibold">Craft & Contour</div>
        <nav className="flex flex-1 flex-col gap-1 px-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded px-3 py-2 text-sm ${isActive ? "bg-warm-beige font-medium" : "hover:bg-warm-beige/50"}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user?.role === "super_admin" && (
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `rounded px-3 py-2 text-sm ${isActive ? "bg-warm-beige font-medium" : "hover:bg-warm-beige/50"}`
              }
            >
              Settings
            </NavLink>
          )}
        </nav>
        <div className="border-t border-warm-beige px-4 py-4 text-sm">
          <p className="mb-2 truncate text-charcoal/70">{user?.email}</p>
          <Link to="/change-password" className="block text-charcoal hover:underline">
            Change password
          </Link>
          <button onClick={handleLogout} className="text-dusty-rose hover:underline">
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}
