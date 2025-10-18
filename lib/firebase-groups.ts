import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  Timestamp,
} from "firebase/firestore"
import { db } from "./firebase"

export interface Group {
  id: string
  name: string
  avatar: string
  description?: string
  admin: string
  members: string[]
  createdAt: Date
  updatedAt: Date
}

export interface GroupMember {
  id: string
  name: string
  avatar: string
  role: "admin" | "member"
}

export const createGroup = async (groupName: string, adminId: string, memberIds: string[]): Promise<string> => {
  try {
    const groupRef = await addDoc(collection(db, "groups"), {
      name: groupName,
      avatar: groupName.substring(0, 2).toUpperCase(),
      admin: adminId,
      members: [adminId, ...memberIds],
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    })
    return groupRef.id
  } catch (error) {
    console.error("[v0] Error creating group:", error)
    throw error
  }
}

export const getGroup = async (groupId: string): Promise<Group | null> => {
  try {
    const docSnap = await getDocs(query(collection(db, "groups"), where("id", "==", groupId)))
    if (docSnap.docs.length > 0) {
      const data = docSnap.docs[0].data()
      return {
        id: docSnap.docs[0].id,
        ...data,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      } as Group
    }
    return null
  } catch (error) {
    console.error("[v0] Error fetching group:", error)
    return null
  }
}

export const addGroupMember = async (groupId: string, memberId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, "groups", groupId), {
      members: arrayUnion(memberId),
      updatedAt: Timestamp.now(),
    })
  } catch (error) {
    console.error("[v0] Error adding group member:", error)
    throw error
  }
}

export const removeGroupMember = async (groupId: string, memberId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, "groups", groupId), {
      members: arrayRemove(memberId),
      updatedAt: Timestamp.now(),
    })
  } catch (error) {
    console.error("[v0] Error removing group member:", error)
    throw error
  }
}

export const updateGroupName = async (groupId: string, newName: string): Promise<void> => {
  try {
    await updateDoc(doc(db, "groups", groupId), {
      name: newName,
      avatar: newName.substring(0, 2).toUpperCase(),
      updatedAt: Timestamp.now(),
    })
  } catch (error) {
    console.error("[v0] Error updating group name:", error)
    throw error
  }
}

export const getUserGroups = async (userId: string): Promise<Group[]> => {
  try {
    const q = query(collection(db, "groups"), where("members", "array-contains", userId))
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt.toDate(),
      updatedAt: doc.data().updatedAt.toDate(),
    })) as Group[]
  } catch (error) {
    console.error("[v0] Error fetching user groups:", error)
    return []
  }
}
