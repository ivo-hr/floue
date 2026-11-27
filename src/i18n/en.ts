export const en = {
  'app.name': 'Floue',
  'app.tagline': 'Pretty, private and personal <3',

  'nav.today': 'Today',
  'nav.calendar': 'Calendar',
  'nav.insights': 'Insights',
  'nav.settings': 'Settings',

  'phase.menstruation': 'Period',
  'phase.follicular': 'Follicular',
  'phase.ovulation': 'Ovulation window',
  'phase.luteal': 'Luteal',
  'phase.late': 'Waiting',

  'flow.none': 'No flow',
  'flow.spotting': 'Spotting',
  'flow.light': 'Light',
  'flow.medium': 'Medium',
  'flow.heavy': 'Heavy',

  'mascot.ladybug': 'Ladybug',
  'mascot.bee': 'Bee',
  'mascot.caterpillar': 'Caterpillar',
  'mascot.butterfly': 'Butterfly',
  'mascot.beetle': 'Beetle',

  'onboarding.welcome': 'Welcome to Floue',
  'onboarding.intro':
    'Your cycle, as a little flower that grows with you. Everything stays on this device unless you choose otherwise.',
  'onboarding.start': "Let's begin",
  'onboarding.lastPeriod.title': 'When did your last period start?',
  'onboarding.lastPeriod.help': "An approximate date is fine. You can change it later.",
  'onboarding.lastPeriod.unsure': "I'm not sure",
  'onboarding.length.title': 'About how long are your cycles?',
  'onboarding.length.help':
    'Optional. Floue will learn your own rhythm from what you log; this is just a starting guess.',
  'onboarding.length.unknown': 'No idea',
  'onboarding.length.range': '{min}–{max} days',
  'onboarding.mascot.title': 'Pick a little garden friend',
  'onboarding.mascot.help': 'They keep you company on your flower. Purely decorative!',
  'onboarding.next': 'Next',
  'onboarding.back': 'Back',
  'onboarding.skip': 'Skip',
  'onboarding.finish': 'Plant my flower',
  'onboarding.privacy': 'No account needed. No ads. Your data stays yours.',

  'today.cycleDay': 'Day {day}',
  'today.ofCycle': 'of your cycle',
  'today.nextPeriod': 'Next period',
  'today.nextPeriodRange': 'Around {date} · between {earliest} and {latest}',
  'today.logToday': 'Log today',
  'today.seed.title': 'Your flower is still a seed',
  'today.seed.body': 'Log the first day of your period and your flower will bloom.',
  'today.seed.action': 'My period started on this day',
  'today.stale.title': "It's been a while",
  'today.stale.body': "We don't have a recent period start. Log your latest one and your flower will bloom again.",
  'today.late.note':
    'Your period is {days} days later than estimated. Cycles naturally vary, and estimates are only estimates.',
  'today.late.note1':
    'Your period is 1 day later than estimated. Cycles naturally vary, and estimates are only estimates.',
  'today.estimateNote':
    'Estimates are based on {count} logged cycles. Floue is not a contraceptive or diagnostic tool.',
  'today.estimateNote0':
    'Estimates use your starting guess until you log a few cycles. Floue is not a contraceptive or diagnostic tool.',

  'confidence.low': 'Low confidence',
  'confidence.medium': 'Medium confidence',
  'confidence.high': 'High confidence',

  'source.observed': 'Logged',
  'source.estimated': 'Estimated',
  'source.test': 'Test result',

  'day.title': 'Day {day} · {date}',
  'day.flow': 'Flow',
  'day.periodStarted': 'My period started this day',
  'day.periodStartedHint': 'Marks the first day of a new cycle.',
  'day.close': 'Close',
  'day.notRecorded': 'Not recorded',
  'day.moreSoon': 'Symptoms, mood, energy and notes are coming in the next update.',
  'day.clear': 'Clear',

  'legend.title': 'Legend',
  'legend.estimated': 'Dotted outline = estimated',
  'legend.observed': 'Solid = logged by you',

  'calendar.comingSoon': 'Your monthly calendar and cycle history will live here.',
  'insights.comingSoon':
    'Once you have logged a few cycles, your personal patterns will bloom here.',

  'settings.language': 'Language',
  'settings.privacy': 'Privacy',
  'settings.privacyBody':
    'Floue works fully offline. Your data is stored only on this device. Optional encrypted sync is coming later.',
  'settings.deleteAll': 'Delete all my data',
  'settings.deleteConfirm':
    'This permanently deletes everything stored by Floue on this device. Continue?',
  'settings.mascot': 'Garden friend',
  'settings.motion': 'Animations',
  'settings.motion.system': 'Follow system',
  'settings.motion.on': 'Reduce motion',
  'settings.motion.off': 'Full motion',
  'settings.moreSoon': 'Flower colours, sync, export and notifications are coming soon.',
} as const;

export type MessageKey = keyof typeof en;
