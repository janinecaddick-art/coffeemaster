import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { saveSession, savePhoto, listSessions, Session } from '@/utils/storage';

// ---------------------------------------------------------------------------
// Colour palette (same as the rest of the app)
// ---------------------------------------------------------------------------
const C = {
  bg: '#1C0F0A',
  card: '#2A1510',
  inputBg: '#1F1108',
  accent: '#C8860A',
  text: '#F5E6D3',
  muted: '#8A7060',
  border: '#3D2015',
  perfect: '#4CAF50',
};

const TAMP_OPTIONS = ['Light', 'Medium', 'Firm'];

const PROBLEMS = [
  'No extraction',
  'Too slow',
  'Too fast',
  'Too watery',
  'No crema',
  'Thin crema',
  'Bitter',
  'Sour / acidic',
  'Channelling',
  'Uneven extraction',
];

// ---------------------------------------------------------------------------
// New session form
// ---------------------------------------------------------------------------
export default function NewSessionScreen() {
  // One piece of state per form field.
  // Think of these like variables that React watches — when they change,
  // the screen re-renders automatically.
  const [beanName, setBeanName] = useState('');
  const [beanWeight, setBeanWeight] = useState('');
  const [waterWeight, setWaterWeight] = useState('');
  const [grindSetting, setGrindSetting] = useState('');
  const [isPerfectGrind, setIsPerfectGrind] = useState(false);
  const [tampPressure, setTampPressure] = useState('Medium');
  const [extractionTime, setExtractionTime] = useState('');
  const [tastingNotes, setTastingNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [showPriorDetail, setShowPriorDetail] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sessions that already exist for the bean name being typed
  const [priorSessions, setPriorSessions] = useState<Session[]>([]);

  // Track which alerts we've already shown so they don't repeat on every keystroke.
  const promptedPerfectId = useRef<string>('');
  const promptedProblemsKey = useRef<string>('');

  useEffect(() => {
    if (!beanName.trim()) {
      setPriorSessions([]);
      setShowPriorDetail(false);
      promptedPerfectId.current = '';
      promptedProblemsKey.current = '';
      return;
    }
    const timer = setTimeout(() => {
      listSessions().then(all => {
        const matches = all.filter(
          s => s.beanName.toLowerCase().trim() === beanName.toLowerCase().trim()
        );
        setPriorSessions(matches);

        const perfect = matches.find(s => s.isPerfectGrind);

        // Build a per-session summary for sessions that had problems
        const problematicSessions = matches.filter(s => s.problems && s.problems.length > 0);
        const sessionSummary = problematicSessions
          .map(s =>
            `${s.date} — Grind ${s.grindSetting}, ${s.extractionTime}s, ${s.tampPressure} tamp` +
            `\n  ✕ ${s.problems.join(', ')}`
          )
          .join('\n\n');

        const problemsText = sessionSummary
          ? `\n\nPast sessions with issues:\n\n${sessionSummary}`
          : '';

        const beanKey = beanName.toLowerCase().trim();

        if (perfect && promptedPerfectId.current !== perfect.id) {
          // --- Perfect grind alert (includes problematic session summaries) ---
          promptedPerfectId.current = perfect.id;
          promptedProblemsKey.current = beanKey;
          Alert.alert(
            '⭐ Perfect Grind Found',
            `You've already dialled in "${perfect.beanName}" at grind setting ${perfect.grindSetting}.${problemsText}\n\nLoad those settings into this session?`,
            [
              { text: 'Start Fresh', style: 'cancel' },
              {
                text: 'Load Settings',
                onPress: () => {
                  setGrindSetting(perfect.grindSetting);
                  setTampPressure(perfect.tampPressure);
                  setExtractionTime(perfect.extractionTime);
                  setBeanWeight(perfect.beanWeight);
                  setWaterWeight(perfect.waterWeight);
                },
              },
            ]
          );
        } else if (
          problematicSessions.length > 0 &&
          promptedProblemsKey.current !== beanKey
        ) {
          // --- Problems-only alert (no perfect grind yet) ---
          promptedProblemsKey.current = beanKey;
          Alert.alert(
            '⚠️ Known Problems',
            `Previous sessions with "${beanName.trim()}" had issues:\n\n${sessionSummary}\n\nKeep these in mind as you dial in.`,
            [{ text: 'Got it' }]
          );
        }
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [beanName]);

  // ---------------------------------------------------------------------------
  // Photo helpers
  // ---------------------------------------------------------------------------
  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow camera access in your phone settings.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  }

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  }

  // ---------------------------------------------------------------------------
  // Save
  // ---------------------------------------------------------------------------
  async function handleSave() {
    if (!beanName.trim()) {
      Alert.alert('Missing info', 'Please enter the bean name.');
      return;
    }
    if (!grindSetting.trim()) {
      Alert.alert('Missing info', 'Please enter the grind setting.');
      return;
    }

    setSaving(true);
    try {
      // Use the current timestamp as a unique ID (e.g. "1743859200000")
      const id = Date.now().toString();
      const today = new Date().toISOString().split('T')[0]; // "2026-04-05"

      // Copy the photo to a permanent location (temp URIs get cleared by the OS)
      let photoPath: string | undefined;
      if (photoUri) {
        photoPath = await savePhoto(photoUri, id);
      }

      const session: Session = {
        id,
        date: today,
        beanName: beanName.trim(),
        beanWeight,
        waterWeight,
        grindSetting,
        isPerfectGrind,
        tampPressure,
        extractionTime,
        tastingNotes,
        problems,
        photoPath,
      };

      await saveSession(session);
      router.back(); // go back to the home screen
    } catch {
      Alert.alert('Error', 'Could not save session. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Bean name --------------------------------------------------------- */}
      <Text style={styles.label}>Bean Name *</Text>
      <TextInput
        style={styles.input}
        value={beanName}
        onChangeText={setBeanName}
        placeholder="e.g. Ethiopia Yirgacheffe"
        placeholderTextColor={C.muted}
      />

      {/* Prior sessions hint — appears once a matching bean name is detected */}
      {priorSessions.length > 0 && (() => {
        const perfect = priorSessions.find(s => s.isPerfectGrind);
        return (
          <View style={styles.beanHint}>
            {/* Summary line */}
            <Text style={styles.beanHintText}>
              📋  {priorSessions.length} previous session{priorSessions.length !== 1 ? 's' : ''} for this bean
            </Text>
            {perfect ? (
              <Text style={styles.beanHintPerfect}>
                ⭐  Perfect grind already found — setting {perfect.grindSetting}
              </Text>
            ) : (
              <Text style={styles.beanHintSearch}>
                No perfect grind logged yet — keep dialling in!
              </Text>
            )}

            {/* Expandable: all prior sessions with their brew settings */}
            <Pressable
              style={styles.expandToggle}
              onPress={() => setShowPriorDetail(v => !v)}
            >
              <Text style={styles.expandToggleText}>
                {showPriorDetail ? '▲  Hide' : '▼  Show'} previous brew settings
              </Text>
            </Pressable>

            {showPriorDetail && priorSessions.map(s => (
              <View key={s.id} style={styles.priorRow}>
                <Text style={styles.priorDate}>
                  {s.date}{s.isPerfectGrind ? '  ⭐' : ''}
                </Text>
                <Text style={styles.priorSettings}>
                  Grind {s.grindSetting}  ·  {s.extractionTime}s  ·  {s.tampPressure} tamp  ·  {s.beanWeight}g → {s.waterWeight}g
                </Text>
                {s.problems && s.problems.length > 0 && (
                  <Text style={styles.priorProblems}>
                    {s.problems.join('  ·  ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        );
      })()}

      {/* Weights ----------------------------------------------------------- */}
      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Bean Weight (g)</Text>
          <TextInput
            style={styles.input}
            value={beanWeight}
            onChangeText={setBeanWeight}
            placeholder="18"
            placeholderTextColor={C.muted}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Water Weight (g)</Text>
          <TextInput
            style={styles.input}
            value={waterWeight}
            onChangeText={setWaterWeight}
            placeholder="36"
            placeholderTextColor={C.muted}
            keyboardType="decimal-pad"
          />
        </View>
      </View>

      {/* Grind setting ----------------------------------------------------- */}
      <Text style={styles.label}>Grind Setting *</Text>
      <TextInput
        style={styles.input}
        value={grindSetting}
        onChangeText={setGrindSetting}
        placeholder="e.g. 15"
        placeholderTextColor={C.muted}
        keyboardType="decimal-pad"
      />

      {/* Perfect grind toggle ---------------------------------------------- */}
      <Pressable
        style={[styles.toggle, isPerfectGrind && styles.toggleActive]}
        onPress={() => setIsPerfectGrind(v => !v)}
      >
        <Text style={styles.toggleIcon}>{isPerfectGrind ? '⭐' : '☆'}</Text>
        <View>
          <Text style={styles.toggleLabel}>Mark as Perfect Grind</Text>
          <Text style={styles.toggleHint}>Found the sweet spot for this bean?</Text>
        </View>
      </Pressable>

      {/* Tamp pressure ----------------------------------------------------- */}
      <Text style={styles.label}>Tamp Pressure</Text>
      <View style={styles.row}>
        {TAMP_OPTIONS.map(opt => (
          <Pressable
            key={opt}
            style={[styles.optBtn, tampPressure === opt && styles.optBtnActive]}
            onPress={() => setTampPressure(opt)}
          >
            <Text style={[styles.optText, tampPressure === opt && styles.optTextActive]}>
              {opt}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Extraction time --------------------------------------------------- */}
      <Text style={styles.label}>Extraction Time (seconds)</Text>
      <TextInput
        style={styles.input}
        value={extractionTime}
        onChangeText={setExtractionTime}
        placeholder="28"
        placeholderTextColor={C.muted}
        keyboardType="number-pad"
      />

      {/* Tasting notes ----------------------------------------------------- */}
      <Text style={styles.label}>Tasting Notes</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={tastingNotes}
        onChangeText={setTastingNotes}
        placeholder="e.g. Blueberry, dark chocolate, smooth finish"
        placeholderTextColor={C.muted}
        multiline
        numberOfLines={4}
      />

      {/* Problems checklist ----------------------------------------------- */}
      <Text style={styles.label}>Problems Encountered</Text>
      <View style={styles.problemsGrid}>
        {PROBLEMS.map(p => {
          const selected = problems.includes(p);
          return (
            <Pressable
              key={p}
              style={[styles.problemChip, selected && styles.problemChipActive]}
              onPress={() =>
                setProblems(prev =>
                  selected ? prev.filter(x => x !== p) : [...prev, p]
                )
              }
            >
              <Text style={[styles.problemChipText, selected && styles.problemChipTextActive]}>
                {selected ? '✕ ' : ''}{p}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Photo ------------------------------------------------------------- */}
      <Text style={styles.label}>Photo</Text>
      {photoUri && <Image source={{ uri: photoUri }} style={styles.photo} />}
      <View style={styles.row}>
        <Pressable style={styles.photoBtn} onPress={takePhoto}>
          <Text style={styles.photoBtnText}>📷  Camera</Text>
        </Pressable>
        <Pressable style={styles.photoBtn} onPress={pickFromGallery}>
          <Text style={styles.photoBtnText}>🖼  Gallery</Text>
        </Pressable>
      </View>

      {/* Save button ------------------------------------------------------- */}
      <Pressable
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Session'}</Text>
      </Pressable>

    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48 },

  label: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 6,
  },
  input: {
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    padding: 12,
    color: C.text,
    fontSize: 16,
  },
  textArea: { minHeight: 96, textAlignVertical: 'top' },

  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },

  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginTop: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.inputBg,
  },
  toggleActive: { borderColor: C.perfect, backgroundColor: '#0D200D' },
  toggleIcon: { fontSize: 26 },
  toggleLabel: { color: C.text, fontSize: 15, fontWeight: '600' },
  toggleHint: { color: C.muted, fontSize: 12, marginTop: 2 },

  optBtn: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.inputBg,
  },
  optBtnActive: { borderColor: C.accent, backgroundColor: C.card },
  optText: { color: C.muted, fontSize: 15 },
  optTextActive: { color: C.accent, fontWeight: '700' },

  problemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  problemChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.inputBg,
  },
  problemChipActive: {
    borderColor: '#E53935',
    backgroundColor: '#2A0A0A',
  },
  problemChipText: {
    color: C.muted,
    fontSize: 13,
  },
  problemChipTextActive: {
    color: '#FF6B6B',
    fontWeight: '600',
  },

  expandToggle: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  expandToggleText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  priorRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.border,
    gap: 3,
  },
  priorDate: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  priorSettings: {
    color: C.accent,
    fontSize: 12,
  },
  priorProblems: {
    color: '#FF6B6B',
    fontSize: 12,
  },

  beanHint: {
    backgroundColor: '#1A1008',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    gap: 4,
  },
  beanHintText: { color: C.muted, fontSize: 13 },
  beanHintPerfect: { color: C.perfect, fontSize: 13, fontWeight: '600' },
  beanHintSearch: { color: C.accent, fontSize: 13 },

  photo: { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  photoBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.inputBg,
  },
  photoBtnText: { color: C.text, fontSize: 15 },

  saveBtn: {
    backgroundColor: C.accent,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { color: '#1C0F0A', fontSize: 17, fontWeight: 'bold' },
});
