import { useCallback, useState } from 'react';
import { addDays, compareIso, type IsoDate } from '../../domain/dates';
import type { PhaseKey } from '../../domain/types';
import type { CycleData } from '../../hooks/data';
import { useBackToClose } from '../../components/useBackToClose';
import { DayPeek } from './DayPeek';
import { DaySheet } from './DaySheet';

export interface DaySelection {
  selected: IsoDate | null;
  editing: IsoDate | null;
  /** Several days being edited together (calendar multi-select). */
  editingMany: IsoDate[] | null;
  /** Which way the last swipe between days went (for the slide-in). */
  stepDir?: 1 | -1;
  peek: (date: IsoDate, stepDir?: 1 | -1) => void;
  edit: (date: IsoDate, stepDir?: 1 | -1) => void;
  editMany: (dates: IsoDate[]) => void;
  close: () => void;
}

export function useDaySelection(): DaySelection {
  const [selected, setSelected] = useState<IsoDate | null>(null);
  const [editing, setEditing] = useState<IsoDate | null>(null);
  const [editingMany, setEditingMany] = useState<IsoDate[] | null>(null);
  const [stepDir, setStepDir] = useState<1 | -1 | undefined>(undefined);
  const close = useCallback(() => {
    setSelected(null);
    setEditing(null);
    setEditingMany(null);
    setStepDir(undefined);
  }, []);
  const peek = useCallback((date: IsoDate, dir?: 1 | -1) => {
    setEditing(null);
    setEditingMany(null);
    setSelected(date);
    setStepDir(dir);
  }, []);
  const edit = useCallback((date: IsoDate, dir?: 1 | -1) => {
    setSelected(date);
    setEditing(date);
    setEditingMany(null);
    setStepDir(dir);
  }, []);
  const editMany = useCallback((dates: IsoDate[]) => {
    if (dates.length === 0) return;
    setSelected(null);
    setEditing(null);
    setEditingMany(dates);
    setStepDir(undefined);
  }, []);
  // The phone's back button closes whatever is open, all at once.
  useBackToClose(!!(selected || editing || editingMany), close);
  return { selected, editing, editingMany, stepDir, peek, edit, editMany, close };
}

/** Renders the peek card or the edit sheet for the current selection. */
export function DayOverlays({
  selection,
  data,
  today,
  colors,
}: {
  selection: DaySelection;
  data: CycleData;
  today: IsoDate;
  colors: Record<PhaseKey, string>;
}) {
  const { selected, editing, editingMany, stepDir, peek, edit, close } = selection;
  if (editingMany) {
    return <DaySheet date={editingMany[0]!} dates={editingMany} onClose={close} />;
  }
  if (editing) {
    return (
      <DaySheet
        date={editing}
        dayNumber={data.calendar.get(editing)?.dayNumber}
        // Swipe sideways through past days; future days can't be logged.
        onStep={(dir) => edit(addDays(editing, dir), dir)}
        canStep={(dir) => dir === -1 || compareIso(addDays(editing, 1), today) <= 0}
        stepDir={stepDir}
        onClose={close}
      />
    );
  }
  if (!selected) return null;
  return (
    <DayPeek
      date={selected}
      today={today}
      info={data.calendar.get(selected)}
      log={data.input.logs.find((l) => l.date === selected)}
      events={data.input.events}
      colors={colors}
      onStep={(dir) => peek(addDays(selected, dir), dir)}
      stepDir={stepDir}
      onEdit={() => edit(selected)}
      onClose={close}
    />
  );
}
