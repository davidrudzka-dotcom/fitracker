import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native';

import { Button, Card, Divider, Field, Label, Row, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { createExercise, listExercises, type Exercise } from '@/db/training';
import { useTheme } from '@/hooks/use-theme';

const GROUPS = ['Brust', 'Rücken', 'Beine', 'Schultern', 'Arme', 'Bauch', 'Sonstige'];

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
};

export function ExercisePicker({ visible, onClose, onSelect }: Props) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [query, setQuery] = useState('');
  const [newGroup, setNewGroup] = useState('Sonstige');

  useEffect(() => {
    if (visible) listExercises(db).then(setExercises);
  }, [visible, db]);

  function close() {
    setQuery('');
    onClose();
  }

  function select(exercise: Exercise) {
    setQuery('');
    onSelect(exercise);
  }

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, Exercise[]>();
    for (const e of exercises) {
      if (q && !e.name.toLowerCase().includes(q)) continue;
      map.set(e.muscle_group, [...(map.get(e.muscle_group) ?? []), e]);
    }
    return [...map.entries()];
  }, [exercises, query]);

  const exactMatch = exercises.some((e) => e.name.toLowerCase() === query.trim().toLowerCase());

  async function onCreate() {
    const name = query.trim();
    try {
      const id = await createExercise(db, name, newGroup);
      select({ id, name, muscle_group: newGroup });
    } catch {
      Alert.alert('Übung existiert bereits');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: Spacing.three,
          }}>
          <Label weight="700" size={20}>
            Übung wählen
          </Label>
          <Button title="Schließen" variant="plain" onPress={close} />
        </View>
        <View style={{ paddingHorizontal: Spacing.three }}>
          <Field
            placeholder="Suchen oder neue Übung eingeben"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: Spacing.three, gap: Spacing.two, paddingBottom: 80 }}>
          {query.trim() && !exactMatch ? (
            <Card>
              <Label weight="600">„{query.trim()}“ neu anlegen</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one }}>
                {GROUPS.map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setNewGroup(g)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                      backgroundColor: g === newGroup ? theme.tint : theme.backgroundSelected,
                    }}>
                    <Label size={14} style={{ color: g === newGroup ? theme.tintText : theme.text }}>
                      {g}
                    </Label>
                  </Pressable>
                ))}
              </View>
              <Button title="Anlegen und hinzufügen" onPress={onCreate} />
            </Card>
          ) : null}
          {grouped.map(([group, items]) => (
            <View key={group} style={{ gap: Spacing.one }}>
              <SectionTitle>{group}</SectionTitle>
              <Card style={{ paddingVertical: Spacing.one }}>
                {items.map((e, i) => (
                  <View key={e.id}>
                    {i > 0 ? <Divider /> : null}
                    <Row onPress={() => select(e)}>
                      <Label style={{ flex: 1 }}>{e.name}</Label>
                      <Label secondary>＋</Label>
                    </Row>
                  </View>
                ))}
              </Card>
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
