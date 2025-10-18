"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Mail, Phone, Chrome, Loader2 } from "lucide-react"
import { signIn, signUp } from "@/lib/firebase-auth"

interface LoginPageProps {
  onAuthenticate: () => void
}

export function LoginPage({ onAuthenticate }: LoginPageProps) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (isSignUp) {
        if (!displayName) {
          setError("Please enter your name")
          setIsLoading(false)
          return
        }
        await signUp(email, password, displayName)
      } else {
        await signIn(email, password)
      }
      onAuthenticate()
    } catch (err: any) {
      console.error("[v0] Auth error:", err)
      setError(err.message || "Authentication failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl w-full">
        {/* Left Side - Branding */}
        <div className="flex flex-col justify-center items-start space-y-8">
          <div>
            <h1 className="text-5xl font-bold text-primary mb-2">NovaChat</h1>
            <p className="text-xl text-muted-foreground">Connect instantly. Chat freely.</p>
          </div>
          <div className="space-y-4 text-foreground">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                <div className="w-2 h-2 rounded-full bg-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Real-time Messaging</h3>
                <p className="text-sm text-muted-foreground">Instant message delivery</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                <div className="w-2 h-2 rounded-full bg-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Group Chats</h3>
                <p className="text-sm text-muted-foreground">Connect with multiple people</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                <div className="w-2 h-2 rounded-full bg-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Secure & Private</h3>
                <p className="text-sm text-muted-foreground">Your messages are encrypted</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Auth Form */}
        <div className="flex items-center justify-center">
          <Card className="w-full max-w-md p-8 shadow-lg">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground">{isSignUp ? "Create Account" : "Welcome Back"}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {isSignUp ? "Join NovaChat today" : "Sign in to your account"}
                </p>
              </div>

              {error && <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md">{error}</div>}

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Full Name</label>
                    <Input
                      type="text"
                      placeholder="Your name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full"
                      disabled={isLoading}
                    />
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Email</label>
                  <Input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full"
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Password</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full"
                    disabled={isLoading}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isSignUp ? "Creating Account..." : "Signing In..."}
                    </>
                  ) : (
                    <>{isSignUp ? "Create Account" : "Sign In"}</>
                  )}
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-card text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Button variant="outline" className="w-full bg-transparent" disabled={isLoading}>
                  <Chrome className="w-4 h-4" />
                </Button>
                <Button variant="outline" className="w-full bg-transparent" disabled={isLoading}>
                  <Mail className="w-4 h-4" />
                </Button>
                <Button variant="outline" className="w-full bg-transparent" disabled={isLoading}>
                  <Phone className="w-4 h-4" />
                </Button>
              </div>

              <div className="text-center text-sm">
                <span className="text-muted-foreground">
                  {isSignUp ? "Already have an account? " : "Don't have an account? "}
                </span>
                <button
                  onClick={() => {
                    setIsSignUp(!isSignUp)
                    setError("")
                  }}
                  className="text-primary hover:underline font-semibold"
                  disabled={isLoading}
                >
                  {isSignUp ? "Sign In" : "Sign Up"}
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
