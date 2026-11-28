import { InfoTip } from '../../components/InfoTip/InfoTip.tsx';
import { cs } from '../../i18n/cs.ts';
import { NER_MODEL } from '../../../../../evals/pii/ner-model.ts';
import { formatBytes } from './format.ts';
import { RUNTIME_WASM_BYTES } from './ner/load-ner.ts';
import type { NerState } from './NerPanel.tsx';
import machine from '../../components/Machine/machine.module.css';
import styles from './pii.module.css';

interface Props {
  state: NerState;
  enabled: boolean;
  analysing: boolean;
  /** The model failed on the current text: findings come from the rules alone. */
  failed: boolean;
  onLoad: () => void;
  onToggle: (enabled: boolean) => void;
}

/** The optional name model in one line: load it (size shown), then switch it on and off. */
export function NerToggle({ state, enabled, analysing, failed, onLoad, onToggle }: Props) {
  const t = cs.pii.ner;
  return (
    <div className={styles.ner}>
      {state.status === 'idle' && (
        <button type="button" className={machine.linkButton} onClick={onLoad}>
          {t.toggle(formatBytes(NER_MODEL.downloadBytes))}
        </button>
      )}
      {state.status === 'loading' && (
        <span role="status" className={machine.small}>
          {state.progress
            ? t.progress(formatBytes(state.progress.loaded), formatBytes(state.progress.total))
            : t.loading}
        </span>
      )}
      {state.status === 'ready' && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.currentTarget.checked)}
          />
          {t.toggleOn}
          {enabled && analysing && <span className={machine.small}>{t.analysing}</span>}
          {enabled && failed && (
            <span role="alert" className={styles.error}>
              {t.failed}
            </span>
          )}
        </label>
      )}
      {state.status === 'error' && (
        <span role="alert" className={styles.error}>
          {t.error}
        </span>
      )}
      <InfoTip label={t.toggleOn} icon="bulb" title={t.toggleOn}>
        <p>{t.tip}</p>
        <p>{t.downloadNote(formatBytes(RUNTIME_WASM_BYTES))}</p>
        <p>
          {t.attribution}{' '}
          <a href={NER_MODEL.modelCard} rel="noreferrer">
            {NER_MODEL.id}
          </a>
        </p>
      </InfoTip>
    </div>
  );
}
