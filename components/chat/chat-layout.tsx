"use client"

import { useState, useEffect } from "react"
import { ChatSidebar } from "./chat-sidebar"
import { ChatWindow } from "./chat-window"
import { SettingsPage } from "../settings/settings-page"
import { GroupSettings } from "../groups/group-settings"
import { getCurrentUser } from "@/lib/firebase-auth"
import { getUserGroups } from "@/lib/firebase-groups"

type View = "chat" | "settings" | "group-settings"

interface GroupMember {
  id: string
  name: string
  avatar: string
  role: "admin" | "member"
}

export function ChatLayout() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null)
  const [currentView, setCurrentView] = useState<View>("chat")
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [currentGroupName, setCurrentGroupName] = useState("")
  const [currentGroupMembers, setCurrentGroupMembers] = useState<GroupMember[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const user = getCurrentUser()
    setCurrentUser(user)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (currentUser) {
      loadUserGroups()
    }
  }, [currentUser])

  const loadUserGroups = async () => {
    if (!currentUser) return
    try {
      const groups = await getUserGroups(currentUser.uid)
      if (groups.length > 0) {
        setSelectedChat(groups[0].id)
      }
    } catch (error) {
      console.error("[v0] Error loading groups:", error)
    }
  }

  const handleRemoveMember = (memberId: string) => {
    setCurrentGroupMembers((prev) => prev.filter((m) => m.id !== memberId))
  }

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-background">Loading...</div>
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <ChatSidebar
        selectedChat={selectedChat}
        onSelectChat={setSelectedChat}
        onSettingsClick={() => setCurrentView("settings")}
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        currentUserId={currentUser?.uid}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {currentView === "chat" ? (
          <ChatWindow
            chatId={selectedChat}
            onBackClick={() => setCurrentView("chat")}
            onSettingsClick={() => setCurrentView("group-settings")}
            currentUserId={currentUser?.uid}
          />
        ) : currentView === "settings" ? (
          <SettingsPage onBackClick={() => setCurrentView("chat")} currentUser={currentUser} />
        ) : (
          <GroupSettings
            groupId={selectedChat || ""}
            groupName={currentGroupName}
            members={currentGroupMembers}
            onBackClick={() => setCurrentView("chat")}
            onLeaveGroup={() => setCurrentView("chat")}
            onRemoveMember={handleRemoveMember}
          />
        )}
      </div>
    </div>
  )
}
