import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  Animated,
  Keyboard,
  Platform,
} from 'react-native';

// ─── Types ───────────────────────────────────────────────────────────────────
interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

type FilterType = 'all' | 'active' | 'done';

// ─── Unique ID generator ─────────────────────────────────────────────────────
const generateId = (): string =>
  `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ─── TaskItem Component ───────────────────────────────────────────────────────
interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const TaskItem = ({ task, onToggle, onDelete }: TaskItemProps) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const deleteAnim = useRef(new Animated.Value(1)).current;

  const handleToggle = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start(() => onToggle(task.id));
  };

  const handleDelete = () => {
    Animated.timing(deleteAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => onDelete(task.id));
  };

  return (
    <Animated.View
      style={[
        styles.taskCard,
        task.completed && styles.taskCardDone,
        { transform: [{ scale: scaleAnim }], opacity: deleteAnim },
      ]}
    >
      <View style={[styles.accentLine, task.completed && styles.accentLineDone]} />

      <TouchableOpacity onPress={handleToggle} style={styles.checkbox}>
        {task.completed ? (
          <View style={styles.checkboxFilled}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        ) : (
          <View style={styles.checkboxEmpty} />
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.taskTextWrap} onPress={handleToggle} activeOpacity={0.8}>
        <Text style={[styles.taskText, task.completed && styles.taskTextDone]}>
          {task.title}
        </Text>
        <Text style={styles.taskTime}>{task.createdAt}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
        <Text style={styles.deleteBtnText}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── StatsBar Component ───────────────────────────────────────────────────────
interface StatsBarProps {
  total: number;
  completed: number;
}

const StatsBar = ({ total, completed }: StatsBarProps) => (
  <View style={styles.statsBar}>
    <View style={styles.statItem}>
      <Text style={styles.statNumber}>{total}</Text>
      <Text style={styles.statLabel}>Нийт</Text>
    </View>
    <View style={styles.statDivider} />
    <View style={styles.statItem}>
      <Text style={[styles.statNumber, styles.statDoneColor]}>{completed}</Text>
      <Text style={styles.statLabel}>Дууссан</Text>
    </View>
    <View style={styles.statDivider} />
    <View style={styles.statItem}>
      <Text style={[styles.statNumber, styles.statPendingColor]}>{total - completed}</Text>
      <Text style={styles.statLabel}>Үлдсэн</Text>
    </View>
  </View>
);

// ─── ProgressBar Component ────────────────────────────────────────────────────
const ProgressBar = ({ total, completed }: StatsBarProps) => {
  const pct = total > 0 ? (completed / total) * 100 : 0;
  const widthAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: widthAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={styles.progressPct}>{Math.round(pct)}%</Text>
    </View>
  );
};

// ─── FilterTabs Component ─────────────────────────────────────────────────────
interface FilterTabsProps {
  active: FilterType;
  onChange: (f: FilterType) => void;
}

const FilterTabs = ({ active, onChange }: FilterTabsProps) => {
  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'Бүгд' },
    { key: 'active', label: 'Идэвхтэй' },
    { key: 'done', label: 'Дууссан' },
  ];
  return (
    <View style={styles.filterRow}>
      {filters.map((f) => (
        <TouchableOpacity
          key={f.key}
          onPress={() => onChange(f.key)}
          style={[styles.filterTab, active === f.key && styles.filterTabActive]}
        >
          <Text style={[styles.filterTabText, active === f.key && styles.filterTabTextActive]}>
            {f.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function Index() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: generateId(), title: 'React Native сурах', completed: true, createdAt: '09:00' },
    { id: generateId(), title: 'Бие даалт хийх', completed: false, createdAt: '09:15' },
  ]);
  const [inputText, setInputText] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const inputRef = useRef<TextInput>(null);

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'done') return t.completed;
    return true;
  });

  const handleAdd = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;   // ← хоосон бол буцаана

    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    setTasks((prev) => [
      { id: generateId(), title: trimmed, completed: false, createdAt: timeStr },
      ...prev,
    ]);
    setInputText('');
    Keyboard.dismiss();
  };

  const handleToggle = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDelete = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleClearDone = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0F0F13" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSub}>Өнөөдрийн</Text>
          <Text style={styles.headerTitle}>My Tasks</Text>
        </View>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>{tasks.length}</Text>
        </View>
      </View>

      {/* Stats */}
      <StatsBar total={tasks.length} completed={completedCount} />
      <ProgressBar total={tasks.length} completed={completedCount} />

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Шинэ даалгавар нэмэх..."
          placeholderTextColor="#555"
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          selectionColor="#7C6FFF"
        />
        <TouchableOpacity
          onPress={handleAdd}
          style={[styles.addBtn, !inputText.trim() && styles.addBtnDisabled]}
          activeOpacity={0.75}
        >
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <FilterTabs active={filter} onChange={setFilter} />

      {/* Task List */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskItem task={item} onToggle={handleToggle} onDelete={handleDelete} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>
              {filter === 'done' ? 'Дууссан даалгавар байхгүй' : 'Даалгавар байхгүй байна'}
            </Text>
          </View>
        }
      />

      {/* Clear Done Footer */}
      {completedCount > 0 && (
        <TouchableOpacity onPress={handleClearDone} style={styles.clearBtn}>
          <Text style={styles.clearBtnText}>Дууссан {completedCount} даалгавар устгах</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const PURPLE = '#7C6FFF';
const GREEN = '#4ADE80';
const RED = '#FF6B6B';
const BG = '#0F0F13';
const CARD = '#1A1A22';
const BORDER = '#2A2A35';
const TEXT = '#E8E8F0';
const MUTED = '#666680';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG,
    paddingTop: Platform.OS === 'android' ? 40 : 56,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerSub: {
    fontSize: 13,
    color: MUTED,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: TEXT,
    letterSpacing: -0.5,
  },
  headerBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: PURPLE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBadgeText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  statsBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 22, fontWeight: '700', color: TEXT },
  statLabel: { fontSize: 11, color: MUTED, marginTop: 2, textTransform: 'uppercase', letterSpacing: 1 },
  statDivider: { width: 1, backgroundColor: BORDER },
  statDoneColor: { color: GREEN },
  statPendingColor: { color: PURPLE },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 18,
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: BORDER,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: PURPLE, borderRadius: 3 },
  progressPct: {
    fontSize: 12,
    color: MUTED,
    minWidth: 36,
    textAlign: 'right',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  inputRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: TEXT,
    borderWidth: 1,
    borderColor: BORDER,
  },
  addBtn: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: PURPLE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnDisabled: { backgroundColor: '#3A3550' },
  addBtnText: { fontSize: 26, color: '#fff', lineHeight: 30 },
  filterRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: BORDER,
  },
  filterTab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  filterTabActive: { backgroundColor: PURPLE },
  filterTabText: { fontSize: 13, color: MUTED, fontWeight: '600' },
  filterTabTextActive: { color: '#fff' },
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
    paddingRight: 12,
    paddingVertical: 14,
  },
  taskCardDone: { opacity: 0.65 },
  accentLine: {
    width: 4,
    alignSelf: 'stretch',
    backgroundColor: PURPLE,
    marginRight: 14,
    borderRadius: 2,
  },
  accentLineDone: { backgroundColor: GREEN },
  checkbox: { marginRight: 12, padding: 2 },
  checkboxEmpty: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: MUTED,
  },
  checkboxFilled: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  taskTextWrap: { flex: 1 },
  taskText: { fontSize: 15, color: TEXT, fontWeight: '500', lineHeight: 21 },
  taskTextDone: { textDecorationLine: 'line-through', color: MUTED },
  taskTime: {
    fontSize: 11,
    color: '#44445A',
    marginTop: 3,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#2A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteBtnText: { color: RED, fontSize: 12, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyText: { color: MUTED, fontSize: 14, letterSpacing: 0.5 },
  clearBtn: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    backgroundColor: '#2A1A1A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4A2A2A',
  },
  clearBtnText: { color: RED, fontSize: 14, fontWeight: '600' },
});