import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  Users, 
  ShieldAlert, 
  LogOut, 
  Sparkles,
  Menu
} from "lucide-react";
import { cn } from "./ui";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout, isAdmin } = useAuth();
  const [location] = useLocation();

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ...(isAdmin ? [{ href: "/admin", label: "Admin Panel", icon: ShieldAlert }] : []),
  ];

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-primary/10 bg-card/40 backdrop-blur-xl flex flex-col hidden md:flex">
        <div className="h-20 flex items-center px-6 border-b border-primary/10">
          <Link href="/dashboard" className="flex items-center gap-2 text-xl font-display font-bold text-white group cursor-pointer">
            <Sparkles className="h-6 w-6 text-primary group-hover:animate-pulse" />
            SmartLead<span className="text-primary">.ai</span>
          </Link>
        </div>
        
        <nav className="flex-1 py-6 px-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-[inset_0_0_10px_rgba(0,229,160,0.1)]" 
                    : "text-muted-foreground hover:text-white hover:bg-white/5 border border-transparent"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-primary/10">
          <div className="bg-secondary rounded-xl p-4 border border-primary/10 mb-4">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            <div className="mt-2 inline-block px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-primary/20 text-primary">
              {user?.role}
            </div>
          </div>
          <button 
            onClick={logout}
            className="flex items-center gap-3 w-full px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <header className="h-16 flex items-center justify-between px-4 border-b border-primary/10 bg-background/80 backdrop-blur-md md:hidden sticky top-0 z-50">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-display font-bold text-white cursor-pointer">
            <Sparkles className="h-5 w-5 text-primary" />
            SmartLead
          </Link>
          <button className="p-2 text-muted-foreground">
            <Menu className="h-6 w-6" />
          </button>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
