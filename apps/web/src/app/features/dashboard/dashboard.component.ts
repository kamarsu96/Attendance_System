import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  currentUser: any;
  stats: any[] = [];
  recentActivity: any[] = [];
  newlyJoinedEmployees: any[] = [];
  birthdays: any[] = [];
  departmentCounts: any[] = [];
  attendanceTrend: any[] = [];
  loading = true;
  calendarDate = '';
  isClockedIn = false;
  clockInTime = '';
  userAttendance: any = null;

  constructor(
    private authService: AuthService,
    private apiService: ApiService
  ) { }

  ngOnInit(): void {
    this.currentUser = this.authService.currentUserValue;
    this.calendarDate = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;
    this.apiService.get('/dashboard/stats').subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const data = res.data;
          this.stats = data.stats || [];
          this.recentActivity = data.recentActivity || [];
          this.newlyJoinedEmployees = data.newlyJoined || [];
          this.birthdays = data.birthdays || [];
          this.departmentCounts = data.departmentCounts || [];
          this.attendanceTrend = data.attendanceTrend || [];
          
          // Safety defaults for charts
          if (!this.departmentCounts.length) {
            this.departmentCounts = [
              { name: 'General', count: 0 }
            ];
          }
          
          const colors = ['bg-indigo-600', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-rose-500'];
          this.departmentCounts = this.departmentCounts.map((d, i) => ({
            ...d,
            color: colors[i % colors.length]
          }));

          if (!this.attendanceTrend.length) {
            this.attendanceTrend = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => ({ day: d, present: 0, absent: 0 }));
          }

          this.userAttendance = data.userAttendance;
          
          if (this.userAttendance && this.userAttendance.employee_id) {
            this.isClockedIn = !!this.userAttendance.check_in && !this.userAttendance.check_out;
            if (this.userAttendance.check_in) {
              try {
                this.clockInTime = new Date(this.userAttendance.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              } catch(e) { this.clockInTime = '---'; }
            }
          }
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching dashboard stats', err);
        this.loading = false;
        // Fallback defaults to keep UI clickable
        if (!this.attendanceTrend.length) {
          this.attendanceTrend = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => ({ day: d, present: 0, absent: 0 }));
        }
      }
    });
  }

  // Removed loadWorkforceLists as it is now integrated into loadDashboardData

  async clockToggle() {
    if (!this.userAttendance || !this.userAttendance.employee_id) {
      const Swal = (await import('sweetalert2')).default;
      Swal.fire('Account Error', 'Your user account is not linked to an employee profile. Please contact HR.', 'error');
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => this.processAttendance(pos.coords.latitude, pos.coords.longitude),
        (err) => this.processAttendance(null, null)
      );
    } else {
      this.processAttendance(null, null);
    }
  }

  async processAttendance(lat: number | null, lng: number | null) {
    const Swal = (await import('sweetalert2')).default;
    const isClockingIn = !this.isClockedIn;
    const endpoint = isClockingIn ? '/attendance/checkin' : '/attendance/checkout';
    
    const payload = {
      employee_id: this.userAttendance.employee_id,
      branch_id: this.userAttendance.branch_id || 1, // Fallback to first branch
      lat: lat || 0,
      lng: lng || 0,
      location: 'Web Dashboard'
    };

    this.apiService.post(endpoint, payload).subscribe({
      next: (res) => {
        this.loadDashboardData();
        Swal.fire(
          isClockingIn ? 'Clocked In!' : 'Clocked Out!',
          isClockingIn ? `Marked present today.` : 'Thank you for your work today!',
          'success'
        );
      },
      error: (err) => {
        Swal.fire('Attendance Error', err.error.message || 'Failed to process attendance. Are you within the office radius?', 'error');
      }
    });
  }
}
