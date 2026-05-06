import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { CrowdBackground } from "./CrowdBackground";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  MapPin,
  Map,
  Camera as CameraIcon,
  Bell,
  FileText,
  Activity,
  LogOut,
  Settings,
} from "lucide-react";
import { useLogout } from "@workspace/api-client-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, setUser } = useAuth();
  const [location, setLocation] = useLocation();
  const logoutMutation = useLogout();

  if (!user) {
    return (
      <>
        <CrowdBackground />
        {children}
      </>
    );
  }

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } finally {
      setUser(null);
      setLocation("/login");
    }
  };

  const navItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
      roles: ["admin"],
    },
    {
      title: "Zones",
      url: "/zones",
      icon: Map,
      roles: ["admin", "field"],
    },
    {
      title: "Locations",
      url: "/locations",
      icon: MapPin,
      roles: ["admin"],
    },
    {
      title: "Cameras",
      url: "/cameras",
      icon: CameraIcon,
      roles: ["admin", "field"],
    },
    {
      title: "Reports",
      url: "/reports",
      icon: FileText,
      roles: ["admin", "field", "public"],
    },
    {
      title: "Alerts",
      url: "/alerts",
      icon: Bell,
      roles: ["admin"],
    },
    {
      title: "Simulation",
      url: "/simulate",
      icon: Activity,
      roles: ["admin"],
    },
    {
      title: "Setup",
      url: "/setup",
      icon: Settings,
      roles: ["admin"],
    },
  ];

  const filteredItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <SidebarProvider>
      <CrowdBackground />
      <div className="flex h-screen w-full bg-background/80 text-foreground overflow-hidden">
        <Sidebar className="border-r border-border bg-card">
          <SidebarHeader className="px-4 py-4 border-b border-border">
            <h1 className="text-xl font-bold tracking-tight text-primary flex items-center gap-2">
              <Activity className="w-6 h-6 text-destructive" />
              CrowdSense
            </h1>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-muted-foreground uppercase tracking-wider text-xs">
                Operations
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {filteredItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.url}
                        className="hover:bg-accent hover:text-accent-foreground data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
                      >
                        <Link href={item.url} className="flex items-center gap-3 w-full">
                          <item.icon className="w-4 h-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="border-t border-border p-4">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-destructive/10 hover:text-destructive rounded-md transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 overflow-auto bg-transparent relative">
          <div className="p-4 border-b border-border flex items-center justify-between bg-card/50 backdrop-blur-sm sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h2 className="text-lg font-semibold tracking-tight">
                {filteredItems.find((i) => i.url === location)?.title || "Command Center"}
              </h2>
            </div>
          </div>
          <div className="p-6">{children}</div>
        </main>
      </div>
    </SidebarProvider>
  );
}
