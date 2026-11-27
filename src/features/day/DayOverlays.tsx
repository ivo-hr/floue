import { useCallback, useState } from 'react';
import type { IsoDate } from '../../domain/dates';
import type { PhaseKey } from '../../domain/types';
import type { CycleData } from '../../hooks/data';
import { DayPeek } from './DayPeek';
import { DaySheet } from './DaySheet';

export interface DaySelection {
  selected: IsoDate | null;
  editing: IsoDate | null;
  peek: (date: IsoDate) => void;
  edit: (date: IsoDate) => void;
  close: () => void;
}

export function useDaySelection(): DaySelection {
  const [selected, setSelected] = useState<IsoDate | null>(null);
  const [editing, setEditing] = useState<IsoDate | null>(null);
  const close = useCallback(() => {
    setSelected(null);
    setEditing(null);
  }, []);
  const peek = useCallback((date: IsoDate) => {
    setEditing(null);
    setSelected(date);
  }, []);
  const edit = useCallback((date: IsoDate) => {
    setSelected(date);
    setEditing(date);
  }, []);
  return { selected, editing, peek, edit, close };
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
  const { selected, editing, edit, close } = selection;
  if (editing) {
    return (
      <DaySheet
        date={editing}
        dayNumber={data.calendar.get(editing)?.dayNumber}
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
      onEdit={() => edit(selected)}
      onClose={close}
    />
  );
}
