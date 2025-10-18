import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  doc,
  updateDoc,
  Timestamp,
} from "firebase/firestore"
import { db } from "./firebase"

export interface Message {
  id: string
  chatId: string
  senderId: string
  senderName: string
  content: string
  timestamp: Date
  status: "sent" | "delivered" | "seen"
  type: "text" | "image" | "file"
}

export interface Chat {
  id: string
  name: string
  avatar: string
  type: "direct" | "group"
  participants: string[]
  lastMessage?: string
  lastMessageTime?: Date
  createdAt: Date
  updatedAt: Date
}

export const createDirectChat = async (userId1: string, userId2: string): Promise<string> => {
  try {
    const chatRef = await addDoc(collection(db, "chats"), {
      type: "direct",
      participants: [userId1, userId2],
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    })
    return chatRef.id
  } catch (error) {
    console.error("[v0] Error creating direct chat:", error)
    throw error
  }
}

export const sendMessage = async (
  chatId: string,
  senderId: string,
  senderName: string,
  content: string,
): Promise<string> => {
  try {
    const messageRef = await addDoc(collection(db, "messages"), {
      chatId,
      senderId,
      senderName,
      content,
      timestamp: Timestamp.now(),
      status: "sent",
      type: "text",
    })

    // Update chat's last message
    await updateDoc(doc(db, "chats", chatId), {
      lastMessage: content,
      lastMessageTime: Timestamp.now(),
      updatedAt: Timestamp.now(),
    })

    return messageRef.id
  } catch (error) {
    console.error("[v0] Error sending message:", error)
    throw error
  }
}

export const getMessages = async (chatId: string): Promise<Message[]> => {
  try {
    const q = query(collection(db, "messages"), where("chatId", "==", chatId), orderBy("timestamp", "asc"))
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate(),
    })) as Message[]
  } catch (error) {
    console.error("[v0] Error fetching messages:", error)
    return []
  }
}

export const subscribeToMessages = (chatId: string, callback: (messages: Message[]) => void) => {
  try {
    const q = query(collection(db, "messages"), where("chatId", "==", chatId), orderBy("timestamp", "asc"))
    return onSnapshot(q, (querySnapshot) => {
      const messages = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp.toDate(),
      })) as Message[]
      callback(messages)
    })
  } catch (error) {
    console.error("[v0] Error subscribing to messages:", error)
    return () => {}
  }
}

export const getUserChats = async (userId: string): Promise<Chat[]> => {
  try {
    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", userId),
      orderBy("updatedAt", "desc"),
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt.toDate(),
      updatedAt: doc.data().updatedAt.toDate(),
      lastMessageTime: doc.data().lastMessageTime?.toDate(),
    })) as Chat[]
  } catch (error) {
    console.error("[v0] Error fetching user chats:", error)
    return []
  }
}

export const subscribeToUserChats = (userId: string, callback: (chats: Chat[]) => void) => {
  try {
    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", userId),
      orderBy("updatedAt", "desc"),
    )
    return onSnapshot(q, (querySnapshot) => {
      const chats = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        updatedAt: doc.data().updatedAt.toDate(),
        lastMessageTime: doc.data().lastMessageTime?.toDate(),
      })) as Chat[]
      callback(chats)
    })
  } catch (error) {
    console.error("[v0] Error subscribing to user chats:", error)
    return () => {}
  }
}
