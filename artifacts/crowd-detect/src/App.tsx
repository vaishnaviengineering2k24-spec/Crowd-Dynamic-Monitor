import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";

// Pages
import Dashboard from "@/pages/dashboard";
import Login from "@/pages/login";
import Setup from "@/pages/setup";
import Zones from "@/pages/zones";
import Simulate from "@/pages/simulate";
import Reports from "@/pages/reports";
import Cameras from "@/pages/cameras";
import Alerts from "@/pages/alerts";
import Locations from "@/pages/locations";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/login" component={Login} />
        <Route path="/setup" component={Setup} />
        <Route path="/zones" component={Zones} />
        <Route path="/simulate" component={Simulate} />
        <Route path="/reports" component={Reports} />
        <Route path="/cameras" component={Cameras} />
        <Route path="/alerts" component={Alerts} />
        <Route path="/locations" component={Locations} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
