import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native';

import { Button, Card, Divider, Field, Label, Row, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { createExercise, listExercises, type Exercise } from '@/db/training';
import { useTheme } from '@/hooks/use-theme';
import { MUSCLES, muscleLabel, parseMuscles, type MuscleId } from '@/lib/muscles';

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
  const [newMuscle, setNewMuscle] = useState<MuscleId>('chest');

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
      select(await createExercise(db, name, newMuscle));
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
              <Label secondary size={13}>
                Welcher Muskel wird hauptsächlich trainiert?
              </Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one }}>
                {MUSCLES.map(({ id: m, label }) => (
                  <Pressable
                    key={m}
                    onPress={() => setNewMuscle(m)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                      backgroundColor: m === newMuscle ? theme.tint : theme.backgroundSelected,
                    }}>
                    <Label size={14} style={{ color: m === newMuscle ? theme.tintText : theme.text }}>
                      {label}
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
                      <View style={{ flex: 1 }}>
                        <Label>{e.name}</Label>
                        {e.primary_muscles ? (
                          <Label secondary size={12}>
                            {parseMuscles(e.primary_muscles).map(muscleLabel).join(', ')}
                          </Label>
                        ) : null}
                      </View>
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
