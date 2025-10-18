"use client"

import { useState, useEffect } from "react"
import { LoginPage } from "@/components/auth/login-page"
import { ChatLayout } from "@/components/chat/chat-layout"
import { onAuthChange } from "@/lib/firebase-auth"
import { Loader2 } from "lucide-react"

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setIsAuthenticated(!!user)
      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage onAuthenticate={() => setIsAuthenticated(true)} />
  }

  return <ChatLayout />
}
