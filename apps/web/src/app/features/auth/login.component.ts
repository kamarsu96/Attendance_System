import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  returnUrl!: string;
  showPassword = false;

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/']);
    }
  }

  ngOnInit() {
    this.loginForm = this.formBuilder.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });

    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  onSubmit() {
    if (this.loginForm.invalid) return;

    this.loading = true;
    const { username, password } = this.loginForm.value;

    this.authService.login(username, password).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.user && res.user.must_change_password) {
          this.handleForcePasswordChange();
        } else {
          this.router.navigate([this.returnUrl]);
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Login Error:', err);
        Swal.fire({
          icon: 'error',
          title: 'Login Failed',
          text: err.error?.message || 'Invalid username or password',
          confirmButtonColor: '#4f46e5'
        });
      }
    });
  }

  handleForcePasswordChange() {
    Swal.fire({
      title: 'Action Required: Update Password',
      text: 'You are using a default password. Please set a new private password to continue.',
      icon: 'warning',
      html: `
        <div class="space-y-4 py-4 text-left">
          <div>
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-1">Current Password</label>
            <input id="current-password" type="password" class="w-full mt-1 px-5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all font-bold text-sm" placeholder="Enter current password">
          </div>
          <div>
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-1">New Password</label>
            <input id="new-password" type="password" class="w-full mt-1 px-5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all font-bold text-sm" placeholder="Minimum 6 characters">
          </div>
          <div>
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-1">Confirm New Password</label>
            <input id="confirm-password" type="password" class="w-full mt-1 px-5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all font-bold text-sm" placeholder="Re-enter new password">
          </div>
        </div>
      `,
      confirmButtonText: 'Update & Sign Out',
      confirmButtonColor: '#4f46e5',
      allowOutsideClick: false,
      allowEscapeKey: false,
      showLoaderOnConfirm: true,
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
        if (newPass.length < 6) {
          Swal.showValidationMessage('New password must be at least 6 characters');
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
              confirmButtonColor: '#4f46e5'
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
              confirmButtonColor: '#4f46e5'
            }).then(() => {
              this.handleForcePasswordChange(); // Loop back until success
            });
          }
        });
      }
    });
  }
}
