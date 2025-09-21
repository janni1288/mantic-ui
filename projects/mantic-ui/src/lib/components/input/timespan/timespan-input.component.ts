import { NgTemplateOutlet } from '@angular/common';
import { Component, ContentChild, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FallbackForDirective } from '../../../directives/fallback-for.directive';
import { IconComponent } from '../../icon/icon.component';
import { InputBaseComponent } from '../input-base.component';

@Component({
  selector: 'm-timespan-input',
  templateUrl: './timespan-input.component.html',
  styleUrls: ['./timespan-input.component.scss'],
  imports: [FormsModule, IconComponent, FallbackForDirective, NgTemplateOutlet],
  providers: [...InputBaseComponent.providers]
})
export class TimespanInputComponent extends InputBaseComponent implements OnInit {
  private valueField: string | number | undefined;
  // eslint-disable-next-line no-null/no-null
  protected internalValue: string | null = null;

  @Input()
  public get value(): string | number | undefined {
    return this.valueField;
  }

  public set value(value: string | number | undefined) {
    if (value !== this.valueField) {
      this.setInternalValue(value);
    }
    this.valueField = value;
  }

  @Output()
  public readonly valueChange = new EventEmitter<string | number | undefined>();

  @ContentChild('input')
  protected set contentInputElement(input: ElementRef<HTMLInputElement>) {
    this.unbindEvents();
    this.inputElement = input;
    this.refreshInput();
    this.bindEvents();
    this.refreshFocus();
  }

  @ViewChild('input')
  protected set viewInputElement(input: ElementRef<HTMLInputElement>) {
    this.unbindEvents();
    this.inputElement = input;
    this.bindEvents();
    this.refreshFocus();
  }

  public constructor() {
    super();
    this.classes.register('value');
  }

  public override ngOnInit(): void {
    super.ngOnInit();
    // Auf Blur wieder den normalisierten Wert setzen (wie bei Numeric/Time)
    this.blur.subscribe(() => this.setInternalValue(this.value));
  }

  protected onInternalChange(rawValue: string | null | undefined): void {
    const text = (rawValue ?? '').trim();

    if (text === '') {
      // Leerer String -> undefined
      this.valueField = undefined;
      // eslint-disable-next-line no-null/no-null
      this.internalValue = null;
      this.valueChange.emit(this.value);
      return;
    }

    // Versuch: parse als Timespan-String (hh:mm:ss | mm:ss | ss)
    const seconds = this.parseTimespanToSeconds(text);

    if (seconds !== undefined) {
      // Wenn von außen ursprünglich ein number gebunden ist, emittieren wir number,
      // ansonsten lassen wir die Eingabe als string durch. Heuristik: Wenn aktueller Wert ein number ist -> number.
      const emitAsNumber = typeof this.valueField === 'number';
      this.valueField = emitAsNumber ? seconds : text;
      this.valueChange.emit(this.value);
      return;
    }

    // Falls Parsen fehlschlägt, behalten wir den Text bei und emittieren ihn als string
    this.valueField = text;
    this.internalValue = text;
    this.valueChange.emit(this.value);
  }

  private setInternalValue(value: string | number | null | undefined): void {
    if (typeof value === 'number') {
      // Nummer (wir interpretieren als Sekunden) -> formatieren als hh:mm:ss
      // eslint-disable-next-line no-null/no-null
      this.internalValue = this.formatSecondsToTimespan(value) ?? null;
      return;
    }
    if (typeof value === 'string') {
      // eslint-disable-next-line no-null/no-null
      this.internalValue = value ?? null;
      return;
    }
    // eslint-disable-next-line no-null/no-null
    this.internalValue = null;
  }

  // Parser: akzeptiert "hh:mm:ss", "mm:ss" oder "ss"
  private parseTimespanToSeconds(input: string): number | undefined {
    if (!/^\d{1,2}(:\d{1,2}){0,2}$/.test(input)) {
      // einfache Validierung (1-2 Ziffern pro Block, bis zu drei Blöcke)
      // trotzdem weiter versuchen, einzelne Sekunden zu parsen
      const asNum = Number(input);
      return Number.isFinite(asNum) ? Math.floor(asNum) : undefined;
    }

    const parts = input.split(':').map(p => Number(p));
    if (parts.some(p => Number.isNaN(p))) {
      return undefined;
    }
    let seconds = 0;
    if (parts.length === 3) {
      const [h, m, s] = parts;
      seconds = h * 3600 + m * 60 + s;
    } else if (parts.length === 2) {
      const [m, s] = parts;
      seconds = m * 60 + s;
    } else if (parts.length === 1) {
      seconds = parts[0];
    }
    return seconds;
  }

  private formatSecondsToTimespan(totalSeconds: number): string | undefined {
    if (!Number.isFinite(totalSeconds)) {
      return undefined;
    }
    if (totalSeconds < 0) {
      totalSeconds = 0;
    }
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    const hh = h.toString().padStart(2, '0');
    const mm = m.toString().padStart(2, '0');
    const ss = s.toString().padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
}
