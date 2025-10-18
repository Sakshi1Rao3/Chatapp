import { doc, updateDoc, getDoc, Timestamp } from "firebase/firestore"
import { db } from "./firebase"

export interface UserSettings {
  darkMode: boolean
  notifications: boolean
  lastSeen: boolean
  readReceipts: boolean
  sound: boolean
}

export const getUserSettings = async (userId: string): Promise<UserSettings | null> => {
  try {
    const docSnap = await getDoc(doc(db, "users", userId))
    if (docSnap.exists()) {
      return docSnap.data().settings || getDefaultSettings()
    }
    return getDefaultSettings()
  } catch (error) {
    console.error("[v0] Error fetching user settings:", error)
    return getDefaultSettings()
  }
}

export const updateUserSettings = async (userId: string, settings: Partial<UserSettings>): Promise<void> => {
  try {
    await updateDoc(doc(db, "users", userId), {
      settings,
      updatedAt: Timestamp.now(),
    })
  } catch (error) {
    console.error("[v0] Error updating user settings:", error)
    throw error
  }
}

export const getDefaultSettings = (): UserSettings => ({
  darkMode: false,
  notifications: true,
  lastSeen: true,
  readReceipts: true,
  sound: true,
})
