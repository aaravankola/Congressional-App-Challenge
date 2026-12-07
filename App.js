import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, SafeAreaView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { loadPosts, makePost, savePosts, timeAgo } from './storage';

const C = {
  bg: '#F4FBF8', card: '#FFFFFF', green: '#2E9E7E', dark: '#17332B',
  mute: '#6B8079', line: '#DCEAE4', red: '#D9534F', amber: '#F2A93B',
};
const CATEGORIES = ['Meals', 'Produce', 'Baked', 'Packaged', 'Other'];
const FILTERS = ['Available', 'Claimed', 'All'];

function confirm(title, msg, onYes) {
  if (Platform.OS === 'web') {
    onYes(); // browser dialogs are blocked in some embedded frames; web deletes immediately
  } else {
    Alert.alert(title, msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onYes },
    ]);
  }
}

function Chip({ label, active, onPress, testID }) {
  return (
    <Pressable testID={testID} onPress={onPress}
      style={[s.chip, active && s.chipOn]}>
      <Text style={[s.chipText, active && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const [posts, setPosts] = useState([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('feed');
  const [filter, setFilter] = useState('Available');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ description: '', quantity: '', location: '', category: 'Meals' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { loadPosts().then((p) => { setPosts(p); setReady(true); }); }, []);

  const update = useCallback((next) => { setPosts(next); savePosts(next); }, []);

  const submit = () => {
    const { description, quantity, location } = form;
    if (!description.trim() || !quantity.trim() || !location.trim()) {
      setError('Please fill in every field.');
      return;
    }
    update([makePost(form), ...posts]);
    setForm({ description: '', quantity: '', location: '', category: form.category });
    setError('');
    setNotice('Posted! Neighbors can see it now.');
    setTab('feed');
    setFilter('Available');
    setTimeout(() => setNotice(''), 3000);
  };

  const toggleClaimed = (id) =>
    update(posts.map((p) => (p.id === id ? { ...p, claimed: !p.claimed } : p)));
  const remove = (id) => confirm('Delete post?', 'This cannot be undone.', () => update(posts.filter((p) => p.id !== id)));

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) =>
      (filter === 'All' || (filter === 'Claimed') === p.claimed) &&
      (!q || `${p.description} ${p.location} ${p.category}`.toLowerCase().includes(q)));
  }, [posts, filter, query]);

  const availableCount = posts.filter((p) => !p.claimed).length;

  const renderItem = ({ item }) => (
    <View style={[s.card, item.claimed && { opacity: 0.6 }]} testID="post-card">
      <View style={s.rowBetween}>
        <Text style={s.tag}>{item.category || 'Other'}</Text>
        <Text style={s.mute}>{timeAgo(item.postedAt)}</Text>
      </View>
      <Text style={[s.cardTitle, item.claimed && { textDecorationLine: 'line-through' }]}>{item.description}</Text>
      <Text style={s.mute}>🍽  {item.quantity} portions   📍 {item.location}</Text>
      <View style={[s.row, { marginTop: 12 }]}>
        <Pressable style={[s.btn, { backgroundColor: item.claimed ? C.amber : C.green }]} onPress={() => toggleClaimed(item.id)}>
          <Text style={s.btnText}>{item.claimed ? 'Mark available' : 'Mark claimed'}</Text>
        </Pressable>
        <Pressable style={[s.btn, { backgroundColor: C.red, marginLeft: 8 }]} onPress={() => remove(item.id)}>
          <Text style={s.btnText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Text style={s.title}>Community Food Share</Text>
          <Text style={s.sub}>{availableCount} {availableCount === 1 ? 'item' : 'items'} available near you</Text>
        </View>
        <View style={[s.row, { paddingHorizontal: 16, marginBottom: 8 }]}>
          <Chip testID="tab-feed" label="Browse" active={tab === 'feed'} onPress={() => setTab('feed')} />
          <Chip testID="tab-add" label="Share food" active={tab === 'add'} onPress={() => setTab('add')} />
        </View>
        {!!notice && <Text style={s.notice}>{notice}</Text>}

        {tab === 'add' ? (
          <View style={s.form}>
            {['description', 'quantity', 'location'].map((k) => (
              <View key={k} style={{ marginBottom: 10 }}>
                <Text style={s.label}>{k[0].toUpperCase() + k.slice(1)}</Text>
                <TextInput
                  testID={`input-${k}`}
                  style={s.input}
                  value={form[k]}
                  keyboardType={k === 'quantity' ? 'number-pad' : 'default'}
                  placeholder={{ description: 'e.g. Veggie lasagna', quantity: 'How many portions?', location: 'Pickup address or area' }[k]}
                  onChangeText={(t) => setForm({ ...form, [k]: t })}
                />
              </View>
            ))}
            <Text style={s.label}>Category</Text>
            <View style={[s.row, { flexWrap: 'wrap', marginBottom: 10 }]}>
              {CATEGORIES.map((c) => (
                <Chip key={c} label={c} active={form.category === c} onPress={() => setForm({ ...form, category: c })} />
              ))}
            </View>
            {!!error && <Text style={s.error}>{error}</Text>}
            <Pressable testID="submit" style={[s.btn, { backgroundColor: C.green, paddingVertical: 14 }]} onPress={submit}>
              <Text style={s.btnText}>Post surplus food</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={{ paddingHorizontal: 16 }}>
              <TextInput style={s.input} placeholder="Search food, place, category…" value={query} onChangeText={setQuery} />
              <View style={[s.row, { marginTop: 8 }]}>
                {FILTERS.map((f) => <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />)}
              </View>
            </View>
            <FlatList
              data={shown}
              keyExtractor={(p) => p.id}
              renderItem={renderItem}
              contentContainerStyle={{ padding: 16 }}
              ListEmptyComponent={
                <Text style={[s.mute, { textAlign: 'center', marginTop: 40 }]}>
                  {ready ? 'Nothing here yet. Share some surplus food!' : 'Loading…'}
                </Text>
              }
            />
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { padding: 20, paddingBottom: 10 },
  title: { fontSize: 26, fontWeight: '800', color: C.dark },
  sub: { color: C.mute, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#E3F1EB', marginRight: 8, marginBottom: 6 },
  chipOn: { backgroundColor: C.green },
  chipText: { color: C.dark, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontSize: 18, fontWeight: '700', color: C.dark, marginBottom: 4 },
  tag: { color: C.green, fontWeight: '700', fontSize: 12, textTransform: 'uppercase' },
  mute: { color: C.mute },
  btn: { borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  form: { padding: 16 },
  label: { fontWeight: '600', color: C.dark, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 16 },
  error: { color: C.red, marginBottom: 8 },
  notice: { backgroundColor: '#D6F2E6', color: C.dark, padding: 10, marginHorizontal: 16, borderRadius: 8, marginBottom: 8 },
});
