import { useState } from 'react';
import { Bell, Check, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Notice = { id: number; title: string; description: string; time: string; read: boolean };

const initialNotices: Notice[] = [
  {
    id: 1,
    title: 'Welcome to TechShelf',
    description: 'Explore your learning library and discover new technology.',
    time: 'Today',
    read: false,
  },
  {
    id: 2,
    title: 'New videos are ready',
    description: 'Check out the latest recommendations on your home screen.',
    time: 'Today',
    read: false,
  },
];

/** Local notification center until the app has a notification service. */
export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [notices, setNotices] = useState(initialNotices);
  const unread = notices.filter((notice) => !notice.read).length;

  const markAllRead = () => setNotices((current) => current.map((notice) => ({ ...notice, read: true })));

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        onPress={() => setOpen(true)}
        style={styles.bellButton}>
        <Bell color="#f3f6fb" size={23} strokeWidth={1.7} />
        {unread > 0 && <View style={styles.dot} />}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.panel} onPress={(event) => event.stopPropagation()}>
            <View style={styles.header}>
              <View>
                <Text style={styles.heading}>Notifications</Text>
                <Text style={styles.subheading}>{unread ? `${unread} unread` : 'You’re all caught up'}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close notifications" onPress={() => setOpen(false)} style={styles.close}>
                <X color="#dce5f0" size={20} />
              </Pressable>
            </View>
            {unread > 0 && (
              <Pressable accessibilityRole="button" onPress={markAllRead} style={styles.markAll}>
                <Check color="#0799ff" size={15} />
                <Text style={styles.markAllText}>Mark all as read</Text>
              </Pressable>
            )}
            <ScrollView style={styles.list}>
              {notices.length === 0 ? (
                <Text style={styles.empty}>No notifications yet.</Text>
              ) : notices.map((notice) => (
                <Pressable
                  key={notice.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${notice.title}. ${notice.read ? 'Read' : 'Unread'}. Mark as read`}
                  onPress={() => setNotices((current) => current.map((item) => item.id === notice.id ? { ...item, read: true } : item))}
                  style={[styles.notice, !notice.read && styles.unreadNotice]}>
                  <View style={styles.noticeTop}>
                    <Text style={styles.noticeTitle}>{notice.title}</Text>
                    {!notice.read && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.description}>{notice.description}</Text>
                  <Text style={styles.time}>{notice.time}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bellButton: { padding: 4 },
  dot: { position: 'absolute', right: 1, top: 2, width: 9, height: 9, borderRadius: 5, backgroundColor: '#ff323d' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,5,13,0.68)', justifyContent: 'flex-start', alignItems: 'center', paddingTop: 72, paddingHorizontal: 16 },
  panel: { width: '100%', maxWidth: 420, maxHeight: '78%', borderRadius: 20, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#1b2a3a', padding: 18 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: '#f4f6fb', fontSize: 20, fontWeight: '700' },
  subheading: { color: '#9aa8b8', fontSize: 13, marginTop: 4 },
  close: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  markAll: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', paddingVertical: 12 },
  markAllText: { color: '#0799ff', fontSize: 13, fontWeight: '600' },
  list: { flexGrow: 0 },
  notice: { padding: 14, borderTopWidth: 1, borderTopColor: '#172637' },
  unreadNotice: { backgroundColor: '#0d2032' },
  noticeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  noticeTitle: { color: '#f4f6fb', fontSize: 15, fontWeight: '600', flexShrink: 1 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#0799ff' },
  description: { color: '#b4bfcc', fontSize: 13, lineHeight: 19, marginTop: 6 },
  time: { color: '#8493a4', fontSize: 11, marginTop: 8 },
  empty: { color: '#aab6c4', textAlign: 'center', paddingVertical: 30 },
});
