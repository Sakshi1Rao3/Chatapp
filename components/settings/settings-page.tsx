"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { ArrowLeft, Moon, Sun, Bell, Lock, LogOut } from "lucide-react"
import { logOut } from "@/lib/firebase-auth"
import { useRouter } from "next/navigation"

interface SettingsPageProps {
  onBackClick: () => void
  currentUser?: any
}

export function SettingsPage({ onBackClick, currentUser }: SettingsPageProps) {
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [activeTab, setActiveTab] = useState<"profile" | "privacy" | "notifications" | "appearance">("profile")
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      await logOut()
      router.push("/")
    } catch (error) {
      console.error("[v0] Logout error:", error)
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-border bg-card sticky top-0">
        <Button variant="ghost" size="icon" onClick={onBackClick}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full p-4 space-y-6">
        {/* Profile Section */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Profile</h2>
          <div className="flex items-center gap-4 mb-6">
            <Avatar className="w-16 h-16">
              <AvatarImage src="/user-profile.jpg" />
              <AvatarFallback>{currentUser?.email?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-foreground">{currentUser?.displayName || "User"}</h3>
              <p className="text-sm text-muted-foreground">{currentUser?.email}</p>
              <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                Edit Profile
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground">Bio</label>
              <p className="text-sm text-muted-foreground mt-1">Always learning, always growing</p>
            </div>
          </div>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border">
          {(["profile", "privacy", "notifications", "appearance"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "privacy" && (
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Privacy Settings
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground">Last seen visibility</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground">Online status</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground">Read receipts</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
            </div>
          </Card>
        )}

        {activeTab === "notifications" && (
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Settings
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground">Message notifications</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground">Group notifications</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground">Sound</span>
                <input type="checkbox" defaultChecked className="w-4 h-4" />
              </div>
            </div>
          </Card>
        )}

        {activeTab === "appearance" && (
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              {isDarkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              Appearance
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground">Dark Mode</span>
                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isDarkMode ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isDarkMode ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </Card>
        )}

        {/* Logout */}
        <Button variant="destructive" className="w-full gap-2" onClick={handleLogout} disabled={isLoading}>
          {isLoading ? (
            <>
              <span className="animate-spin">⏳</span>
              Logging out...
            </>
          ) : (
            <>
              <LogOut className="w-4 h-4" />
              Logout
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
