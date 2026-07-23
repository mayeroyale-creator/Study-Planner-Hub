import { useGetSubjects, useCreateSubject } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Link } from "wouter"
import { BookOpen, Plus, MapPin, User, Hash } from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { useQueryClient } from "@tanstack/react-query"
import { getGetSubjectsQueryKey } from "@workspace/api-client-react"

const COLORS = [
  "#3b82f6", "#8b5cf6", "#6366f1", "#a855f7", 
  "#ec4899", "#d946ef", "#f43f5e", "#f43f5e", 
  "#14b8a6", "#0ea5e9", "#06b6d4"
]

export default function Subjects() {
  const { data: subjects, isLoading } = useGetSubjects()
  const createSubject = useCreateSubject()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    professor: "",
    room: "",
    color: COLORS[0]
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createSubject.mutate(
      { data: formData },
      {
        onSuccess: () => {
          setOpen(false)
          setFormData({ name: "", code: "", professor: "", room: "", color: COLORS[0] })
          queryClient.invalidateQueries({ queryKey: getGetSubjectsQueryKey() })
        }
      }
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subjects</h1>
          <p className="text-muted-foreground mt-1">Manage your courses and study materials.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add New Subject</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Subject Name</Label>
                  <Input 
                    id="name" 
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})} 
                    placeholder="e.g. Advanced Calculus" 
                    required 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="code">Course Code</Label>
                    <Input 
                      id="code" 
                      value={formData.code} 
                      onChange={e => setFormData({...formData, code: e.target.value})} 
                      placeholder="e.g. MATH301" 
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="room">Room</Label>
                    <Input 
                      id="room" 
                      value={formData.room} 
                      onChange={e => setFormData({...formData, room: e.target.value})} 
                      placeholder="e.g. Science Bldg 104" 
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="professor">Professor</Label>
                  <Input 
                    id="professor" 
                    value={formData.professor} 
                    onChange={e => setFormData({...formData, professor: e.target.value})} 
                    placeholder="e.g. Dr. Smith" 
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Color Code</Label>
                  <div className="flex gap-2 flex-wrap">
                    {COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData({...formData, color})}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${formData.color === color ? 'scale-110 border-foreground' : 'border-transparent hover:scale-110'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createSubject.isPending}>
                  {createSubject.isPending ? "Adding..." : "Save Subject"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-2xl" />)}
        </div>
      ) : subjects?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border rounded-2xl bg-card/50 border-dashed">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <BookOpen className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-xl font-semibold">No subjects yet</h3>
          <p className="text-muted-foreground max-w-sm mt-2 mb-6">
            Get started by adding your courses for this semester. You'll be able to track assignments, grades, and notes for each.
          </p>
          <Button onClick={() => setOpen(true)} variant="outline">
            <Plus className="mr-2 h-4 w-4" /> Add Your First Subject
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects?.map((subject) => (
            <Link key={subject.id} href={`/subjects/${subject.id}`}>
              <Card className="h-full border-none shadow-sm hover:shadow-md transition-all hover:-translate-y-1 cursor-pointer overflow-hidden group">
                <div className="h-2 w-full" style={{ backgroundColor: subject.color || 'hsl(var(--primary))' }} />
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2">
                      {subject.name}
                    </h3>
                  </div>
                  {subject.code && (
                    <div className="flex items-center text-xs text-muted-foreground mt-2 font-medium bg-muted/50 w-fit px-2 py-1 rounded-md">
                      <Hash className="w-3 h-3 mr-1 opacity-70" />
                      {subject.code}
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-2.5">
                    {subject.professor && (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <User className="w-4 h-4 mr-2.5 opacity-60" />
                        <span className="truncate">{subject.professor}</span>
                      </div>
                    )}
                    {subject.room && (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4 mr-2.5 opacity-60" />
                        <span className="truncate">{subject.room}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
