import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const CIRCULO = 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z';
const HOJA = ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z', 'M14 2v4a2 2 0 0 0 2 2h4'];

/** Iconos de trazo (estilo Lucide) dibujados en un viewBox de 24×24. */
const ICONOS = {
  tooth: [
    'M7 3C4.8 3 3 4.8 3 7.2c0 2 .8 3.4 1.5 5 .6 1.5.8 3.3 1.2 5.3.3 1.6.9 3.5 2.1 3.5 1.4 0 1.5-2.2 1.9-3.8.3-1.3.9-2.2 2.3-2.2s2 .9 2.3 2.2c.4 1.6.5 3.8 1.9 3.8 1.2 0 1.8-1.9 2.1-3.5.4-2 .6-3.8 1.2-5.3.7-1.6 1.5-3 1.5-5C21 4.8 19.2 3 17 3c-1.8 0-2.9 1-5 1S8.8 3 7 3z',
  ],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],
  calendar: [
    'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M8 2v4',
    'M16 2v4',
    'M3 10h18',
  ],
  clock: [CIRCULO, 'M12 6v6l4 2'],
  'file-plus': [...HOJA, 'M12 18v-6', 'M9 15h6'],
  'file-text': [...HOJA, 'M10 9H8', 'M16 13H8', 'M16 17H8'],
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  'arrow-circle': [CIRCULO, 'M8 12h8', 'm12 16 4-4-4-4'],
  clipboard: [
    'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z',
    'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
  ],
  camera: [
    'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z',
    'M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  ],
  list: [
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M10 8h7',
    'M10 12h7',
    'M10 16h7',
    'M7 8h.01',
    'M7 12h.01',
    'M7 16h.01',
  ],
  check: ['M20 6 9 17l-5-5'],
  'check-circle': [CIRCULO, 'm9 12 2 2 4-4'],
  chart: ['M12 20V10', 'M18 20V4', 'M6 20v-4'],
  history: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5', 'M12 7v5l4 2'],
  info: [CIRCULO, 'M12 16v-4', 'M12 8h.01'],
  save: [
    'M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7',
    'M7 3v4a1 1 0 0 0 1 1h7',
  ],
  send: [
    'M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z',
    'm21.854 2.147-10.94 10.939',
  ],
  shield: [
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ],
} satisfies Record<string, string[]>;

export type NombreIcono = keyof typeof ICONOS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display:inline-flex;line-height:0' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="stroke()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @for (d of trazos(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<NombreIcono>();
  readonly size = input(20);
  readonly stroke = input(2);

  protected readonly trazos = computed(() => ICONOS[this.name()]);
}
