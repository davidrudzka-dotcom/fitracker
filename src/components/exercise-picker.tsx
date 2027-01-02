import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, ScrollView, View } from 'react-native';

import { BodyMap } from '@/components/body-map';
import {
  cycleMuscle,
  KindSelector,
  MuscleSelector,
  SelectionLegend,
  useSelectionFill,
  type MuscleSelection,
} from '@/components/muscle-selector';
import {
  Button,
  Card,
  Divider,
  Field,
  IconButton,
  Label,
  Row,
  SectionTitle,
} from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Spacing } from '@/constants/theme';
import { createExercise, listExercises, type Exercise } from '@/db/training';
import { useTheme } from '@/hooks/use-theme';
import { KIND_INFO, parseKind, type ExerciseKind } from '@/lib/exercises';
import { muscleLabel, parseMuscles } from '@/lib/muscles';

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
  const [newMuscles, setNewMuscles] = useState<MuscleSelection>({ primary: [], secondary: [] });
  const newFill = useSelectionFill(newMuscles);
  const [newKind, setNewKind] = useState<ExerciseKind>('weight');

  useEffect(() => {
    if (visible) listExercises(db).then(setExercises);
  }, [visible, db]);

  function close() {
    setQuery('');
    onClose();
  }

  function select(exercise: Exercise) {
    setQuery('');
    setNewMuscles({ primary: [], secondary: [] });
    setNewKind('weight');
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
      select(await createExercise(db, name, newMuscles.primary, newMuscles.secondary, newKind));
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
          <Label weight="700" size={22} style={{ letterSpacing: -0.4 }}>
            Übung wählen
          </Label>
          <IconButton icon={Icons.close} accessibilityLabel="Schließen" onPress={close} size={34} />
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
                Wie wird sie erfasst?
              </Label>
              <KindSelector value={newKind} onChange={setNewKind} />
              <Label secondary size={13}>
                Welche Muskeln trainiert die Übung?
              </Label>
              <BodyMap
                compact
                fill={newFill}
                onPressMuscle={(m) => setNewMuscles(cycleMuscle(newMuscles, m))}
              />
              <SelectionLegend />
              <MuscleSelector value={newMuscles} onChange={setNewMuscles} />
              <Button
                title="Anlegen und hinzufügen"
                icon={Icons.add}
                disabled={newMuscles.primary.length === 0}
                onPress={onCreate}
              />
            </Card>
          ) : null}
          {grouped.map(([group, items]) => (
            <View key={group} style={{ gap: Spacing.one }}>
              <SectionTitle>{group}</SectionTitle>
              <Card style={{ paddingVertical: 6 }}>
                {items.map((e, i) => (
                  <View key={e.id}>
                    {i > 0 ? <Divider /> : null}
                    <Row onPress={() => select(e)}>
                      <View style={{ flex: 1 }}>
                        <Label weight="600">{e.name}</Label>
                        <Label secondary size={12}>
                          {[
                            parseMuscles(e.primary_muscles).map(muscleLabel).join(', '),
                            parseKind(e.kind) === 'weight' ? '' : KIND_INFO[parseKind(e.kind)].label,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Label>
                      </View>
                      <IconButton
                        icon={Icons.add}
                        variant="secondary"
                        size={28}
                        accessibilityLabel={`${e.name} hinzufügen`}
                        onPress={() => select(e)}
                      />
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
