import { Outlet, Link, useLocation } from "react-router-dom";
import { Activity, Settings, BarChart3, Bell, Home, LogIn, UserCircle } from "lucide-react"; // アイコン
import { useEffect, useState } from "react";
import { commands } from "../bindings";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/Button";
import LoginDialog from "./LoginDialog";

export default function Layout() {
  const location = useLocation();
  const { user, isLoading } = useAuth();
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [processStatus, setProcessStatus] = useState<"unknown" | "running" | "stopped">("unknown");

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const status = await commands.getVrchatProcessStatus();
        if (active) setProcessStatus(status);
      } catch {
        if (active) setProcessStatus("unknown");
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 1_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const navItems = [
    { path: "/", label: "Top", icon: Home },
    { path: "/monitor", label: "Monitor", icon: Activity },
    { path: "/history", label: "History", icon: BarChart3 },
    { path: "/notifications", label: "Notifications", icon: Bell },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background font-sans text-foreground">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r border-border bg-popover p-4">
        <div className="mb-8 flex items-center justify-between gap-2 px-2">
          <h1 className="text-xl font-bold tracking-tight text-primary">
            VRCP Desktop
          </h1>
          {!isLoading &&
            (user ? (
              user.iconUrl ? (
                <img
                  src={user.iconUrl}
                  alt={user.displayName}
                  title={user.displayName}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <UserCircle
                  size={28}
                  className="text-muted-foreground"
                  aria-label={user.displayName}
                />
              )
            ) : (
              <Button
                onClick={() => setIsLoginDialogOpen(true)}
                className="min-h-0 gap-1 px-2 py-1 text-xs"
                icon={<LogIn size={14} />}
                variant="primary"
              >
                Login
              </Button>
            ))}
        </div>

        <p className="-mt-6 mb-6 px-2 text-xs text-muted-foreground">
          VRChat: {processStatus === "running" ? "Running" : processStatus === "stopped" ? "Stopped" : "Unknown"}
        </p>

        <nav className="flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 transition-all ${
                  isActive
                    ? "bg-primary/15 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon size={20} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-border pt-4">
          <p className="text-center text-xs text-muted-foreground">v0.1.0 Alpha</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Outlet />
      </div>
      <LoginDialog
        open={isLoginDialogOpen}
        onClose={() => setIsLoginDialogOpen(false)}
      />
    </div>
  );
}
