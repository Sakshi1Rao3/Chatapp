"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Menu, Plus, Search, Settings, LogOut } from "lucide-react"
import { CreateGroupDialog } from "@/components/groups/create-group-dialog"
import { subscribeToUserChats } from "@/lib/firebase-chat"
import { logOut } from "@/lib/firebase-auth"
import { useRouter } from "next/navigation"

interface ChatSidebarProps {
  selectedChat: string | null
  onSelectChat: (chatId: string) => void
  onSettingsClick: () => void
  isOpen: boolean
  onToggle: () => void
  currentUserId?: string
}

interface Chat {
  id: string
  name: string
  avatar: string
  lastMessage?: string
  timestamp?: string
  unread: number
  type: "direct" | "group"
}

export function ChatSidebar({
  selectedChat,
  onSelectChat,
  onSettingsClick,
  isOpen,
  onToggle,
  currentUserId,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [isSidebarOpen, setIsSidebarOpen] = useState(isOpen)
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [chats, setChats] = useState<Chat[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    if (!currentUserId) return

    const unsubscribe = subscribeToUserChats(currentUserId, (firebaseChats) => {
      const formattedChats = firebaseChats.map((chat) => ({
        id: chat.id,
        name: chat.name || "Direct Chat",
        avatar: chat.avatar || "DC",
        lastMessage: chat.lastMessage,
        timestamp: chat.lastMessageTime ? new Date(chat.lastMessageTime).toLocaleTimeString() : "now",
        unread: 0,
        type: chat.type,
      }))
      setChats(formattedChats)
      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [currentUserId])

  const filteredChats = chats.filter((chat) => chat.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const handleCreateGroup = (groupName: string, members: string[]) => {
    setCreateGroupOpen(false)
    // Group creation is handled in the dialog component
  }

  const handleLogout = async () => {
    try {
      await logOut()
      router.push("/")
    } catch (error) {
      console.error("[v0] Logout error:", error)
    }
  }

  return (
    <>
      {/* Mobile Toggle */}
      <div className="hidden max-sm:flex items-center p-4 bg-card border-b border-border">
        <Button variant="ghost" size="icon" onClick={onToggle}>
          <Menu className="w-5 h-5" />
        </Button>
      </div>

      {/* Sidebar */}
      <div
        className={`${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 fixed sm:relative sm:translate-x-0 z-40 w-80 h-screen bg-sidebar border-r border-sidebar-border flex flex-col`}
      >
        {/* Header */}
        <div className="p-4 border-b border-sidebar-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src="/user-avatar.jpg" />
                <AvatarFallback>NC</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="font-bold text-sidebar-foreground">NovaChat</h1>
                <p className="text-xs text-sidebar-accent-foreground">Online</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onSettingsClick}>
              <Settings className="w-5 h-5 text-sidebar-foreground" />
            </Button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-sidebar-accent-foreground" />
            <Input
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-sidebar-accent text-sidebar-foreground placeholder:text-sidebar-accent-foreground border-0"
            />
          </div>

          {/* New Chat Button */}
          <Button
            onClick={() => setCreateGroupOpen(true)}
            className="w-full bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground gap-2"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </Button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-sidebar-accent-foreground">Loading chats...</div>
          ) : filteredChats.length === 0 ? (
            <div className="p-4 text-center text-sidebar-accent-foreground">No chats yet</div>
          ) : (
            filteredChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-sidebar-accent transition-colors border-b border-sidebar-border ${
                  selectedChat === chat.id ? "bg-sidebar-accent" : ""
                }`}
              >
                <Avatar className="w-12 h-12 flex-shrink-0">
                  <AvatarImage src={`/.jpg?height=48&width=48&query=${chat.avatar}`} />
                  <AvatarFallback>{chat.avatar}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sidebar-foreground truncate">{chat.name}</h3>
                    <span className="text-xs text-sidebar-accent-foreground flex-shrink-0">{chat.timestamp}</span>
                  </div>
                  <p className="text-sm text-sidebar-accent-foreground truncate">{chat.lastMessage || "No messages"}</p>
                </div>
                {chat.unread > 0 && (
                  <div className="w-5 h-5 rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-xs flex items-center justify-center flex-shrink-0">
                    {chat.unread}
                  </div>
                )}
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-sidebar-border">
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent gap-2"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && <div className="fixed inset-0 bg-black/50 sm:hidden z-30" onClick={() => setIsSidebarOpen(false)} />}

      {/* Create Group Dialog */}
      <CreateGroupDialog
        open={createGroupOpen}
        onOpenChange={setCreateGroupOpen}
        onCreateGroup={handleCreateGroup}
        currentUserId={currentUserId}
      />
    </>
  )
}
