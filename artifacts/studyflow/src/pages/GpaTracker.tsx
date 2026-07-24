import { useGetGpaSummary, useGetGradeEntries, useCreateGradeEntry, useDeleteGradeEntry, useGetSubjects } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Plus, GraduationCap, Trash2 } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getGetGpaSummaryQueryKey, getGetGradeEntriesQueryKey } from "@workspace/api-client-react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts"

const GRADE_POINTS: Record<string, number> = {
  "A+": 5.0, "A": 5.0, "A-": 4.7,
  "B+": 4.3, "B": 4.0, "B-": 3.7,
  "C+": 3.3, "C": 3.0, "C-": 2.7,
  "D+": 2.3, "D": 2.0, "F": 0.0
}

export default function GpaTracker() {
  const { data: summary, isLoading: isSummaryLoading } = useGetGpaSummary()
  const { data: entries } = useGetGradeEntries()
  const { data: subjects } = useGetSubjects()
  
  const createGrade = useCreateGradeEntry()
  const deleteGrade = useDeleteGradeEntry()
  const queryClient = useQueryClient()
  
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    subjectId: "",
    courseName: "",
    creditUnits: "3",
    grade: "A",
    semester: "Current Semester"
  })

  const [targetGpa, setTargetGpa] = useState("4.5")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Use subject name if a subject is selected
    const selectedSubject = subjects?.find(s => s.id.toString() === formData.subjectId)
    const finalCourseName = selectedSubject ? selectedSubject.name : formData.courseName

    createGrade.mutate(
      { data: {
        subjectId: formData.subjectId ? parseInt(formData.subjectId) : undefined,
        courseName: finalCourseName,
        creditUnits: parseFloat(formData.creditUnits),
        grade: formData.grade,
        gradePoints: GRADE_POINTS[formData.grade] || 0,
        semester: formData.semester
      }},
      {
        onSuccess: () => {
          setOpen(false)
          setFormData({ ...formData, courseName: "", subjectId: "" })
          queryClient.invalidateQueries({ queryKey: getGetGradeEntriesQueryKey() })
          queryClient.invalidateQueries({ queryKey: getGetGpaSummaryQueryKey() })
        }
      }
    )
  }

  const handleDelete = (id: number) => {
    if (confirm("Delete this grade entry?")) {
      deleteGrade.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGradeEntriesQueryKey() })
          queryClient.invalidateQueries({ queryKey: getGetGpaSummaryQueryKey() })
        }
      })
    }
  }

  const gpaData = summary?.semesterBreakdown || []

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GPA Tracker</h1>
          <p className="text-muted-foreground mt-1">Monitor your academic performance.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Grade
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add Course Grade</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Link to Subject (Optional)</Label>
                  <Select value={formData.subjectId} onValueChange={v => setFormData({...formData, subjectId: v, courseName: ""})}>
                    <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None (Custom Course)</SelectItem>
                      {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {!formData.subjectId && (
                  <div className="grid gap-2">
                    <Label>Course Name</Label>
                    <Input value={formData.courseName} onChange={e => setFormData({...formData, courseName: e.target.value})} required={!formData.subjectId} />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Semester</Label>
                    <Input value={formData.semester} onChange={e => setFormData({...formData, semester: e.target.value})} placeholder="e.g. Fall 2023" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Credits / Units</Label>
                    <Input type="number" step="0.5" value={formData.creditUnits} onChange={e => setFormData({...formData, creditUnits: e.target.value})} required />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Grade</Label>
                  <Select value={formData.grade} onValueChange={v => setFormData({...formData, grade: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.keys(GRADE_POINTS).map(grade => (
                        <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createGrade.isPending || (!formData.subjectId && !formData.courseName)}>
                  Save Grade
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-md bg-primary text-primary-foreground">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center h-full">
            <GraduationCap className="h-12 w-12 opacity-80 mb-4" />
            <p className="text-sm font-medium opacity-80">Cumulative GPA</p>
            <div className="text-6xl font-bold mt-2 mb-2 tracking-tighter">
              {summary?.currentGpa?.toFixed(2) || "0.00"}
            </div>
            <p className="text-sm opacity-80 mt-2">
              Based on {summary?.totalCredits || 0} total credits
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm md:col-span-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Semester Breakdown</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Target:</span>
              <Input 
                className="w-16 h-7 text-xs px-2" 
                value={targetGpa} 
                onChange={e => setTargetGpa(e.target.value)} 
                type="number" 
                step="0.1" 
              />
            </div>
          </CardHeader>
          <CardContent className="pt-4 h-[250px]">
            {gpaData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gpaData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="semester" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 5.0]} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="gpa" radius={[4, 4, 0, 0]} maxBarSize={50}>
                    {gpaData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={
                        entry.gpa >= parseFloat(targetGpa) 
                          ? 'hsl(var(--primary))' 
                          : 'hsl(var(--primary)/0.4)'
                      } />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Add grades to see your GPA trend over time
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Grade History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground text-xs uppercase border-y">
                <tr>
                  <th className="px-6 py-3 font-semibold">Course</th>
                  <th className="px-6 py-3 font-semibold">Semester</th>
                  <th className="px-6 py-3 font-semibold text-center">Credits</th>
                  <th className="px-6 py-3 font-semibold text-center">Grade</th>
                  <th className="px-6 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {entries?.map(entry => (
                  <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground">{entry.courseName}</td>
                    <td className="px-6 py-4">{entry.semester || "—"}</td>
                    <td className="px-6 py-4 text-center">{entry.creditUnits}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                        {entry.grade}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(entry.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {(!entries || entries.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No grade entries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
