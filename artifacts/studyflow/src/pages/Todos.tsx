import { useGetTodos, useCreateTodo, useUpdateTodo, useDeleteTodo } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Plus, Calendar as CalendarIcon, Trash2, Tag } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetTodosQueryKey } from "@workspace/api-client-react"
import { format, parseISO } from "date-fns"

export default function Todos() {
  const { data: todos, isLoading } = useGetTodos()
  const createTodo = useCreateTodo()
  const updateTodo = useUpdateTodo()
  const deleteTodo = useDeleteTodo()
  const queryClient = useQueryClient()
  
  const [newTask, setNewTask] = useState("")
  const [category, setCategory] = useState<any>("personal")
  const [dueDate, setDueDate] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.trim()) return

    createTodo.mutate(
      { data: {
        title: newTask,
        category,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      }},
      {
        onSuccess: () => {
          setNewTask("")
          setDueDate("")
          setIsAdding(false)
          queryClient.invalidateQueries({ queryKey: getGetTodosQueryKey() })
        }
      }
    )
  }

  const toggleComplete = (id: number, completed: boolean) => {
    // Optimistic patch for better UX
    queryClient.setQueryData(getGetTodosQueryKey(), (old: any) => {
      if (!old) return old
      return old.map((t: any) => t.id === id ? { ...t, completed: !completed } : t)
    })
    
    updateTodo.mutate(
      { id, data: { completed: !completed } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetTodosQueryKey() }) }
    )
  }

  const handleDelete = (id: number) => {
    deleteTodo.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetTodosQueryKey() })
    })
  }

  const filterTodos = (filter: string) => {
    const list = todos || []
    if (filter === "all") return list
    return list.filter(t => t.category === filter)
  }

  const getCategoryBadge = (cat: string) => {
    switch(cat) {
      case 'urgent': return <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">Urgent</Badge>
      case 'study_session': return <Badge variant="default" className="px-1.5 py-0 text-[10px] bg-indigo-500">Study Session</Badge>
      case 'personal': return <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">Personal</Badge>
      default: return null
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">To-Do List</h1>
          <p className="text-muted-foreground mt-1">Keep track of your daily tasks.</p>
        </div>
        <Button onClick={() => setIsAdding(!isAdding)} className="shadow-sm">
          <Plus className="mr-2 h-4 w-4" />
          Add Task
        </Button>
      </div>

      {isAdding && (
        <Card className="border shadow-sm bg-card mb-6 animate-in slide-in-from-top-4 fade-in duration-300">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handleAdd} className="space-y-4">
              <Input 
                autoFocus
                placeholder="What needs to be done?" 
                value={newTask}
                onChange={e => setNewTask(e.target.value)}
                className="text-base h-12"
              />
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 border rounded-lg p-1 bg-muted/50">
                  {['personal', 'study_session', 'urgent'].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${category === cat ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="date" 
                    value={dueDate} 
                    onChange={e => setDueDate(e.target.value)} 
                    className="h-9 w-[140px] text-xs" 
                  />
                </div>
                <div className="flex-1" />
                <Button type="button" variant="ghost" onClick={() => setIsAdding(false)}>Cancel</Button>
                <Button type="submit" disabled={!newTask.trim() || createTodo.isPending}>Save</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-6 h-12 w-full sm:w-auto overflow-x-auto justify-start p-1 bg-transparent border-b rounded-none px-0">
          <TabsTrigger value="all" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 pt-2">All Tasks</TabsTrigger>
          <TabsTrigger value="study_session" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 pt-2">Study Sessions</TabsTrigger>
          <TabsTrigger value="urgent" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 pt-2">Urgent</TabsTrigger>
          <TabsTrigger value="personal" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 pt-2">Personal</TabsTrigger>
        </TabsList>

        {["all", "study_session", "urgent", "personal"].map(tabValue => (
          <TabsContent key={tabValue} value={tabValue} className="mt-0">
            {isLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}
              </div>
            ) : filterTodos(tabValue).length > 0 ? (
              <div className="space-y-3">
                {filterTodos(tabValue)
                  .sort((a, b) => Number(a.completed) - Number(b.completed))
                  .map(todo => (
                  <div 
                    key={todo.id} 
                    className={`group flex items-start sm:items-center gap-4 p-4 rounded-xl border transition-all ${todo.completed ? 'bg-muted/30 border-transparent' : 'bg-card shadow-sm hover:border-primary/30 hover:shadow-md'}`}
                  >
                    <div className="pt-0.5 sm:pt-0">
                      <Checkbox 
                        checked={todo.completed} 
                        onCheckedChange={() => toggleComplete(todo.id, todo.completed)} 
                        className={todo.completed ? "opacity-50" : ""}
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm sm:text-base font-medium transition-colors ${todo.completed ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                        {todo.title}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-1.5">
                        {getCategoryBadge(todo.category)}
                        
                        {todo.dueDate && (
                          <span className={`text-[11px] flex items-center ${todo.completed ? 'text-muted-foreground/60' : 'text-muted-foreground'}`}>
                            <CalendarIcon className="mr-1 h-3 w-3" />
                            {format(parseISO(todo.dueDate), "MMM d, yyyy")}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(todo.id)}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8 ml-auto shrink-0 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 border-2 border-dashed rounded-2xl text-muted-foreground">
                <CheckSquareIcon className="h-10 w-10 mx-auto opacity-20 mb-3" />
                <p className="font-medium">No tasks found</p>
                <p className="text-sm mt-1">You're all caught up in this category.</p>
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

function CheckSquareIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
}
