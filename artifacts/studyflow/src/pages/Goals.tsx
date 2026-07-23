import { useGetGoals, useCreateGoal, useUpdateGoal, useDeleteGoal, useCreateSubtask, useUpdateSubtask, useDeleteSubtask } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Plus, Target, Trash2, Calendar as CalendarIcon, ChevronRight } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetGoalsQueryKey } from "@workspace/api-client-react"
import { format, parseISO } from "date-fns"

export default function Goals() {
  const { data: goals, isLoading } = useGetGoals()
  const createGoal = useCreateGoal()
  const deleteGoal = useDeleteGoal()
  const createSubtask = useCreateSubtask()
  const updateSubtask = useUpdateSubtask()
  const deleteSubtask = useDeleteSubtask()
  const queryClient = useQueryClient()
  
  const [openGoal, setOpenGoal] = useState(false)
  const [goalType, setGoalType] = useState<"short_term" | "long_term">("short_term")
  const [formData, setFormData] = useState({
    title: "",
    targetDate: "",
  })

  const [activeGoalId, setActiveGoalId] = useState<number | null>(null)
  const [newSubtask, setNewSubtask] = useState("")

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault()
    createGoal.mutate(
      { data: {
        title: formData.title,
        type: goalType,
        targetDate: formData.targetDate ? new Date(formData.targetDate).toISOString() : undefined,
        progress: 0
      }},
      {
        onSuccess: () => {
          setOpenGoal(false)
          setFormData({ title: "", targetDate: "" })
          queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() })
        }
      }
    )
  }

  const handleDeleteGoal = (id: number) => {
    if (confirm("Delete this goal?")) {
      deleteGoal.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() })
      })
    }
  }

  const handleAddSubtask = (e: React.FormEvent, goalId: number) => {
    e.preventDefault()
    if (!newSubtask.trim()) return
    createSubtask.mutate(
      { data: { title: newSubtask, goalId } as any }, // Assuming API expects goalId in body or route
      {
        onSuccess: () => {
          setNewSubtask("")
          setActiveGoalId(null)
          queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() })
        }
      }
    )
  }

  const toggleSubtask = (id: number, completed: boolean) => {
    updateSubtask.mutate(
      { id, data: { completed: !completed } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() }) }
    )
  }

  const shortTerm = goals?.filter(g => g.type === "short_term") || []
  const longTerm = goals?.filter(g => g.type === "long_term") || []

  const GoalColumn = ({ title, items, type }: { title: string, items: any[], type: any }) => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between pb-2 border-b">
        <h2 className="font-semibold text-lg flex items-center gap-2">
          {title}
          <span className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded-full">{items.length}</span>
        </h2>
        <Button variant="ghost" size="sm" onClick={() => { setGoalType(type); setOpenGoal(true); }} className="h-8">
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>

      <div className="space-y-4">
        {items.map(goal => (
          <Card key={goal.id} className="border-none shadow-sm bg-card hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <div className="pr-4">
                  <h3 className="font-semibold text-base leading-tight">{goal.title}</h3>
                  {goal.targetDate && (
                    <div className="flex items-center text-xs text-muted-foreground mt-1.5">
                      <CalendarIcon className="w-3 h-3 mr-1" />
                      Target: {format(parseISO(goal.targetDate), "MMM d, yyyy")}
                    </div>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDeleteGoal(goal.id)} className="h-8 w-8 -mt-1 -mr-2 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="mb-4 space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Progress</span>
                  <span className="text-primary">{goal.progress}%</span>
                </div>
                <Progress value={goal.progress} className="h-1.5" />
              </div>

              <div className="space-y-2 pt-3 border-t">
                {goal.subtasks?.map((st: any) => (
                  <div key={st.id} className="flex items-start gap-3 group">
                    <div className="pt-0.5">
                      <Checkbox 
                        checked={st.completed} 
                        onCheckedChange={() => toggleSubtask(st.id, st.completed)} 
                        className="h-4 w-4 rounded-sm border-muted-foreground/30 data-[state=checked]:bg-primary"
                      />
                    </div>
                    <span className={`text-sm flex-1 ${st.completed ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                      {st.title}
                    </span>
                    <button 
                      onClick={() => {
                        deleteSubtask.mutate({ id: st.id }, {
                          onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() })
                        })
                      }}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {activeGoalId === goal.id ? (
                  <form onSubmit={(e) => handleAddSubtask(e, goal.id)} className="flex items-center gap-2 mt-2">
                    <Input 
                      autoFocus
                      size={1}
                      className="h-7 text-xs flex-1 px-2" 
                      placeholder="New subtask..." 
                      value={newSubtask} 
                      onChange={e => setNewSubtask(e.target.value)} 
                    />
                    <Button type="submit" size="sm" className="h-7 px-2 text-xs">Add</Button>
                    <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setActiveGoalId(null)}>Cancel</Button>
                  </form>
                ) : (
                  <button 
                    onClick={() => setActiveGoalId(goal.id)}
                    className="flex items-center text-xs text-muted-foreground hover:text-primary mt-2 font-medium transition-colors"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add subtask
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 && (
          <div className="text-center py-10 bg-muted/30 rounded-2xl border border-dashed text-muted-foreground text-sm">
            No {title.toLowerCase()} set yet.
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Goals</h1>
          <p className="text-muted-foreground mt-1">Set targets and track your progress.</p>
        </div>
      </div>

      <Dialog open={openGoal} onOpenChange={setOpenGoal}>
        <DialogContent>
          <form onSubmit={handleAddGoal}>
            <DialogHeader>
              <DialogTitle>Add New Goal</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Title</Label>
                <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required placeholder="e.g. Pass final exam" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Type</Label>
                  <div className="flex bg-muted p-1 rounded-lg">
                    <button type="button" onClick={() => setGoalType('short_term')} className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${goalType === 'short_term' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>Short-term</button>
                    <button type="button" onClick={() => setGoalType('long_term')} className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${goalType === 'long_term' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}>Long-term</button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Target Date (Optional)</Label>
                  <Input type="date" value={formData.targetDate} onChange={e => setFormData({...formData, targetDate: e.target.value})} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={!formData.title || createGoal.isPending}>
                Save Goal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4"><div className="h-48 bg-muted animate-pulse rounded-2xl"/><div className="h-48 bg-muted animate-pulse rounded-2xl"/></div>
          <div className="space-y-4"><div className="h-48 bg-muted animate-pulse rounded-2xl"/></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          <GoalColumn title="Short-term Goals" type="short_term" items={shortTerm} />
          <GoalColumn title="Long-term Goals" type="long_term" items={longTerm} />
        </div>
      )}
    </div>
  )
}

function XIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  )
}
