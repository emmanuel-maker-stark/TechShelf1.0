import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

export const NOTIFICATIONS_KEY = 'techshelf:notifications:items';

export type LocalNotification = {
  id: string;
  title: string;
  description: string;
  createdAt: number;
  read: boolean;
};

type NotificationContextValue = {
  notifications: LocalNotification[];
  unreadCount: number;
  loading: boolean;
  markRead: (id: string) => void;
  markAllRead: () => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

function parseNotifications(raw: string | null): LocalNotification[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is LocalNotification =>
      !!item && typeof item.id === 'string' && typeof item.title === 'string' &&
      typeof item.description === 'string' && Number.isFinite(item.createdAt) &&
      typeof item.read === 'boolean',
    );
  } catch {
    return [];
  }
}

export function NotificationProvider({ children }: PropsWithChildren) {
  const [notifications, setNotifications] = useState<LocalNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const loaded = useRef(false);
  const notificationsRef = useRef<LocalNotification[]>([]);
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(NOTIFICATIONS_KEY).then((raw) => {
      if (!active) return;
      const parsed = parseNotifications(raw);
      notificationsRef.current = parsed;
      setNotifications(parsed);
      loaded.current = true;
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      loaded.current = true;
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const update = useCallback((mutate: (current: LocalNotification[]) => LocalNotification[]) => {
    if (!loaded.current) return;
    const next = mutate(notificationsRef.current);
    notificationsRef.current = next;
    setNotifications(next);
    writeQueue.current = writeQueue.current
      .then(() => AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next)))
      .catch(() => undefined);
  }, []);

  const markRead = useCallback((id: string) => update((current) => current.map((item) =>
    item.id === id ? { ...item, read: true } : item,
  )), [update]);
  const markAllRead = useCallback(() => update((current) => current.map((item) => ({ ...item, read: true }))), [update]);
  const unreadCount = notifications.filter((item) => !item.read).length;
  const value = useMemo(() => ({ notifications, unreadCount, loading, markRead, markAllRead }),
    [notifications, unreadCount, loading, markRead, markAllRead]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const value = useContext(NotificationContext);
  if (!value) throw new Error('useNotifications must be used inside NotificationProvider');
  return value;
}
