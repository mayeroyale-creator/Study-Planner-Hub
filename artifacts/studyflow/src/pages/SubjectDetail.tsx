import { useGetSubject, useUpdateSubject, useDeleteSubject, useGetAssignments, useGetTimetableEntries } from "@workspace/api-client-react"
import { useParams, Link, useLocation } from "wouter"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, BookOpen, Clock, CalendarDays, MapPin, User, Hash, Pencil, Trash2 } from "lucide-react"
import { format, parseISO } from "date-fns"
import { useState, useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetSubjectQueryKey } from "@workspace/api-client-react"

export default function SubjectDetail() {
  const params = useParams()
  const id = Number(params.id)
  const [, setLocation] = useLocation()
  const queryClient = useQueryClient()
  
  const { data: subject, isLoading } = useGetSubject(id, { 
    query: { enabled: !!id, queryKey: getGetSubjectQueryKey(id) } 
  })
  
  const { data: allAssignments } = useGetAssignments()
  const { data: allTimetable } = useGetTimetableEntries()
  const updateSubject = useUpdateSubject()
  const deleteSubject = useDeleteSubject()

  const [notes, setNotes] = useState("")
  const notesRef = useRef<HTMLTextAreaElement>(null)
  const lastSavedNotes = useRef("")
  const initialized = useRef(false)

  // Auto-save logic
  useEffect(() => {
    if (subject && !initialized.current) {
      setNotes(subject.studyNotes || "")
      lastSavedNotes.current = subject.studyNotes || ""
      initialized.current = true
    }
  }, [subject])

  useEffect(() => {
    if (!initialized.current) return
    const timer = setTimeout(() => {
      if (notes !== lastSavedNotes.current) {
        updateSubject.mutate(
          { id, data: { studyNotes: notes } },
          {
            onSuccess: () => {
              lastSavedNotes.current = notes
              // Only patch cache, don't invalidate to avoid cursor jump
              queryClient.setQueryData(getGetSubjectQueryKey(id), (old: any) => 
                old ? { ...old, studyNotes: notes } : old
              )
            }
          }
        )
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [notes, id, updateSubject, queryClient])

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this subject?")) {
      deleteSubject.mutate({ id }, {
        onSuccess: () => setLocation("/subjects")
      })
    }
  }

  if (isLoading) return <div className="p-8">Loading...</div>
  if (!subject) return <div className="p-8">Subject not found</div>

  const subjectAssignments = allAssignments?.filter(a => a.subjectId === id) || []
  const subjectClasses = allTimetable?.filter(t => t.subjectId === id) || []
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/subjects" className="hover:text-foreground flex items-center">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Subjects
        </Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card p-6 rounded-2xl border shadow-sm relative overflow-hidden">
        <div 
          className="absolute left-0 top-0 bottom-0 w-2" 
          style={{ backgroundColor: subject.color || 'hsl(var(--primary))' }} 
        />
        <div className="pl-4">
          <h1 className="text-3xl font-bold tracking-tight">{subject.name}</h1>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3 text-sm text-muted-foreground">
            {subject.code && (
              <div className="flex items-center"><Hash className="w-4 h-4 mr-1.5" />{subject.code}</div>
            )}
            {subject.professor && (
              <div className="flex items-center"><User className="w-4 h-4 mr-1.5" />{subject.professor}</div>
            )}
            {subject.room && (
              <div className="flex items-center"><MapPin className="w-4 h-4 mr-1.5" />{subject.room}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 pl-4 md:pl-0">
          <Button variant="outline" size="sm" onClick={handleDelete} className="text-destructive hover:text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-sm h-[500px] flex flex-col">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center">
                <BookOpen className="mr-2 h-5 w-5 text-primary" />
                Study Notes & Syllabus
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <textarea
                ref={notesRef}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Write your syllabus summary, study plan, or general notes for this course here... (Auto-saves)"
                className="w-full h-full resize-none outline-none p-6 bg-transparent text-sm leading-relaxed"
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg">Class Schedule</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {subjectClasses.length > 0 ? (
                <div className="space-y-3">
                  {subjectClasses.map(cls => (
                    <div key={cls.id} className="flex items-center gap-3 text-sm">
                      <div className="w-10 text-center font-medium bg-muted rounded px-2 py-1 text-xs">
                        {days[cls.dayOfWeek]}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{cls.startTime} - {cls.endTime}</div>
                        {cls.location && <div className="text-muted-foreground text-xs">{cls.location}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No classes scheduled.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg">Assignments</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {subjectAssignments.length > 0 ? (
                <div className="space-y-4">
                  {subjectAssignments.map(a => (
                    <div key={a.id} className="flex flex-col gap-1.5 pb-4 last:pb-0 border-b last:border-0">
                      <div className="flex justify-between items-start">
                        <span className="font-medium text-sm leading-tight pr-2">{a.title}</span>
                        <Badge variant={a.status === 'completed' ? 'success' : 'outline'} className="text-[10px] px-1.5 py-0">
                          {a.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      {a.dueDate && (
                        <div className="text-xs text-muted-foreground flex items-center">
                          <Clock className="mr-1 h-3 w-3" />
                          Due: {format(parseISO(a.dueDate), "MMM d")}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No assignments.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
