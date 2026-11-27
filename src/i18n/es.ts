import type { MessageKey } from './en';

export const es: Record<MessageKey, string> = {
  'app.name': 'Floue',
  'app.tagline': 'Bonita, privada y personal <3',

  'nav.today': 'Hoy',
  'nav.calendar': 'Calendario',
  'nav.insights': 'Patrones',
  'nav.settings': 'Ajustes',

  'phase.menstruation': 'Regla',
  'phase.follicular': 'Folicular',
  'phase.ovulation': 'Ventana de ovulación',
  'phase.luteal': 'Lútea',
  'phase.late': 'En espera',

  'flow.none': 'Sin flujo',
  'flow.spotting': 'Manchado',
  'flow.light': 'Ligero',
  'flow.medium': 'Medio',
  'flow.heavy': 'Abundante',

  'mascot.ladybug': 'Mariquita',
  'mascot.bee': 'Abeja',
  'mascot.caterpillar': 'Oruga',
  'mascot.butterfly': 'Mariposa',
  'mascot.beetle': 'Escarabajo',

  'onboarding.welcome': 'Te damos la bienvenida a Floue',
  'onboarding.intro':
    'Tu ciclo, como una pequeña flor que crece contigo. Todo se queda en este dispositivo salvo que decidas lo contrario.',
  'onboarding.start': 'Empezar',
  'onboarding.lastPeriod.title': '¿Cuándo empezó tu última regla?',
  'onboarding.lastPeriod.help': 'Una fecha aproximada está bien. Podrás cambiarla después.',
  'onboarding.lastPeriod.unsure': 'No estoy segura/o',
  'onboarding.length.title': '¿Cuánto suelen durar tus ciclos?',
  'onboarding.length.help':
    'Opcional. Floue aprenderá tu propio ritmo a partir de lo que registres; esto es solo un punto de partida.',
  'onboarding.length.unknown': 'Ni idea',
  'onboarding.length.range': '{min}–{max} días',
  'onboarding.mascot.title': 'Elige un amiguito para tu jardín',
  'onboarding.mascot.help': 'Te acompañará en tu flor. ¡Es solo decorativo!',
  'onboarding.next': 'Siguiente',
  'onboarding.back': 'Atrás',
  'onboarding.skip': 'Saltar',
  'onboarding.finish': 'Plantar mi flor',
  'onboarding.privacy': 'Sin cuenta. Sin anuncios. Tus datos son tuyos.',

  'today.cycleDay': 'Día {day}',
  'today.ofCycle': 'de tu ciclo',
  'today.nextPeriod': 'Próxima regla',
  'today.nextPeriodRange': 'Hacia el {date} · entre el {earliest} y el {latest}',
  'today.logToday': 'Registrar hoy',
  'today.seed.title': 'Tu flor todavía es una semilla',
  'today.seed.body': 'Registra el primer día de tu regla y tu flor florecerá.',
  'today.seed.action': 'Mi regla empezó este día',
  'today.stale.title': 'Ha pasado un tiempo',
  'today.stale.body':
    'No tenemos un inicio de regla reciente. Registra el último y tu flor volverá a florecer.',
  'today.late.note':
    'Tu regla lleva {days} días de retraso respecto a la estimación. Los ciclos varían de forma natural y las estimaciones son solo eso.',
  'today.late.note1':
    'Tu regla lleva 1 día de retraso respecto a la estimación. Los ciclos varían de forma natural y las estimaciones son solo eso.',
  'today.estimateNote':
    'Estimaciones basadas en {count} ciclos registrados. Floue no es un método anticonceptivo ni una herramienta de diagnóstico.',
  'today.estimateNote0':
    'Hasta que registres algunos ciclos, las estimaciones usan tu punto de partida. Floue no es un método anticonceptivo ni una herramienta de diagnóstico.',

  'confidence.low': 'Confianza baja',
  'confidence.medium': 'Confianza media',
  'confidence.high': 'Confianza alta',

  'source.observed': 'Registrado',
  'source.estimated': 'Estimado',
  'source.test': 'Resultado de test',

  'day.title': 'Día {day} · {date}',
  'day.flow': 'Flujo',
  'day.periodStarted': 'Mi regla empezó este día',
  'day.periodStartedHint': 'Marca el primer día de un nuevo ciclo.',
  'day.close': 'Cerrar',
  'day.notRecorded': 'Sin registrar',
  'day.moreSoon': 'Síntomas, ánimo, energía y notas llegarán en la próxima actualización.',
  'day.clear': 'Borrar',

  'legend.title': 'Leyenda',
  'legend.estimated': 'Borde punteado = estimado',
  'legend.observed': 'Sólido = registrado por ti',

  'calendar.comingSoon': 'Aquí vivirán tu calendario mensual y tu historial de ciclos.',
  'insights.comingSoon':
    'Cuando hayas registrado algunos ciclos, tus patrones personales florecerán aquí.',

  'settings.language': 'Idioma',
  'settings.privacy': 'Privacidad',
  'settings.privacyBody':
    'Floue funciona totalmente sin conexión. Tus datos se guardan solo en este dispositivo. La sincronización cifrada opcional llegará más adelante.',
  'settings.deleteAll': 'Borrar todos mis datos',
  'settings.deleteConfirm':
    'Esto borra de forma permanente todo lo que Floue guarda en este dispositivo. ¿Continuar?',
  'settings.mascot': 'Amiguito del jardín',
  'settings.motion': 'Animaciones',
  'settings.motion.system': 'Según el sistema',
  'settings.motion.on': 'Reducir movimiento',
  'settings.motion.off': 'Movimiento completo',
  'settings.moreSoon':
    'Los colores de la flor, la sincronización, la exportación y las notificaciones llegarán pronto.',
};
