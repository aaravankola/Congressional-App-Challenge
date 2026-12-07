import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'food_posts_v1';

export async function loadPosts() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function savePosts(posts) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(posts)); } catch {}
}

export function makePost({ description, quantity, location, category }) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    description: description.trim(),
    quantity: quantity.trim(),
    location: location.trim(),
    category,
    claimed: false,
    postedAt: new Date().toISOString(),
  };
}

export function timeAgo(iso, now = Date.now()) {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
