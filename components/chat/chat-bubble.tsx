"use client"

import { Check, CheckCheck } from "lucide-react"

interface Message {
  id: string
  sender: "user" | "other"
  content: string
  timestamp: string
  status?: "sent" | "delivered" | "seen"
}

interface ChatBubbleProps {
  message: Message
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.sender === "user"

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
          isUser ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted text-foreground rounded-bl-none"
        }`}
      >
        <p className="text-sm break-words">{message.content}</p>
        <div className={`flex items-center gap-1 mt-1 ${isUser ? "justify-end" : "justify-start"}`}>
          <span className="text-xs opacity-70">{message.timestamp}</span>
          {isUser && message.status && (
            <>
              {message.status === "sent" && <Check className="w-3 h-3" />}
              {message.status === "delivered" && <CheckCheck className="w-3 h-3" />}
              {message.status === "seen" && <CheckCheck className="w-3 h-3 fill-current" />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
