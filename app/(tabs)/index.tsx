import { useCallback, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Session, listSessions } from '@/utils/storage';

const C = {
  bg: '#1C0F0A',
  card: '#2A1510',
  accent: '#C8860A',
  text: '#F5E6D3',
  muted: '#8A7060',
  border: '#3D2015',
  perfect: '#4CAF50',
};

// ---------------------------------------------------------------------------
// Group sessions by bean name
// ---------------------------------------------------------------------------
type BeanGroup = {
  title: string;           // display name for the section header
  data: Session[];         // sessions for this bean, newest first
  perfectGrind?: Session;  // the one marked as perfect (if any)
};

function groupByBean(sessions: Session[]): BeanGroup[] {
  // Build a map from lowercase bean name → sessions
  const map = new Map<string, Session[]>();
  for (const s of sessions) {
    const key = s.beanName.toLowerCase().trim();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(s);
  }

  return Array.from(map.values())
    .map(group => ({
      title: group[0].beanName,
      data: group,
      perfectGrind: group.find(s => s.isPerfectGrind),
    }))
    // Sort groups so the one with the most recent session comes first
    .sort((a, b) => b.data[0].id.localeCompare(a.data[0].id));
}

// ---------------------------------------------------------------------------
// Home screen
// ---------------------------------------------------------------------------
export default function HomeScreen() {
  const [groups, setGroups] = useState<BeanGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      listSessions().then(data => {
        setGroups(groupByBean(data));
        setLoading(false);
      });
    }, [])
  );

  // Section header — shows bean name, session count, and perfect grind info
  const renderSectionHeader = ({ section }: { section: BeanGroup }) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {section.title}
        </Text>
        <Text style={styles.sessionCount}>
          {section.data.length} session{section.data.length !== 1 ? 's' : ''}
        </Text>
      </View>
      {section.perfectGrind && (
        <Text style={styles.perfectLine}>
          ⭐ Perfect grind — setting {section.perfectGrind.grindSetting}
        </Text>
      )}
    </View>
  );

  // Each individual session row within a group
  const renderItem = ({ item }: { item: Session }) => (
    <Pressable
      style={styles.card}
      onPress={() => router.push({ pathname: '/view-session', params: { id: item.id } })}
    >
      <View style={styles.cardRow}>
        <Text style={styles.cardDate}>{item.date}</Text>
        {item.isPerfectGrind && <Text style={styles.starBadge}>⭐</Text>}
      </View>
      <View style={styles.cardChips}>
        <Text style={styles.chip}>Grind {item.grindSetting}</Text>
        <Text style={styles.chip}>{item.extractionTime}s</Text>
        <Text style={styles.chip}>{item.beanWeight}g → {item.waterWeight}g</Text>
        <Text style={styles.chip}>{item.tampPressure} tamp</Text>
      </View>
      {item.tastingNotes ? (
        <Text style={styles.notesPreview} numberOfLines={1}>{item.tastingNotes}</Text>
      ) : null}
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <Text style={styles.centreText}>Loading...</Text>
      ) : groups.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>☕</Text>
          <Text style={styles.emptyTitle}>No sessions yet</Text>
          <Text style={styles.emptyHint}>Tap the button below to log your first brew!</Text>
        </View>
      ) : (
        <SectionList
          sections={groups}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
        />
      )}

      <Pressable style={styles.fab} onPress={() => router.push('/new-session')}>
        <Text style={styles.fabText}>+ New Session</Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  list: { padding: 16, paddingBottom: 100 },

  sectionHeader: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  sessionCount: {
    color: C.muted,
    fontSize: 13,
  },
  perfectLine: {
    color: C.perfect,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.border,
    marginLeft: 8, // indent under the section header
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardDate: { color: C.muted, fontSize: 13 },
  starBadge: { fontSize: 13 },
  cardChips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { color: C.accent, fontSize: 13 },
  notesPreview: { color: C.muted, fontSize: 12, marginTop: 6, fontStyle: 'italic' },

  centreText: { color: C.muted, textAlign: 'center', marginTop: 40 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '600', marginBottom: 8 },
  emptyHint: { color: C.muted, fontSize: 15, textAlign: 'center' },

  fab: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    backgroundColor: C.accent,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 30,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabText: { color: '#1C0F0A', fontSize: 16, fontWeight: 'bold' },
});
