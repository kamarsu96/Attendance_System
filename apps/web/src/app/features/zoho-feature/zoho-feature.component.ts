import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-zoho-feature',
  template: `
    <div class="w-full animate-[fade-in_0.4s_ease-out]">
      <!-- Title Header Card -->
      <div class="bg-white/60 backdrop-blur-xl border border-white/40 shadow-xl shadow-slate-200/50 rounded-3xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h2 class="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">{{ title }}</h2>
          <p class="text-slate-500 font-medium mt-1 text-sm">{{ subtitle }}</p>
        </div>
        <div class="flex gap-3">
          <button (click)="createAction()" class="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all hover:shadow-xl hover:shadow-indigo-500/40 hover:-translate-y-0.5 border border-white/20 active:translate-y-0">
            <span class="material-symbols-outlined text-xl">add</span>
            {{ actionLabel }}
          </button>
        </div>
      </div>

      <!-- Quick Metrics Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div *ngFor="let stat of stats" class="bg-white/70 backdrop-blur-xl border border-white rounded-3xl p-6 shadow-xl shadow-slate-200/40 relative overflow-hidden flex flex-col justify-between">
          <div class="flex items-center justify-between mb-4">
            <div class="w-12 h-12 rounded-2xl flex items-center justify-center bg-indigo-50 text-indigo-600 border border-indigo-100/50">
              <span class="material-symbols-outlined text-2xl">{{ stat.icon }}</span>
            </div>
            <span *ngIf="stat.trend" class="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100/50">{{ stat.trend }}</span>
          </div>
          <p class="text-xs font-black uppercase tracking-widest text-slate-400 mb-1 pl-1">{{ stat.label }}</p>
          <p class="text-2xl font-black text-slate-900 tracking-tight pl-1">{{ stat.value }}</p>
        </div>
      </div>

      <!-- Module Records/Lists Container -->
      <div class="bg-white/70 backdrop-blur-xl border border-white rounded-3xl p-8 shadow-xl shadow-slate-200/40">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <h3 class="text-xl font-black text-slate-800 tracking-tight">Enterprise Record Registry</h3>
          <div class="flex gap-2">
            <span class="text-xs font-bold bg-slate-100 text-slate-500 px-3 py-1.5 rounded-xl border border-slate-200/50">Dynamic Records ({{ records.length }})</span>
          </div>
        </div>

        <div class="overflow-x-auto border border-slate-100 rounded-2xl bg-white/40">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50/50 text-slate-400 uppercase text-[10px] font-black tracking-widest border-b border-slate-100">
                <th *ngFor="let h of headers" class="px-6 py-4">{{ h }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let rec of records" class="hover:bg-slate-50/30 transition-colors">
                <td *ngFor="let key of keys" class="px-6 py-4 text-sm font-bold text-slate-700">
                  <span *ngIf="key === 'status'" class="inline-flex items-center px-3 py-1 rounded-xl text-xs font-black border"
                    [ngClass]="{
                      'bg-emerald-50 text-emerald-700 border-emerald-100': rec[key] === 'Approved' || rec[key] === 'Exceeding' || rec[key] === 'Active',
                      'bg-indigo-50 text-indigo-700 border-indigo-100': rec[key] === 'Pending' || rec[key] === 'Scheduled' || rec[key] === 'In Progress'
                    }">
                    {{ rec[key] }}
                  </span>
                  <span *ngIf="key !== 'status'">{{ rec[key] }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class ZohoFeatureComponent implements OnInit {
  title = '';
  subtitle = '';
  actionLabel = '';
  stats: any[] = [];
  headers: string[] = [];
  keys: string[] = [];
  records: any[] = [];

  constructor(private router: Router) {}

  ngOnInit() {
    this.loadActiveModule();
  }

  loadActiveModule() {
    const url = this.router.url;
    if (url.includes('timesheets')) {
      this.title = 'Timesheets Processing';
      this.subtitle = 'Manage workforce time records, allocations, and approval statuses';
      this.actionLabel = 'Log Time Record';
      this.stats = [
        { label: 'Logged Hours', value: '182.5 hrs', icon: 'timer', trend: '+14%' },
        { label: 'Awaiting Approvals', value: '12', icon: 'pending_actions', trend: 'Low' },
        { label: 'Active Projects', value: '8', icon: 'assignment_turned_in', trend: '+2' },
        { label: 'Utilized Rate', value: '94%', icon: 'analytics', trend: 'Peak' }
      ];
      this.headers = ['Record ID', 'Employee Name', 'Hours Logged', 'Project Allocations', 'Status'];
      this.keys = ['id', 'name', 'hours', 'project', 'status'];
      this.records = [
        { id: '#TS-1001', name: 'John Doe', hours: '40 hrs', project: 'Project Apollo', status: 'Approved' },
        { id: '#TS-1002', name: 'Jane Smith', hours: '38.5 hrs', project: 'Zoho People Sync', status: 'Pending' }
      ];
    } else if (url.includes('performance')) {
      this.title = 'Performance & Goals';
      this.subtitle = 'Manage performance appraisals, reviews, and continuous goals';
      this.actionLabel = 'Create Goal';
      this.stats = [
        { label: 'Current Performance Rate', value: '4.8 / 5', icon: 'trending_up', trend: '+0.4' },
        { label: 'Appraisal Cycle', value: 'Q2 2026', icon: 'date_range', trend: 'Active' },
        { label: 'Total Goals Set', value: '24', icon: 'track_changes', trend: '+5' },
        { label: 'Feedback Completed', value: '86%', icon: 'reviews', trend: 'High' }
      ];
      this.headers = ['Goal ID', 'Subject Area', 'Assigned To', 'Target Date', 'Status'];
      this.keys = ['id', 'subject', 'name', 'date', 'status'];
      this.records = [
        { id: '#GOAL-01', subject: 'Product Engineering Expansion', name: 'John Doe', date: 'May 31, 2026', status: 'Approved' },
        { id: '#GOAL-02', subject: 'SEO Strategy Revamp', name: 'Jane Smith', date: 'June 15, 2026', status: 'In Progress' }
      ];
    } else if (url.includes('learning')) {
      this.title = 'Learning & Upskilling';
      this.subtitle = 'Assign corporate learning pathways, view courses, and track certifications';
      this.actionLabel = 'Enroll Course';
      this.stats = [
        { label: 'Enrolled Trainees', value: '42', icon: 'school', trend: '+12%' },
        { label: 'In-Progress Modules', value: '8', icon: 'menu_book', trend: 'Normal' },
        { label: 'Certified Staff', value: '18', icon: 'card_membership', trend: '+2' },
        { label: 'Pass Rate', value: '98%', icon: 'workspace_premium', trend: 'Exceeding' }
      ];
      this.headers = ['Course ID', 'Course Name', 'Trainee', 'Progress Rate', 'Status'];
      this.keys = ['id', 'course', 'name', 'progress', 'status'];
      this.records = [
        { id: '#EDU-01', course: 'Advanced Enterprise Angular', name: 'John Doe', progress: '100%', status: 'Approved' },
        { id: '#EDU-02', course: 'Multi-Role Workforce HR Architecture', name: 'Jane Smith', progress: '42%', status: 'In Progress' }
      ];
    } else if (url.includes('cases')) {
      this.title = 'HR Case Management';
      this.subtitle = 'Review, document, and resolve individual workforce cases & queries';
      this.actionLabel = 'Log Query / Ticket';
      this.stats = [
        { label: 'Open Query Tickets', value: '3', icon: 'support_agent', trend: '-2' },
        { label: 'Resolved Tickets', value: '42', icon: 'check_circle', trend: '+8%' },
        { label: 'Response Time', value: '2.4 hrs', icon: 'speed', trend: 'Excellent' },
        { label: 'Employee Satisfaction', value: '96%', icon: 'sentiment_very_satisfied', trend: 'Peak' }
      ];
      this.headers = ['Case ID', 'Query Topic', 'Submitted By', 'Escalated Level', 'Status'];
      this.keys = ['id', 'topic', 'name', 'level', 'status'];
      this.records = [
        { id: '#CASE-12', topic: 'Medical Benefits Adjustment', name: 'John Doe', level: 'Low Tier', status: 'Approved' },
        { id: '#CASE-13', topic: 'Direct Deposit Payroll Validation', name: 'Jane Smith', level: 'High Tier', status: 'Pending' }
      ];
    }
  }

  createAction() {
    import('sweetalert2').then(Swal => {
      Swal.default.fire({
        icon: 'success',
        title: `${this.actionLabel} Initialized`,
        text: 'Action process initialized successfully.',
        confirmButtonColor: '#5200cc'
      });
    });
  }
}
