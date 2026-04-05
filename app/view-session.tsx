import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Session, deleteSession, getSession, getSessionMarkdown } from '@/utils/storage';

// ---------------------------------------------------------------------------
// Colour palette
// ---------------------------------------------------------------------------
const C = {
  bg: '#1C0F0A',
  card: '#2A1510',
  accent: '#C8860A',
  text: '#F5E6D3',
  muted: '#8A7060',
  border: '#3D2015',
  perfect: '#4CAF50',
  danger: '#E53935',
};

// ---------------------------------------------------------------------------
// Session detail screen
// ---------------------------------------------------------------------------
export default function ViewSessionScreen() {
  // useLocalSearchParams reads the ?id=... from the URL when we navigated here
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();

  const [session, setSession] = useState<Session | null>(null);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [showMarkdown, setShowMarkdown] = useState(false);

  // Load the session when the screen mounts
  useEffect(() => {
    if (!id) return;
    getSession(id).then(s => {
      setSession(s);
      // Update the header title to the bean name
      if (s) navigation.setOptions({ title: s.beanName });
    });
  }, [id]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  async function handleToggleMarkdown() {
    // Only read the file the first time the user taps "Show Markdown"
    if (!markdown && id) {
      const md = await getSessionMarkdown(id);
      setMarkdown(md);
    }
    setShowMarkdown(v => !v);
  }

  function handleDelete() {
    Alert.alert(
      'Delete Session',
      'Are you sure? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (id) {
              await deleteSession(id);
              router.back();
            }
          },
        },
      ]
    );
  }

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------
  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={{ color: C.muted, textAlign: 'center', marginTop: 40 }}>Loading…</Text>
      </View>
    );
  }

  // Brew ratio (e.g. 1:2.0)
  const ratio =
    session.beanWeight && session.waterWeight
      ? `1:${(parseFloat(session.waterWeight) / parseFloat(session.beanWeight)).toFixed(1)}`
      : null;

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Photo */}
      {session.photoPath && (
        <Image source={{ uri: session.photoPath }} style={styles.photo} />
      )}

      {/* Title row */}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{session.beanName}</Text>
        {session.isPerfectGrind && (
          <View style={styles.perfectBadge}>
            <Text style={styles.perfectText}>⭐ Perfect Grind</Text>
          </View>
        )}
      </View>
      <Text style={styles.date}>{session.date}</Text>

      {/* Bean info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bean Info</Text>
        <Row label="Bean Weight" value={`${session.beanWeight}g`} />
        <Row label="Water Weight" value={`${session.waterWeight}g`} />
        {ratio && <Row label="Brew Ratio" value={ratio} />}
      </View>

      {/* Grind & extraction */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Grind & Extraction</Text>
        <Row label="Grind Setting" value={session.grindSetting} highlight />
        <Row label="Tamp Pressure" value={session.tampPressure} />
        <Row label="Extraction Time" value={`${session.extractionTime}s`} />
      </View>

      {/* Tasting notes */}
      {session.tastingNotes ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tasting Notes</Text>
          <Text style={styles.notes}>{session.tastingNotes}</Text>
        </View>
      ) : null}

      {/* Problems */}
      {session.problems && session.problems.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Problems Encountered</Text>
          <View style={styles.problemsWrap}>
            {session.problems.map(p => (
              <View key={p} style={styles.problemChip}>
                <Text style={styles.problemChipText}>✕ {p}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Markdown file viewer */}
      <Pressable style={styles.mdToggle} onPress={handleToggleMarkdown}>
        <Text style={styles.mdToggleText}>
          {showMarkdown ? '▲  Hide Markdown File' : '▼  View Markdown File'}
        </Text>
      </Pressable>
      {showMarkdown && markdown && (
        <View style={styles.mdBlock}>
          <Text style={styles.mdText}>{markdown}</Text>
        </View>
      )}

      {/* Delete */}
      <Pressable style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteBtnText}>Delete Session</Text>
      </Pressable>

    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Small helper component — one label/value row in a section card
// ---------------------------------------------------------------------------
function Row({ label, value, highlight = false }: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={[rowStyles.value, highlight && rowStyles.valueHighlight]}>{value}</Text>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#3D2015',
  },
  label: { color: '#8A7060', fontSize: 15 },
  value: { color: '#F5E6D3', fontSize: 15, fontWeight: '500' },
  valueHighlight: { color: '#C8860A', fontWeight: '700', fontSize: 17 },
});

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48 },

  photo: { width: '100%', height: 220, borderRadius: 12, marginBottom: 20 },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  title: { color: C.text, fontSize: 26, fontWeight: 'bold', flex: 1 },
  perfectBadge: {
    backgroundColor: '#0D200D',
    borderWidth: 1,
    borderColor: C.perfect,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  perfectText: { color: C.perfect, fontSize: 13, fontWeight: '600' },
  date: { color: C.muted, fontSize: 14, marginBottom: 20 },

  section: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionTitle: {
    color: C.accent,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  notes: { color: C.text, fontSize: 15, lineHeight: 22 },

  problemsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  problemChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E53935',
    backgroundColor: '#2A0A0A',
  },
  problemChipText: { color: '#FF6B6B', fontSize: 13 },

  mdToggle: { alignItems: 'center', paddingVertical: 12 },
  mdToggleText: { color: C.muted, fontSize: 14 },
  mdBlock: {
    backgroundColor: '#0A0604',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  mdText: { color: '#8FBC8F', fontFamily: 'monospace', fontSize: 12, lineHeight: 18 },

  deleteBtn: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.danger,
  },
  deleteBtnText: { color: C.danger, fontSize: 16, fontWeight: '600' },
});
