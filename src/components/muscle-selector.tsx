import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { BodyMap, Legend } from '@/components/body-map';
import { Button, Card, Chip, IconButton, Label, withAlpha } from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EXERCISE_KINDS, KIND_INFO, type ExerciseKind } from '@/lib/exercises';
import { MUSCLE_GROUPS, MUSCLES, muscleLabel, type MuscleId } from '@/lib/muscles';

export type MuscleSelection = { primary: MuscleId[]; secondary: MuscleId[] };

/** Tap cycle: not selected → primary → secondary → not selected. */
export function cycleMuscle(value: MuscleSelection, m: MuscleId): MuscleSelection {
  if (value.primary.includes(m)) {
    return { primary: value.primary.filter((x) => x !== m), secondary: [...value.secondary, m] };
  }
  if (value.secondary.includes(m)) {
    return { ...value, secondary: value.secondary.filter((x) => x !== m) };
  }
  return { ...value, primary: [...value.primary, m] };
}

/** Body-map colours for a selection: primary full tint, secondary light tint. */
export function useSelectionFill(value: MuscleSelection) {
  const theme = useTheme();
  return (m: MuscleId) =>
    value.primary.includes(m)
      ? theme.tint
      : value.secondary.includes(m)
        ? withAlpha(theme.tint, 0.42)
        : undefined;
}

export function SelectionLegend() {
  const theme = useTheme();
  return (
    <Legend
      items={[
        { color: theme.tint, label: 'Hauptmuskel' },
        { color: withAlpha(theme.tint, 0.42), label: 'Mitbeansprucht' },
      ]}
    />
  );
}

export function describeSelection(value: MuscleSelection): string {
  const parts = [];
  if (value.primary.length) parts.push(value.primary.map(muscleLabel).join(', '));
  if (value.secondary.length) parts.push(`mit ${value.secondary.map(muscleLabel).join(', ')}`);
  return parts.join(' · ') || 'Keine Muskeln gewählt';
}

/** All muscles as chips, grouped by region; tapping cycles their role. */
export function MuscleSelector({
  value,
  onChange,
}: {
  value: MuscleSelection;
  onChange: (value: MuscleSelection) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <Label secondary size={13}>
        Einmal tippen: Hauptmuskel · zweimal: mitbeansprucht · dreimal: entfernen
      </Label>
      {MUSCLE_GROUPS.map((group) => (
        <View key={group} style={{ gap: 6 }}>
          <Label
            secondary
            size={12}
            weight="700"
            style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {group}
          </Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {MUSCLES.filter((m) => m.group === group).map((m) => {
              const role = value.primary.includes(m.id)
                ? 'primary'
                : value.secondary.includes(m.id)
                  ? 'secondary'
                  : 'none';
              return (
                <Pressable
                  key={m.id}
                  onPress={() => onChange(cycleMuscle(value, m.id))}
                  style={({ pressed }) => ({
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: Radius.pill,
                    borderWidth: 1.5,
                    borderColor: role === 'none' ? 'transparent' : theme.tint,
                    backgroundColor:
                      role === 'primary'
                        ? theme.tint
                        : role === 'secondary'
                          ? theme.tintSoft
                          : theme.backgroundSelected,
                    opacity: pressed ? 0.75 : 1,
                  })}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color:
                        role === 'primary'
                          ? theme.tintText
                          : role === 'secondary'
                            ? theme.tint
                            : theme.text,
                    }}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** How the exercise is logged: weight × reps, bodyweight reps, or time. */
export function KindSelector({
  value,
  onChange,
}: {
  value: ExerciseKind;
  onChange: (kind: ExerciseKind) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {EXERCISE_KINDS.map((k) => (
          <Chip key={k} label={KIND_INFO[k].label} selected={k === value} onPress={() => onChange(k)} />
        ))}
      </View>
      <Label secondary size={13}>
        {KIND_INFO[value].hint}
      </Label>
    </View>
  );
}

/** Full-screen sheet to change an existing exercise's muscles and kind. */
export function MuscleEditor({
  visible,
  title,
  initial,
  initialKind,
  onClose,
  onSave,
}: {
  visible: boolean;
  title: string;
  initial: MuscleSelection;
  initialKind: ExerciseKind;
  onClose: () => void;
  onSave: (value: MuscleSelection, kind: ExerciseKind) => void;
}) {
  const theme = useTheme();
  const [value, setValue] = useState(initial);
  const [kind, setKind] = useState(initialKind);
  const fill = useSelectionFill(value);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: Spacing.three,
          }}>
          <View style={{ flex: 1 }}>
            <Label weight="700" size={22} style={{ letterSpacing: -0.4 }}>
              Übung anpassen
            </Label>
            <Label secondary size={14} numberOfLines={1}>
              {title}
            </Label>
          </View>
          <IconButton icon={Icons.close} accessibilityLabel="Schließen" onPress={onClose} size={34} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.three, paddingTop: 0, gap: 14, paddingBottom: 60 }}>
          <Card>
            <Label weight="600" size={17}>
              Erfassung
            </Label>
            <KindSelector value={kind} onChange={setKind} />
          </Card>
          <Card>
            <BodyMap fill={fill} onPressMuscle={(m) => setValue(cycleMuscle(value, m))} />
            <SelectionLegend />
          </Card>
          <Card>
            <MuscleSelector value={value} onChange={setValue} />
          </Card>
          <Label secondary size={12} style={{ paddingHorizontal: Spacing.one }}>
            Gilt auch für bereits eingetragene Sätze: Die Wochenübersicht rechnet sofort mit der neuen
            Zuordnung.
          </Label>
          <Button
            title="Speichern"
            icon={Icons.check}
            disabled={value.primary.length === 0}
            onPress={() => onSave(value, kind)}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}
