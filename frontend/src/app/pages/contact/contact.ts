import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/**
 * Contact (SRS 16).
 *
 * There is no backend in this phase, and a form that silently discards what
 * someone typed would be dishonest. So this one composes a `mailto:` link from
 * the fields and hands it to the visitor's mail client - the message really is
 * sent, just not by us. When the Spring Boot API exists, `send()` becomes an
 * HTTP POST and the template does not change.
 *
 * Reactive forms are used because validation lives in the class, where it can
 * be read and tested, rather than being spread through the template.
 */
@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, PageIntro],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contact {
  private readonly content = inject(ContentService);
  private readonly fb = inject(FormBuilder);

  readonly profile = toSignal(this.content.getProfile(), { requireSync: true });
  readonly mark = sectionFor('/contact');

  /** Set once the mail client has been handed the message. */
  readonly handedOff = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  /** True only once a field has been touched and is genuinely invalid. */
  showError(field: 'name' | 'email' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  send(): void {
    if (this.form.invalid) {
      // Surfaces every message at once rather than one field at a time.
      this.form.markAllAsTouched();
      return;
    }

    const { name, email, message } = this.form.getRawValue();

    const subject = `Website message from ${name}`;
    const body = `${message}\n\n—\n${name}\n${email}`;

    const href =
      `mailto:${this.profile().email}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    window.location.href = href;
    this.handedOff.set(true);
  }
}
