import type { Locale, MascotKind } from '../domain/types';

/** Every kind of reminder. "fertile" and "ovulation" share the Ovulation toggle. */
export type NotifyKind = 'prePeriod' | 'period' | 'late' | 'fertile' | 'ovulation' | 'streak';

/**
 * What the garden friend says. {name} = the friend, {days} = streak length.
 * Gentle, never medical advice; fertility lines always say "estimate".
 */
const MESSAGES: Record<Locale, Record<NotifyKind, readonly string[]>> = {
  en: {
    prePeriod: [
      '{name} thinks your period might arrive in about 3 days 🌸',
      'Heads-up from {name}: your period could start in around 3 days 🧣',
      '{name} is fluffing the blankets: your period may be about 3 days away ☁️',
      '{name} checked the flower: about 3 days until your estimated period 🍵',
    ],
    period: [
      '{name} says today might be the day your period starts 🌸',
      'Your period is estimated to start today. {name} has the tea ready 🍵',
      '{name} is keeping today cosy: your period may start today 🧣',
      'Today is your estimated start day. {name} is right here with you ☁️',
    ],
    late: [
      '{name} noticed your period is about 3 days later than estimated. No rush, just keeping you posted 🌿',
      'Your period hasn\'t been logged yet, about 3 days past the estimate. {name} is waiting with you 🍀',
      '{name} says the flower is taking its time: about 3 days past the estimate 🪴',
    ],
    fertile: [
      '{name} says your estimated fertile window starts today. An estimate, not contraception 🌼',
      'Your estimated fertile window opens today ✨ Remember: an estimate, not contraception. Love, {name}',
      '{name} spotted the start of your estimated fertile window (just an estimate, not contraception) 🌻',
    ],
    ovulation: [
      '{name} thinks today is your estimated ovulation day ☀️ Only an estimate!',
      'Estimated ovulation day today, says {name} 🌼 Estimates can be off, so trust your body',
      '{name} is waving a tiny flag: estimated ovulation today ✨',
    ],
    streak: [
      '{name} is so proud: {days} days of logging in a row! 🎉',
      '{days}-day streak! {name} did a happy little dance for you 💃',
      'Wow, {days} days in a row! {name} picked you a flower 💐',
      '{name} counted it twice: a {days}-day streak! ✨',
    ],
  },
  es: {
    prePeriod: [
      '{name} cree que tu regla podría llegar en unos 3 días 🌸',
      'Aviso de {name}: tu regla podría empezar en unos 3 días 🧣',
      '{name} está mullendo las mantas: tu regla podría llegar en unos 3 días ☁️',
      '{name} ha mirado la flor: quedan unos 3 días para tu regla estimada 🍵',
    ],
    period: [
      '{name} dice que hoy podría empezar tu regla 🌸',
      'Hoy es el día estimado de tu regla. {name} tiene el té listo 🍵',
      '{name} prepara un día calentito: tu regla podría empezar hoy 🧣',
      'Hoy es tu día estimado de inicio. {name} está aquí contigo ☁️',
    ],
    late: [
      '{name} ha notado que tu regla va unos 3 días más tarde de lo estimado. Sin prisa, solo para que lo sepas 🌿',
      'Aún no has registrado tu regla, unos 3 días después de lo estimado. {name} espera contigo 🍀',
      '{name} dice que la flor se está tomando su tiempo: unos 3 días después de lo estimado 🪴',
    ],
    fertile: [
      '{name} dice que hoy empieza tu ventana fértil estimada. Es una estimación, no un anticonceptivo 🌼',
      'Hoy se abre tu ventana fértil estimada ✨ Recuerda: una estimación, no un anticonceptivo. Con cariño, {name}',
      '{name} ha visto el inicio de tu ventana fértil estimada (solo una estimación, no un anticonceptivo) 🌻',
    ],
    ovulation: [
      '{name} cree que hoy es tu día de ovulación estimado ☀️ ¡Solo es una estimación!',
      'Hoy es tu día de ovulación estimado, dice {name} 🌼 Las estimaciones pueden fallar: escucha a tu cuerpo',
      '{name} agita una banderita: ovulación estimada hoy ✨',
    ],
    streak: [
      '¡Qué orgullo para {name}: {days} días seguidos registrando! 🎉',
      '¡Racha de {days} días! {name} ha bailado de alegría por ti 💃',
      '¡Guau, {days} días seguidos! {name} te ha cogido una flor 💐',
      '{name} lo ha contado dos veces: ¡racha de {days} días! ✨',
    ],
  },
};

const EMOJI: Record<MascotKind, string> = {
  ladybug: '🐞',
  bee: '🐝',
  caterpillar: '🐛',
  butterfly: '🦋',
  beetle: '🪲',
  snail: '🐌',
  frog: '🐸',
  dragonfly: '🌿',
  hedgehog: '🦔',
  shellduck: '🦆',
};

export interface NotificationContent {
  title: string;
  body: string;
  tag: string;
  url: string;
}

export function messageCount(locale: Locale, kind: NotifyKind): number {
  return MESSAGES[locale][kind].length;
}

/** One message for `kind`, picked by `random` (so consecutive reminders vary). */
export function notificationFor(
  kind: NotifyKind,
  opts: { locale: Locale; name: string; kind: MascotKind; days?: number; random?: () => number },
): NotificationContent {
  const pool = MESSAGES[opts.locale][kind];
  const line = pool[Math.floor((opts.random ?? Math.random)() * pool.length)]!;
  return {
    title: `${opts.name} ${EMOJI[opts.kind] ?? '🌸'}`,
    body: line.replaceAll('{name}', opts.name).replaceAll('{days}', String(opts.days ?? 0)),
    tag: `petalli-${kind}`,
    url: '/',
  };
}

export const ALL_MESSAGES = MESSAGES;
