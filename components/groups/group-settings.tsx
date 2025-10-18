"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Trash2, UserPlus, X, Loader2 } from "lucide-react"
import { updateGroupName, removeGroupMember } from "@/lib/firebase-groups"

interface GroupMember {
  id: string
  name: string
  avatar: string
  role: "admin" | "member"
}

interface GroupSettingsProps {
  groupId: string
  groupName: string
  members: GroupMember[]
  onBackClick: () => void
  onLeaveGroup: () => void
  onRemoveMember: (memberId: string) => void
}

export function GroupSettings({
  groupId,
  groupName,
  members,
  onBackClick,
  onLeaveGroup,
  onRemoveMember,
}: GroupSettingsProps) {
  const [editingName, setEditingName] = useState(false)
  const [newName, setNewName] = useState(groupName)
  const [isLoading, setIsLoading] = useState(false)

  const handleSaveName = async () => {
    if (!newName.trim() || newName === groupName) {
      setEditingName(false)
      return
    }

    setIsLoading(true)
    try {
      await updateGroupName(groupId, newName)
      setEditingName(false)
    } catch (error) {
      console.error("[v0] Error updating group name:", error)
      setNewName(groupName)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    setIsLoading(true)
    try {
      await removeGroupMember(groupId, memberId)
      onRemoveMember(memberId)
    } catch (error) {
      console.error("[v0] Error removing member:", error)
    } finally {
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
        <h1 className="text-xl font-bold text-foreground">Group Settings</h1>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full p-4 space-y-6">
        {/* Group Info */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Group Information</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Group Name</label>
              {editingName ? (
                <div className="flex gap-2">
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button
                    size="sm"
                    onClick={handleSaveName}
                    className="bg-primary hover:bg-primary/90"
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-foreground">{newName}</p>
                  <Button variant="outline" size="sm" onClick={() => setEditingName(true)} disabled={isLoading}>
                    Edit
                  </Button>
                </div>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Members</label>
              <p className="text-sm text-muted-foreground">{members.length} members in this group</p>
            </div>
          </div>
        </Card>

        {/* Members */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Members</h2>
          <div className="space-y-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 hover:bg-accent rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage
                      src={`/.jpg?key=vn9vn&height=40&width=40&query=${member.avatar}`}
                    />
                    <AvatarFallback>{member.avatar}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-foreground">{member.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                  </div>
                </div>
                {member.role === "member" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveMember(member.id)}
                    className="text-destructive hover:bg-destructive/10"
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Add Members */}
        <Card className="p-6">
          <Button className="w-full bg-primary hover:bg-primary/90 gap-2" disabled={isLoading}>
            <UserPlus className="w-4 h-4" />
            Add Members
          </Button>
        </Card>

        {/* Leave Group */}
        <Button variant="destructive" className="w-full gap-2" onClick={onLeaveGroup} disabled={isLoading}>
          <Trash2 className="w-4 h-4" />
          Leave Group
        </Button>
      </div>
    </div>
  )
}
