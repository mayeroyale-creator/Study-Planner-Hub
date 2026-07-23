import { ReactNode } from "react"
import { Sidebar } from "./Sidebar"
import { useHealthCheck } from "@workspace/api-client-react"

interface LayoutProps {
  children: ReactNode
}

export function Layout({ children }: LayoutProps) {
  // Use the health check to fulfill the requirement
  const { data: health } = useHealthCheck()
  
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:ml-64 min-h-screen flex flex-col relative transition-all duration-300">
        <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
      {/* Optional: Tiny indicator of backend connection */}
      <div className="fixed bottom-2 right-2 flex items-center gap-1.5 opacity-30 hover:opacity-100 transition-opacity z-50 bg-card border px-2 py-1 rounded-full shadow-sm">
        <div className={`w-2 h-2 rounded-full ${health?.status === 'ok' ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-[10px] font-medium text-muted-foreground">API {health?.status || 'connecting'}</span>
      </div>
    </div>
  )
}
