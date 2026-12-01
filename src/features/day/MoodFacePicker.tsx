import { CUSTOM_MOOD_ICONS, type CustomMoodIcon } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MoodIcon } from './MoodIcon';

/** A quick row of faces for a custom mood. Each face has its own colour. */
export function MoodFacePicker({
  value,
  onChange,
  size = 30,
}: {
  value?: CustomMoodIcon;
  onChange: (icon: CustomMoodIcon) => void;
  size?: number;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={t('day.moodFace')}>
      {CUSTOM_MOOD_ICONS.map((icon) => (
        <button
          key={icon}
          type="button"
          aria-pressed={value === icon}
          aria-label={t(`moodFace.${icon}`)}
          title={t(`moodFace.${icon}`)}
          onClick={() => onChange(icon)}
          className={`rounded-full p-0.5 transition active:scale-90 ${
            value === icon ? 'bg-white ring-2 ring-leaf-deep' : 'opacity-80 hover:opacity-100'
          }`}
        >
          <MoodIcon mood={icon} size={size} />
        </button>
      ))}
    </div>
  );
}
