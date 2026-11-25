import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const pad = (value: number) => String(value).padStart(2, '0');
export const toISO = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromISO = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export default function DatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const today = useMemo(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()); }, []);
  const selected = fromISO(value);
  const [open, setOpen] = useState(false);
  const [monthPicker, setMonthPicker] = useState(false);
  const [year, setYear] = useState(selected.getFullYear());
  const [month, setMonth] = useState(selected.getMonth());
  const cells = useMemo(() => {
    const days = new Date(year, month + 1, 0).getDate();
    const items: (number | null)[] = Array(new Date(year, month, 1).getDay()).fill(null);
    for (let day = 1; day <= days; day++) items.push(day);
    while (items.length % 7) items.push(null);
    return items;
  }, [year, month]);
  const isToday = value === toISO(today);
  const move = (offset: number) => {
    if (monthPicker) { setYear(current => current + offset); return; }
    const next = new Date(year, month + offset, 1);
    setYear(next.getFullYear()); setMonth(next.getMonth());
  };
  const choose = (date: Date) => { onChange(toISO(date)); setOpen(false); };

  return <View style={styles.wrap}>
    <View style={styles.row}>
      <Text style={styles.label}>Fecha</Text>
      <View style={styles.row}>
        <Pressable onPress={() => choose(today)} style={styles.chip}><Text style={[styles.chipText, isToday && styles.activeText]}>Hoy</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Fecha seleccionada ${value}`} onPress={() => { setYear(selected.getFullYear()); setMonth(selected.getMonth()); setMonthPicker(false); setOpen(current => !current); }} style={styles.chip}>
          <Text style={[styles.chipText, !isToday && styles.activeText]}>{selected.getDate()} {MONTHS[selected.getMonth()].slice(0, 3)} {selected.getFullYear()}</Text>
        </Pressable>
      </View>
    </View>
    {open && <View style={styles.calendar}>
      <View style={styles.header}>
        <Pressable style={styles.monthTitle} onPress={() => setMonthPicker(current => !current)}><Text style={styles.monthTitleText}>{MONTHS[month]} {year}</Text><Text style={styles.activeText}>⌄</Text></Pressable>
        <View style={styles.row}><Pressable accessibilityLabel="Mes anterior" hitSlop={8} onPress={() => move(-1)}><Text style={styles.nav}>‹</Text></Pressable><Pressable accessibilityLabel="Mes siguiente" hitSlop={8} onPress={() => move(1)}><Text style={styles.nav}>›</Text></Pressable></View>
      </View>
      {monthPicker ? <View style={styles.months}>{MONTHS.map((name, index) => <Pressable key={name} onPress={() => { setMonth(index); setMonthPicker(false); }} style={[styles.month, index === month && styles.selected]}><Text style={[styles.dayText, index === month && styles.selectedText]}>{name.slice(0, 3)}</Text></Pressable>)}</View> : <>
        <View style={styles.week}>{DAYS.map((day, index) => <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>)}</View>
        <View style={styles.grid}>{cells.map((day, index) => {
          if (day === null) return <View key={`empty-${index}`} style={styles.cell} />;
          const date = new Date(year, month, day); const iso = toISO(date); const chosen = iso === value; const currentDay = iso === toISO(today);
          return <Pressable key={iso} accessibilityRole="button" accessibilityLabel={`${day} de ${MONTHS[month]} de ${year}`} accessibilityState={{ selected: chosen }} onPress={() => choose(date)} style={styles.cell}>
            <View style={[styles.day, chosen && styles.selected]}><Text style={[styles.dayText, currentDay && styles.activeText, chosen && styles.selectedText]}>{day}</Text></View>
          </Pressable>;
        })}</View>
      </>}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 4 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { color: C.text, fontSize: 12, fontWeight: '700' }, chip: { backgroundColor: C.surface, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 }, chipText: { color: C.text, fontSize: 14 }, activeText: { color: C.lime, fontWeight: '700' },
  calendar: { backgroundColor: C.surface, borderRadius: 16, padding: 12, marginTop: 5, borderWidth: 1, borderColor: C.border }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10 }, monthTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 4 }, monthTitleText: { color: C.text, fontSize: 16, fontWeight: '700', textTransform: 'capitalize' }, nav: { color: C.lime, fontSize: 27, lineHeight: 30, paddingHorizontal: 7 },
  week: { flexDirection: 'row' }, weekday: { width: `${100 / 7}%`, color: C.muted, textAlign: 'center', fontSize: 12, paddingBottom: 6 }, grid: { flexDirection: 'row', flexWrap: 'wrap' }, cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }, day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }, dayText: { color: C.text, fontSize: 15 }, selected: { backgroundColor: C.lime }, selectedText: { color: '#11160D', fontWeight: '700' }, months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, month: { width: '31%', paddingVertical: 12, alignItems: 'center', borderRadius: 10 },
});
