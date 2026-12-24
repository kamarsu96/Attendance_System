import { Component, ElementRef, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import Swal from 'sweetalert2';

type FieldName = 'organisation_code' | 'username' | 'password';
type BannerTone = 'neutral' | 'danger' | 'success';

const REQUIRED_MESSAGES: Partial<Record<FieldName, string>> = {
  username: 'Please enter your email or username.',
  password: 'Please enter your password.'
};

const PASSWORD_RULES = [
  { id: 'req-length', label: 'At least 12 characters', test: (p: string) => p.length >= 12 },
  { id: 'req-case', label: 'Upper and lower case letters', test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { id: 'req-number', label: 'At least one number', test: (p: string) => /\d/.test(p) },
  { id: 'req-symbol', label: 'At least one symbol', test: (p: string) => /[^A-Za-z0-9]/.test(p) }
] as const;

/** Usernames are allowed too, so only text containing "@" is checked as an email. */
function emailFormat(control: AbstractControl): ValidationErrors | null {
  const value = (control.value || '').trim();
  return value.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? { emailFormat: true } : null;
}

function filled(control: AbstractControl): ValidationErrors | null {
  return (control.value || '').trim() ? null : { required: true };
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  returnUrl!: string;
  showPassword = false;
  readonly supportText = 'For help signing in, contact your administrator.';
  state: 'idle' | 'loading' | 'success' = 'idle';
  banner: { tone: BannerTone; text: string; retry?: boolean } | null = null;
  errors: Partial<Record<FieldName, string>> = {};

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private host: ElementRef<HTMLElement>
  ) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/']);
    }
  }

  ngOnInit() {
    this.loginForm = this.formBuilder.group({
      organisation_code: [''], // Optional: its field is hidden in the template
      username: ['', [filled, emailFormat]],
      password: ['', Validators.required],
      remember: [false]
    });

    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  clearError(field: FieldName) {
    delete this.errors[field];
  }

  showHelp(text: string) {
    this.banner = { tone: 'neutral', text };
  }

  onSubmit() {
    if (this.state !== 'idle') return;
    this.banner = null;
    this.errors = {};
    if (!this.validate()) return;

    const { organisation_code, username, password, remember } = this.loginForm.value;
    this.state = 'loading';
    this.loginForm.disable();

    this.authService.login(organisation_code.trim(), username.trim(), password, remember).subscribe({
      next: (res) => {
        if (res.user && res.user.must_change_password) {
          this.unlockForm();
          this.handleForcePasswordChange();
          return;
        }
        this.state = 'success';
        this.banner = { tone: 'success', text: 'Signed in. Opening your workspace…' };
        // Leave the confirmation on screen long enough to be read
        setTimeout(() => this.router.navigateByUrl(this.returnUrl), 600);
      },
      error: (err) => {
        this.unlockForm();
        this.showLoginError(err);
      }
    });
  }

  private validate(): boolean {
    let missing = false;
    for (const field of Object.keys(REQUIRED_MESSAGES) as FieldName[]) {
      const control = this.loginForm.controls[field];
      if (control.hasError('required')) {
        missing = true;
        this.errors[field] = REQUIRED_MESSAGES[field];
      } else if (control.hasError('emailFormat')) {
        this.errors[field] = 'Enter a valid email, such as name@company.com.';
      }
    }
    if (missing) {
      this.banner = { tone: 'neutral', text: 'Please complete the highlighted fields.' };
    }
    const firstInvalid = Object.keys(this.errors)[0] as FieldName | undefined;
    if (firstInvalid) this.focus(firstInvalid);
    return !firstInvalid;
  }

  private showLoginError(err: any) {
    const message = err.error?.message || 'Something went wrong. Please try again.';
    if (err.status === 0) {
      this.banner = {
        tone: 'danger',
        text: 'Unable to connect. Please check your internet connection and try again.',
        retry: true
      };
      return;
    }
    switch (err.error?.code) {
      case 'ORGANISATION_NOT_FOUND':
        this.errors.organisation_code = message;
        this.focus('organisation_code');
        break;
      case 'INVALID_CREDENTIALS':
        this.banner = { tone: 'danger', text: message };
        this.errors.password = ''; // Red border only; the banner carries the message
        this.focus('password');
        break;
      case 'ACCOUNT_LOCKED':
      case 'ACCOUNT_INACTIVE':
        this.banner = { tone: 'neutral', text: message };
        break;
      default:
        this.banner = { tone: 'danger', text: message };
    }
  }

  private unlockForm() {
    this.state = 'idle';
    this.loginForm.enable();
  }

  private focus(field: FieldName) {
    this.host.nativeElement.querySelector<HTMLInputElement>(`#${field}`)?.focus();
  }

  handleForcePasswordChange() {
    const eyeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const checkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

    const passwordField = (id: string, label: string, placeholder: string) => `
      <div>
        <label class="text-[11px] font-bold text-slate-700 pl-0.5">${label}</label>
        <div class="relative mt-1">
          <input id="${id}" type="password" class="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#668477]/25 focus:border-[#668477] transition-all text-sm text-slate-800" placeholder="${placeholder}">
          <button type="button" data-toggle-for="${id}" aria-label="Toggle ${label}" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 p-1">
            ${eyeSvg}
          </button>
        </div>
      </div>
    `;

    const requirementsHtml = PASSWORD_RULES.map(
      (rule) => `
        <li id="${rule.id}" class="flex items-center gap-2.5 text-xs text-slate-500 transition-colors">
          <span data-badge class="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center shrink-0 transition-colors"></span>
          <span>${rule.label}</span>
        </li>
      `
    ).join('');

    Swal.fire({
      title: 'Action Required: Update Password',
      text: 'You are using a default password. Please set a new private password to continue.',
      icon: 'warning',
      html: `
        <div class="space-y-4 py-3 text-left">
          ${passwordField('current-password', 'Current Password', 'Enter current password')}
          ${passwordField('new-password', 'New Password', 'Create a strong password')}
          ${passwordField('confirm-password', 'Confirm Password', 'Re-enter new password')}
          <div class="pt-1">
            <p class="text-xs font-semibold text-slate-700 mb-2">Password requirements</p>
            <ul class="space-y-1.5">${requirementsHtml}</ul>
          </div>
        </div>
      `,
      confirmButtonText: 'Update & Sign Out',
      confirmButtonColor: '#668477',
      allowOutsideClick: false,
      allowEscapeKey: false,
      showLoaderOnConfirm: true,
      didOpen: (popup) => {
        const newPassInput = popup.querySelector<HTMLInputElement>('#new-password');
        const updateChecklist = (value: string) => {
          for (const rule of PASSWORD_RULES) {
            const item = popup.querySelector<HTMLElement>(`#${rule.id}`);
            const badge = item?.querySelector<HTMLElement>('[data-badge]');
            if (!item || !badge) continue;
            const met = rule.test(value);
            item.classList.toggle('text-slate-800', met);
            item.classList.toggle('font-medium', met);
            item.classList.toggle('text-slate-500', !met);
            badge.classList.toggle('bg-[#668477]', met);
            badge.classList.toggle('border-[#668477]', met);
            badge.classList.toggle('border-slate-300', !met);
            badge.innerHTML = met ? checkSvg : '';
          }
        };

        newPassInput?.addEventListener('input', (e) => {
          updateChecklist((e.target as HTMLInputElement).value);
        });

        popup.querySelectorAll<HTMLButtonElement>('[data-toggle-for]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-toggle-for');
            const input = targetId ? popup.querySelector<HTMLInputElement>(`#${targetId}`) : null;
            if (input) {
              input.type = input.type === 'password' ? 'text' : 'password';
            }
          });
        });
      },
      preConfirm: () => {
        const currentPass = (document.getElementById('current-password') as HTMLInputElement).value;
        const newPass = (document.getElementById('new-password') as HTMLInputElement).value;
        const confirmPass = (document.getElementById('confirm-password') as HTMLInputElement).value;

        if (!currentPass) {
          Swal.showValidationMessage('Current password is required');
          return false;
        }
        if (!newPass) {
          Swal.showValidationMessage('New password is required');
          return false;
        }
        const failedRule = PASSWORD_RULES.find((rule) => !rule.test(newPass));
        if (failedRule) {
          Swal.showValidationMessage(`Password requirement not met: ${failedRule.label}`);
          return false;
        }
        if (newPass !== confirmPass) {
          Swal.showValidationMessage('Passwords do not match');
          return false;
        }
        if (currentPass === newPass) {
          Swal.showValidationMessage('New password cannot be the same as current');
          return false;
        }

        return { currentPassword: currentPass, newPassword: newPass };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const apiService = (this.authService as any).apiService;
        apiService.post('/auth/reset-password', { 
          current_password: result.value.currentPassword, 
          new_password: result.value.newPassword 
        }).subscribe({
          next: () => {
            Swal.fire({
              title: 'Successfully Updated',
              text: 'Your password has been changed. You will now be signed out.',
              icon: 'success',
              confirmButtonColor: '#668477'
            }).then(() => {
              this.authService.logout();
              window.location.href = '/login'; // Use direct href to ensure complete app reset
            });
          },
          error: (err: any) => {
            Swal.fire({
              title: 'Update Failed',
              text: err.error?.message || 'Incorrect current password or server error.',
              icon: 'error',
              confirmButtonColor: '#668477'
            }).then(() => {
              this.handleForcePasswordChange(); // Loop back until success
            });
          }
        });
      }
    });
  }
}
