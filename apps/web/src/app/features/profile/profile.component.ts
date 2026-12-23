import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: []
})
export class ProfileComponent implements OnInit {
  user: any = {
    username: '',
    role_name: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    marital_status: '',
    blood_group: '',
    qualification: '',
    profile_picture_url: ''
  };

  passwords: any = {
    new_password: '',
    confirm_password: ''
  };

  loading = false;

  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadProfile();
  }

  loadProfile() {
    this.apiService.get('/auth/me').subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.user = { 
            ...this.user, 
            ...res.data,
            // Ensure lists exist
            documents: res.data.documents || []
          };
          if (this.user.dob) {
            this.user.dob = this.user.dob.split('T')[0];
          }
          if (this.user.joining_date) {
            this.user.joining_date = this.user.joining_date.split('T')[0];
          }
        }
      },
      error: (err) => console.error('Error fetching profile', err)
    });
  }

  onFileChange(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.user.profile_picture_url = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    this.loading = true;
    this.apiService.put('/auth/profile/update', this.user).subscribe({
      next: (res) => {
        this.loading = false;
        if (res && res.success) {
          Swal.fire('Success', 'Profile updated successfully!', 'success');
          this.loadProfile();
        } else {
          Swal.fire('Error', res.message || 'Failed to update profile.', 'error');
        }
      },
      error: (err) => {
        this.loading = false;
        Swal.fire('Error', err.error?.message || 'Server error occurred.', 'error');
      }
    });
  }

  resetPassword() {
    if (!this.passwords.new_password) {
      Swal.fire('Error', 'New password is required.', 'error');
      return;
    }
    if (this.passwords.new_password !== this.passwords.confirm_password) {
      Swal.fire('Error', 'New password and confirm password do not match.', 'error');
      return;
    }

    this.apiService.post('/auth/reset-password', { new_password: this.passwords.new_password }).subscribe({
      next: (res) => {
        if (res && res.success) {
          Swal.fire('Success', 'Password updated successfully!', 'success');
          this.passwords.new_password = '';
          this.passwords.confirm_password = '';
        } else {
          Swal.fire('Error', res.message || 'Failed to reset password.', 'error');
        }
      },
      error: (err) => {
        Swal.fire('Error', err.error?.message || 'Server error occurred.', 'error');
      }
    });
  }
}
