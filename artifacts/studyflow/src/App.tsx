import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Layout } from '@/components/layout/Layout';

import Dashboard from '@/pages/Dashboard';
import Subjects from '@/pages/Subjects';
import SubjectDetail from '@/pages/SubjectDetail';
import Timetable from '@/pages/Timetable';
import Assignments from '@/pages/Assignments';
import GpaTracker from '@/pages/GpaTracker';
import Todos from '@/pages/Todos';
import Goals from '@/pages/Goals';
import Pomodoro from '@/pages/Pomodoro';

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/subjects" component={Subjects} />
        <Route path="/subjects/:id" component={SubjectDetail} />
        <Route path="/timetable" component={Timetable} />
        <Route path="/assignments" component={Assignments} />
        <Route path="/gpa" component={GpaTracker} />
        <Route path="/todos" component={Todos} />
        <Route path="/goals" component={Goals} />
        <Route path="/pomodoro" component={Pomodoro} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
