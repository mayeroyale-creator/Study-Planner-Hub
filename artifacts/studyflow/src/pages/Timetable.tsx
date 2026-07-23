import { useGetTimetableEntries, useGetSubjects, useCreateTimetableEntry, useDeleteTimetableEntry } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { CalendarDays, Plus, Clock, MapPin, X } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetTimetableEntriesQueryKey } from "@workspace/api-client-react"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const HOURS = Array.from({ length: 14 }, (_, i) => i + 8) // 8 AM to 9 PM

export default function Timetable() {
  const { data: entries, isLoading } = useGetTimetableEntries()
  const { data: subjects } = useGetSubjects()
  const createEntry = useCreateTimetableEntry()
  const deleteEntry = useDeleteTimetableEntry()
  const queryClient = useQueryClient()
  
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    subjectId: "",
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "10:30",
    location: ""
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createEntry.mutate(
      { data: {
        subjectId: parseInt(formData.subjectId),
        dayOfWeek: parseInt(formData.dayOfWeek),
        startTime: formData.startTime,
        endTime: formData.endTime,
        location: formData.location
      }},
      {
        onSuccess: () => {
          setOpen(false)
          setFormData({ subjectId: "", dayOfWeek: "1", startTime: "09:00", endTime: "10:30", location: "" })
          queryClient.invalidateQueries({ queryKey: getGetTimetableEntriesQueryKey() })
        }
      }
    )
  }

  const handleDelete = (id: number) => {
    if (confirm("Delete this class?")) {
      deleteEntry.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetTimetableEntriesQueryKey() })
      })
    }
  }

  // Group entries by day
  const entriesByDay = DAYS.map((_, i) => (entries || []).filter(e => e.dayOfWeek === i).sort((a, b) => a.startTime.localeCompare(b.startTime)))

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Timetable</h1>
          <p className="text-muted-foreground mt-1">Your weekly class schedule.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Class
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add Class to Timetable</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Subject</Label>
                  <Select value={formData.subjectId} onValueChange={v => setFormData({...formData, subjectId: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects?.map(s => (
                        <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Day of Week</Label>
                  <Select value={formData.dayOfWeek} onValueChange={v => setFormData({...formData, dayOfWeek: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((day, i) => (
                        <SelectItem key={i} value={i.toString()}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Start Time</Label>
                    <Input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} required />
                  </div>
                  <div className="grid gap-2">
                    <Label>End Time</Label>
                    <Input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} required />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Location / Room</Label>
                  <Input value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} placeholder="e.g. Room 302" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={!formData.subjectId || createEntry.isPending}>
                  {createEntry.isPending ? "Adding..." : "Save Class"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="h-[600px] bg-muted animate-pulse rounded-2xl" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5 gap-4">
          {DAYS.slice(1, 6).map((day, i) => { // Monday to Friday
            const dayEntries = entriesByDay[i + 1]
            return (
              <Card key={day} className="border-none shadow-sm overflow-hidden flex flex-col bg-card/50">
                <div className="p-3 text-center border-b bg-card font-medium text-sm">
                  {day}
                </div>
                <CardContent className="p-3 flex-1 space-y-3 min-h-[400px]">
                  {dayEntries.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 py-10">
                      <p className="text-xs">Free</p>
                    </div>
                  ) : (
                    dayEntries.map(entry => (
                      <div 
                        key={entry.id} 
                        className="relative group rounded-xl p-3 shadow-sm border border-transparent hover:border-border transition-colors bg-card"
                      >
                        <div 
                          className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" 
                          style={{ backgroundColor: entry.subjectColor || 'hsl(var(--primary))' }} 
                        />
                        <button 
                          onClick={() => handleDelete(entry.id)}
                          className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-all"
                        >
                          <X size={14} />
                        </button>
                        <div className="font-semibold text-sm pr-6 leading-tight">{entry.subjectName}</div>
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Clock className="w-3 h-3 mr-1.5" />
                            {entry.startTime} - {entry.endTime}
                          </div>
                          {entry.location && (
                            <div className="flex items-center text-xs text-muted-foreground truncate">
                              <MapPin className="w-3 h-3 mr-1.5 flex-shrink-0" />
                              <span className="truncate">{entry.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
