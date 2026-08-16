import { get, set } from "idb-keyval";

const STORAGE_KEY = "innbo-katalogen-rooms";

export async function loadRooms() {
  const value = await get(STORAGE_KEY);
  return value || [];
}

export async function saveRooms(rooms) {
  await set(STORAGE_KEY, rooms);
}
