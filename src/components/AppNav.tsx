import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Shield, Upload, LayoutDashboard, ClipboardList, LogOut, History, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppNav() {
  const { profile, isAdmin, signOut } = useAuth();
  const location = useLocation();

  const links = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/upload", label: "Analyze", icon: Upload },
    { to: "/history", label: "History", icon: History },
    { to: "/docs", label: "Docs", icon: FileText },
    ...(isAdmin ? [{ to: "/admin/audit", label: "Audit Log", icon: ClipboardList }] : []),
  ];

  return (
    <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-3">
        <Link to="/dashboard" className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight">
          <Shield className="h-6 w-6 text-primary" />
          <span className="text-gradient">DeepGuard</span>
        </Link>

        <div className="flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to}>
              <Button
                variant={location.pathname === to ? "default" : "ghost"}
                size="sm"
                className="gap-2"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            </Link>
          ))}

          <div className="ml-4 flex items-center gap-3 border-l border-border pl-4">
            <span className="text-sm text-muted-foreground font-medium">
              {profile?.username}
            </span>
            <Button variant="ghost" size="sm" onClick={signOut} className="gap-2">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
