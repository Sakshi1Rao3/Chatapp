"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { ChatBubble } from "./chat-bubble"
import { MessageInput } from "./message-input"
import { ArrowLeft, MoreVertical, Phone, Video } from "lucide-react"
import { subscribeToMessages, sendMessage } from "@/lib/firebase-chat"

interface Message {
  id: string
  sender: "user" | "other"
  content: string
  timestamp: string
  status?: "sent" | "delivered" | "seen"
}

interface ChatWindowProps {
  chatId: string | null
  onBackClick: () => void
  onSettingsClick: () => void
  currentUserId?: string
}

export function ChatWindow({ chatId, onBackClick, onSettingsClick, currentUserId }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    if (!chatId) {
      setIsLoading(false)
      return
    }

    const unsubscribe = subscribeToMessages(chatId, (firebaseMessages) => {
      const formattedMessages = firebaseMessages.map((msg) => ({
        id: msg.id,
        sender: msg.senderId === currentUserId ? "user" : "other",
        content: msg.content,
        timestamp: new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: msg.status as "sent" | "delivered" | "seen",
      }))
      setMessages(formattedMessages)
      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [chatId, currentUserId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !chatId || !currentUserId) return

    setIsSending(true)
    try {
      await sendMessage(chatId, currentUserId, "You", newMessage)
      setNewMessage("")
    } catch (error) {
      console.error("[v0] Error sending message:", error)
    } finally {
      setIsSending(false)
    }
  }

  if (!chatId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Select a chat to start messaging</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBackClick} className="sm:hidden">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Avatar className="w-10 h-10">
            <AvatarImage src="/diverse-avatars.png" />
            <AvatarFallback>CH</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold text-foreground">Chat</h2>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <Phone className="w-5 h-5 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon">
            <Video className="w-5 h-5 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon">
            <MoreVertical className="w-5 h-5 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => <ChatBubble key={message.id} message={message} />)
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <MessageInput value={newMessage} onChange={setNewMessage} onSend={handleSendMessage} isLoading={isSending} />
    </div>
  )
}
