import { useState, useEffect, useRef } from "react"
import { useLogPomodoroSession, useGetTodayPomodoro } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Pause, RotateCcw, Volume2, VolumeX, CheckCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type Mode = "focus" | "shortBreak" | "longBreak"
const DURATIONS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
}

export default function Pomodoro() {
  const [mode, setMode] = useState<Mode>("focus")
  const [timeLeft, setTimeLeft] = useState(DURATIONS.focus)
  const [isActive, setIsActive] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  
  const { data: todayStats } = useGetTodayPomodoro()
  const logSession = useLogPomodoroSession()
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const playBeep = () => {
    if (!soundEnabled) return
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContext) return
    
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gainNode = ctx.createGain()
    
    osc.type = "sine"
    osc.frequency.setValueAtTime(800, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.5)
    
    gainNode.gain.setValueAtTime(0.5, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    
    osc.connect(gainNode)
    gainNode.connect(ctx.destination)
    
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
  }

  const handleComplete = () => {
    setIsActive(false)
    playBeep()
    
    if (mode === "focus") {
      logSession.mutate({ data: { date: new Date().toISOString().split('T')[0], completedBlocks: 1, totalFocusMinutes: 25 } })
    }
  }

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (isActive && timeLeft === 0) {
      handleComplete()
    }
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isActive, timeLeft, mode])

  const toggleTimer = () => setIsActive(!isActive)
  
  const resetTimer = () => {
    setIsActive(false)
    setTimeLeft(DURATIONS[mode])
  }

  const switchMode = (newMode: Mode) => {
    setIsActive(false)
    setMode(newMode)
    setTimeLeft(DURATIONS[newMode])
  }

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const progress = ((DURATIONS[mode] - timeLeft) / DURATIONS[mode]) * 100

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-3xl mx-auto py-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Focus Session</h1>
        <p className="text-muted-foreground mt-2">Minimize distractions and tackle your work.</p>
      </div>

      <Card className="border-none shadow-xl bg-card relative overflow-hidden">
        {/* Progress Background */}
        <div 
          className={cn(
            "absolute bottom-0 left-0 right-0 opacity-10 transition-all duration-1000 ease-linear",
            mode === 'focus' ? 'bg-primary' : mode === 'shortBreak' ? 'bg-emerald-500' : 'bg-indigo-500'
          )}
          style={{ height: `${progress}%` }} 
        />
        
        <CardContent className="p-8 sm:p-12 relative z-10">
          <div className="flex justify-center gap-2 mb-12">
            <Button 
              variant={mode === "focus" ? "default" : "outline"}
              onClick={() => switchMode("focus")}
              className="rounded-full px-6"
            >
              Focus
            </Button>
            <Button 
              variant={mode === "shortBreak" ? "default" : "outline"}
              onClick={() => switchMode("shortBreak")}
              className={cn("rounded-full px-6", mode === "shortBreak" && "bg-emerald-500 hover:bg-emerald-600")}
            >
              Short Break
            </Button>
            <Button 
              variant={mode === "longBreak" ? "default" : "outline"}
              onClick={() => switchMode("longBreak")}
              className={cn("rounded-full px-6", mode === "longBreak" && "bg-indigo-500 hover:bg-indigo-600")}
            >
              Long Break
            </Button>
          </div>

          <div className="flex justify-center mb-12">
            <div className="text-[6rem] sm:text-[8rem] font-bold tabular-nums tracking-tighter leading-none select-none text-foreground">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          </div>

          <div className="flex justify-center items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              className="h-14 w-14 rounded-full"
              onClick={resetTimer}
            >
              <RotateCcw className="h-6 w-6 text-muted-foreground" />
            </Button>
            
            <Button 
              size="lg" 
              className={cn(
                "h-20 w-20 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95",
                mode === 'focus' ? 'bg-primary text-primary-foreground' : 
                mode === 'shortBreak' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 
                'bg-indigo-500 text-white hover:bg-indigo-600'
              )}
              onClick={toggleTimer}
            >
              {isActive ? <Pause className="h-8 w-8" /> : <Play className="h-8 w-8 ml-1" />}
            </Button>
            
            <Button 
              variant="outline" 
              size="icon" 
              className="h-14 w-14 rounded-full"
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? 
                <Volume2 className="h-6 w-6 text-muted-foreground" /> : 
                <VolumeX className="h-6 w-6 text-muted-foreground opacity-50" />
              }
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <div className="bg-muted px-6 py-3 rounded-2xl flex items-center gap-3">
          <CheckCircle className="h-5 w-5 text-primary" />
          <span className="font-medium text-sm">
            Completed today: <strong>{todayStats?.completedBlocks || 0}</strong> blocks 
            ({todayStats?.totalFocusMinutes || 0} mins)
          </span>
        </div>
      </div>
    </div>
  )
}
