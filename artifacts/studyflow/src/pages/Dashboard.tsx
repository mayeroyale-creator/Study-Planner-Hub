import { useGetDashboard } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Link } from "wouter"
import { 
  BookOpen, 
  CalendarDays, 
  CheckCircle2, 
  Timer,
  AlertCircle,
  GraduationCap,
  Clock,
  ArrowRight
} from "lucide-react"
import { format, parseISO } from "date-fns"

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard()

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded-md" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-muted rounded-xl" />
          <div className="h-64 bg-muted rounded-xl" />
        </div>
      </div>
    )
  }

  if (!dashboard) return null

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            Here's what's happening with your studies today.
          </p>
        </div>
        <Link href="/pomodoro" className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors shadow-sm">
          <Timer className="mr-2 h-4 w-4" />
          Start Focus Session
        </Link>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-card to-primary/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Focus</CardTitle>
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Timer className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.todayPomodoroBlocks}</div>
            <p className="text-xs text-muted-foreground mt-1">Pomodoro blocks completed</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Subjects</CardTitle>
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-indigo-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.totalSubjects || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Enrolled this semester</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Assignments</CardTitle>
            <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center">
              <AlertCircle className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.pendingAssignmentsCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Requiring attention</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Current GPA</CardTitle>
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <GraduationCap className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.currentGpa?.toFixed(2) || "N/A"}</div>
            <p className="text-xs text-muted-foreground mt-1">Keep it up!</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Classes */}
        <Card className="flex flex-col h-full border-none shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Today's Classes</CardTitle>
                <CardDescription>Your schedule for today</CardDescription>
              </div>
              <Link href="/timetable" className="text-sm text-primary font-medium hover:underline flex items-center">
                Full timetable
                <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            {dashboard.todayClasses && dashboard.todayClasses.length > 0 ? (
              <div className="divide-y">
                {dashboard.todayClasses.map((cls) => (
                  <div key={cls.id} className="p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
                    <div className="flex-shrink-0 text-center w-16">
                      <div className="text-sm font-medium text-foreground">{cls.startTime}</div>
                      <div className="text-xs text-muted-foreground">{cls.endTime}</div>
                    </div>
                    <div 
                      className="w-1 h-10 rounded-full" 
                      style={{ backgroundColor: cls.subjectColor || 'hsl(var(--primary))' }} 
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{cls.subjectName}</p>
                      <p className="text-xs text-muted-foreground truncate flex items-center mt-0.5">
                        <CalendarDays className="h-3 w-3 mr-1" />
                        {cls.location || "No location"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-center p-6 text-muted-foreground">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <CalendarDays className="h-6 w-6 opacity-50" />
                </div>
                <p className="text-sm font-medium">No classes today</p>
                <p className="text-xs mt-1">Enjoy your free time!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Assignments */}
        <Card className="flex flex-col h-full border-none shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Upcoming Assignments</CardTitle>
                <CardDescription>Due in the next 7 days</CardDescription>
              </div>
              <Link href="/assignments" className="text-sm text-primary font-medium hover:underline flex items-center">
                View all
                <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            {dashboard.upcomingAssignments && dashboard.upcomingAssignments.length > 0 ? (
              <div className="divide-y">
                {dashboard.upcomingAssignments.map((assignment) => (
                  <div key={assignment.id} className="p-4 hover:bg-muted/30 transition-colors flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{assignment.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span 
                          className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ 
                            backgroundColor: `${assignment.subjectColor}20` || 'hsl(var(--primary)/0.1)',
                            color: assignment.subjectColor || 'hsl(var(--primary))'
                          }}
                        >
                          {assignment.subjectName}
                        </span>
                        {assignment.dueDate && (
                          <span className="text-[10px] text-muted-foreground flex items-center">
                            <Clock className="mr-1 h-3 w-3" />
                            {format(parseISO(assignment.dueDate), "MMM d")}
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge variant={
                      assignment.priority === "high" ? "destructive" :
                      assignment.priority === "medium" ? "warning" : "soft"
                    } className="capitalize text-[10px] whitespace-nowrap">
                      {assignment.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-center p-6 text-muted-foreground">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-6 w-6 opacity-50" />
                </div>
                <p className="text-sm font-medium">All caught up!</p>
                <p className="text-xs mt-1">No assignments due soon.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
