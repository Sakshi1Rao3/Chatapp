"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Plus, Loader2 } from "lucide-react"
import { createGroup } from "@/lib/firebase-groups"

interface CreateGroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreateGroup: (groupName: string, members: string[]) => void
  currentUserId?: string
}

const availableUsers = [
  { id: "1", name: "Sarah Johnson", avatar: "SJ" },
  { id: "2", name: "Alex Chen", avatar: "AC" },
  { id: "3", name: "Emma Wilson", avatar: "EW" },
  { id: "4", name: "Michael Brown", avatar: "MB" },
  { id: "5", name: "Lisa Anderson", avatar: "LA" },
]

export function CreateGroupDialog({ open, onOpenChange, onCreateGroup, currentUserId }: CreateGroupDialogProps) {
  const [groupName, setGroupName] = useState("")
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const filteredUsers = availableUsers.filter((user) => user.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const handleToggleMember = (userId: string) => {
    setSelectedMembers((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]))
  }

  const handleCreate = async () => {
    if (!groupName.trim() || selectedMembers.length === 0 || !currentUserId) return

    setIsLoading(true)
    try {
      await createGroup(groupName, currentUserId, selectedMembers)
      onCreateGroup(groupName, selectedMembers)
      setGroupName("")
      setSelectedMembers([])
      setSearchQuery("")
      onOpenChange(false)
    } catch (error) {
      console.error("[v0] Error creating group:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Group</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Group Name */}
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Group Name</label>
            <Input
              placeholder="Enter group name..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full"
              disabled={isLoading}
            />
          </div>

          {/* Member Search */}
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Add Members</label>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Member List */}
          <div className="border border-border rounded-lg max-h-64 overflow-y-auto">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 p-3 hover:bg-accent transition-colors border-b border-border last:border-b-0"
              >
                <Checkbox
                  checked={selectedMembers.includes(user.id)}
                  onCheckedChange={() => handleToggleMember(user.id)}
                  disabled={isLoading}
                />
                <Avatar className="w-8 h-8">
                  <AvatarImage src={`/.jpg?key=vn9vn&height=32&width=32&query=${user.avatar}`} />
                  <AvatarFallback>{user.avatar}</AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium text-foreground flex-1">{user.name}</span>
              </div>
            ))}
          </div>

          {/* Selected Count */}
          {selectedMembers.length > 0 && (
            <div className="text-sm text-muted-foreground">
              {selectedMembers.length} member{selectedMembers.length !== 1 ? "s" : ""} selected
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!groupName.trim() || selectedMembers.length === 0 || isLoading}
            className="bg-primary hover:bg-primary/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
