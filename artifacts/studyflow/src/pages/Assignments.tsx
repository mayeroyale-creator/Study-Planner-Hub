import { useGetAssignments, useCreateAssignment, useUpdateAssignment, useGetSubjects } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Plus, Calendar as CalendarIcon, Flag } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetAssignmentsQueryKey } from "@workspace/api-client-react"
import { format, parseISO } from "date-fns"

export default function Assignments() {
  const { data: assignments, isLoading } = useGetAssignments()
  const { data: subjects } = useGetSubjects()
  const createAssignment = useCreateAssignment()
  const updateAssignment = useUpdateAssignment()
  const queryClient = useQueryClient()
  
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    subjectId: "",
    dueDate: "",
    priority: "medium" as any,
    status: "not_started" as any
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createAssignment.mutate(
      { data: {
        title: formData.title,
        subjectId: parseInt(formData.subjectId),
        dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
        priority: formData.priority,
        status: formData.status
      }},
      {
        onSuccess: () => {
          setOpen(false)
          setFormData({ title: "", subjectId: "", dueDate: "", priority: "medium", status: "not_started" })
          queryClient.invalidateQueries({ queryKey: getGetAssignmentsQueryKey() })
        }
      }
    )
  }

  const handleStatusChange = (id: number, newStatus: any) => {
    updateAssignment.mutate(
      { id, data: { status: newStatus } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetAssignmentsQueryKey() }) }
    )
  }

  const grouped = {
    not_started: (assignments || []).filter(a => a.status === "not_started"),
    in_progress: (assignments || []).filter(a => a.status === "in_progress"),
    completed: (assignments || []).filter(a => a.status === "completed"),
  }

  const columnConfig = [
    { id: "not_started", title: "To Do", items: grouped.not_started, dotClass: "bg-slate-300 dark:bg-slate-700" },
    { id: "in_progress", title: "In Progress", items: grouped.in_progress, dotClass: "bg-amber-400" },
    { id: "completed", title: "Completed", items: grouped.completed, dotClass: "bg-emerald-500" }
  ]

  return (
    <div className="space-y-8 animate-in fade-in duration-500 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
          <p className="text-muted-foreground mt-1">Track your tasks and deadlines.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              New Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add Assignment</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Title</Label>
                  <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required placeholder="e.g. Essay Draft" />
                </div>
                <div className="grid gap-2">
                  <Label>Subject</Label>
                  <Select value={formData.subjectId} onValueChange={v => setFormData({...formData, subjectId: v})}>
                    <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Due Date</Label>
                  <Input type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Priority</Label>
                    <Select value={formData.priority} onValueChange={v => setFormData({...formData, priority: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Status</Label>
                    <Select value={formData.status} onValueChange={v => setFormData({...formData, status: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_started">To Do</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={!formData.subjectId || !formData.title || createAssignment.isPending}>
                  Save Assignment
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 min-h-0">
        {columnConfig.map(col => (
          <div key={col.id} className="flex flex-col bg-muted/40 rounded-2xl p-4 h-full border border-border/50">
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center">
                <div className={`w-2.5 h-2.5 rounded-full mr-2 ${col.dotClass}`} />
                <h3 className="font-semibold text-sm">{col.title}</h3>
              </div>
              <span className="bg-background/80 text-xs font-medium px-2 py-0.5 rounded-full border shadow-sm">
                {col.items.length}
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3 pb-2 pr-1 custom-scrollbar">
              {col.items.map(assignment => (
                <Card key={assignment.id} className="border-none shadow-sm hover:shadow-md transition-shadow cursor-grab group">
                  <div className="h-1 w-full rounded-t-xl" style={{ backgroundColor: assignment.subjectColor || 'hsl(var(--primary))' }} />
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <h4 className="font-medium text-sm leading-snug">{assignment.title}</h4>
                      <Badge variant={
                        assignment.priority === "high" ? "destructive" :
                        assignment.priority === "medium" ? "warning" : "soft"
                      } className="capitalize text-[10px] px-1.5 py-0 h-4">
                        {assignment.priority}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center text-xs font-medium text-muted-foreground mb-3">
                      {assignment.subjectName}
                    </div>

                    <div className="flex items-center justify-between mt-auto">
                      {assignment.dueDate ? (
                        <div className="flex items-center text-xs text-muted-foreground">
                          <CalendarIcon className="w-3 h-3 mr-1" />
                          {format(parseISO(assignment.dueDate), "MMM d")}
                        </div>
                      ) : <div />}
                      
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Select 
                          value={assignment.status} 
                          onValueChange={(v) => handleStatusChange(assignment.id, v)}
                        >
                          <SelectTrigger className="h-6 w-24 text-[10px] px-2 py-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="not_started">To Do</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {col.items.length === 0 && (
                <div className="h-24 border-2 border-dashed border-border/50 rounded-xl flex items-center justify-center text-muted-foreground text-xs font-medium">
                  Drop here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
