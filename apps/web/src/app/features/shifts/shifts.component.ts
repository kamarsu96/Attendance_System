import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-shifts',
  templateUrl: './shifts.component.html',
  styleUrls: ['./shifts.component.scss']
})
export class ShiftsComponent implements OnInit {
  shifts: any[] = [];
  stats: any[] = [];
  loading:boolean = true;

  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalRecords = 0;
  paginatedRecords: any[] = [];
  totalPages = 1;

  searchTerm = '';
  viewMode = 'list';
  filteredShifts: any[] = [];

  selectedDept = 'All Departments';
  selectedType = 'All Types';
  selectedStatus = 'All Statuses';
  
  departments: any[] = [];
  uniqueTypes: string[] = [];
  showFilters = false;

  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadShifts();
    this.loadMetadata();
  }

  loadMetadata() {
    this.apiService.get('/departments').subscribe({
      next: (res) => { if (res && res.success) this.departments = res.data; }
    });
  }

  loadShifts() {
    this.loading = true;
    this.apiService.get('/shifts').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.shifts = res.data.shifts || [];
          this.stats = res.data.stats || [];
          
          // Dynamically get unique types
          const types = this.shifts.map(s => s.type);
          this.uniqueTypes = [...new Set(types)].sort();

          this.applyFilter();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching shifts', err);
        this.loading = false;
      }
    });
  }

  applyFilter() {
    this.filteredShifts = this.shifts.filter(s => {
      const matchSearch = !this.searchTerm || 
        s.name.toLowerCase().includes(this.searchTerm.toLowerCase()) || 
        s.id.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        s.dept.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        s.type.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchDept = this.selectedDept === 'All Departments' || s.dept === this.selectedDept;
      const matchType = this.selectedType === 'All Types' || s.type === this.selectedType;
      const matchStatus = this.selectedStatus === 'All Statuses' || s.status === this.selectedStatus;

      return matchSearch && matchDept && matchType && matchStatus;
    });
    this.currentPage = 1;
    this.applyPagination();
  }

  applyPagination() {
    this.totalRecords = this.filteredShifts.length;
    this.totalPages = Math.ceil(this.totalRecords / this.pageSize) || 1;
    
    const start = (this.currentPage - 1) * this.pageSize;
    this.paginatedRecords = this.filteredShifts.slice(start, start + this.pageSize);
  }

  exportToCSV() {
    const data = this.filteredShifts.map(s => ({
      'Employee ID': s.id,
      'Employee Name': s.name,
      'Department': s.dept,
      'Assigned Shift': s.type,
      'Timing': s.timing,
      'Status': s.status
    }));

    const csvContent = "data:text/csv;charset=utf-8," 
      + [Object.keys(data[0] || {}).join(',')].concat(data.map(row => Object.values(row).join(','))).join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Shift_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async editShiftAssignment(shift: any) {
    if (!shift.assignment_id) {
      // If not assigned, open the assign modal
      return this.openAssignShiftModal();
    }

    const Swal = (await import('sweetalert2')).default;
    const [shiftsRes]: any = await Promise.all([
      this.apiService.get('/shifts/list').toPromise()
    ]);

    if (!shiftsRes?.success) {
      Swal.fire('Error', 'Failed to load shifts', 'error');
      return;
    }

    const shiftOptions = shiftsRes.data.map((s: any) => `<option value="${s.id}">${s.shift_name} (${s.start_time.substring(0, 5)})</option>`).join('');

    Swal.fire({
      title: '<div class="text-2xl font-black text-slate-800 tracking-tight">Edit Assignment</div>',
      html: `
        <div class="text-left space-y-4 py-4">
          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Employee</label>
            <input type="text" class="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-500 cursor-not-allowed" value="${shift.name}" disabled>
          </div>
          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Select Shift</label>
            <select id="edit-shift-id" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all">
              ${shiftOptions}
            </select>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Update Shift',
      cancelButtonText: 'Cancel',
      preConfirm: () => {
        return {
          employee_id: shift.employee_id,
          shift_id: (document.getElementById('edit-shift-id') as HTMLSelectElement).value,
          start_date: new Date().toISOString().split('T')[0] // Default to today for simplicity or keep existing
        };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        // We delete the old assignment and create a new one, or update if we had an update endpoint
        // For simplicity, let's just delete and re-assign
        this.apiService.delete(`/shifts/assign/${shift.assignment_id}`).subscribe(() => {
          this.apiService.post('/shifts/assign', result.value).subscribe(() => {
            Swal.fire('Updated!', 'Shift assignment updated successfully.', 'success');
            this.loadShifts();
          });
        });
      }
    });
  }

  async deleteShiftAssignment(shift: any) {
    if (!shift.assignment_id) return;

    const Swal = (await import('sweetalert2')).default;
    Swal.fire({
      title: '<div class="text-2xl font-black text-slate-800 tracking-tight">Unassign Shift</div>',
      text: `Are you sure you want to remove the shift for ${shift.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Unassign',
      cancelButtonText: 'Cancel',
      customClass: {
        confirmButton: 'bg-red-600 text-white px-6 py-2 rounded-lg font-bold',
        cancelButton: 'bg-slate-100 text-slate-600 px-6 py-2 rounded-lg font-bold'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.apiService.delete(`/shifts/assign/${shift.assignment_id}`).subscribe({
          next: () => {
            Swal.fire('Removed!', 'Employee unassigned from shift.', 'success');
            this.loadShifts();
          },
          error: (err) => {
            Swal.fire('Error', err.error?.message || 'Failed to unassign shift.', 'error');
          }
        });
      }
    });
  }

  setPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.applyPagination();
  }

  getPages(): number[] {
    const pages = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  async openCreateShiftModal() {
    const Swal = (await import('sweetalert2')).default;
    const { value: formValues } = await Swal.fire({
      title: 'Create New Shift',
      customClass: {
        popup: 'rounded-3xl border-none shadow-2xl p-0 overflow-hidden',
        title: 'text-2xl font-black pt-8 pb-2 text-slate-900',
        confirmButton: 'bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/25 mb-8',
        cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-3 rounded-xl font-bold text-sm mb-8'
      },
      buttonsStyling: false,
      html: `
        <div class="px-8 py-4 text-left space-y-4">
          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Shift Name</label>
            <input id="shift-name" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all" placeholder="e.g. Morning Shift">
          </div>
          
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Start Time</label>
              <input id="start-time" type="time" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all">
            </div>
            <div>
              <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">End Time</label>
              <input id="end-time" type="time" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all">
            </div>
          </div>

          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Grace Minutes</label>
            <input id="grace-minutes" type="number" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all" value="15">
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Create Shift',
      cancelButtonText: 'Discard',
      preConfirm: () => {
        const name = (document.getElementById('shift-name') as HTMLInputElement).value;
        const start = (document.getElementById('start-time') as HTMLInputElement).value;
        const end = (document.getElementById('end-time') as HTMLInputElement).value;
        const grace = (document.getElementById('grace-minutes') as HTMLInputElement).value;

        if (!name || !start || !end) {
          Swal.showValidationMessage('Please fill all required fields');
          return false;
        }
        return { shift_name: name, start_time: start, end_time: end, grace_minutes: grace };
      }
    });

    if (formValues) {
      this.apiService.post('/shifts', formValues).subscribe({
        next: () => {
          Swal.fire({
            title: 'Created!',
            text: 'New shift has been defined.',
            icon: 'success',
            customClass: { popup: 'rounded-2xl' }
          });
          this.loadShifts();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create shift', 'error')
      });
    }
  }

  async openAssignShiftModal() {
    const Swal = (await import('sweetalert2')).default;
    
    const [shiftsRes, empsRes]: any = await Promise.all([
      this.apiService.get('/shifts/list').toPromise(),
      this.apiService.get('/employees').toPromise()
    ]);

    if (!shiftsRes?.success || !empsRes?.success) {
      Swal.fire('Error', 'Failed to load metadata', 'error');
      return;
    }

    const shiftOptions = shiftsRes.data.map((s: any) => `<option value="${s.id}">${s.shift_name} (${s.start_time.substring(0, 5)})</option>`).join('');
    const empOptions = empsRes.data.map((e: any) => `<option value="${e.id.replace('#EMP-', '')}">${e.name}</option>`).join('');

    const { value: formValues } = await Swal.fire({
      title: 'Assign Shift',
      customClass: {
        popup: 'rounded-3xl border-none shadow-2xl p-0 overflow-hidden',
        title: 'text-2xl font-black pt-8 pb-2 text-slate-900',
        confirmButton: 'bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/25 mb-8',
        cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-3 rounded-xl font-bold text-sm mb-8'
      },
      buttonsStyling: false,
      html: `
        <div class="px-8 py-4 text-left space-y-4">
          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Select Employee</label>
            <select id="emp-id" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer">
              ${empOptions}
            </select>
          </div>
          
          <div>
            <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Select Shift</label>
            <select id="shift-id" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer">
              ${shiftOptions}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Effective From</label>
              <input id="start-date" type="date" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all" value="${new Date().toISOString().split('T')[0]}">
            </div>
            <div>
              <label class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">Effective To (Optional)</label>
              <input id="end-date" type="date" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-4 focus:ring-primary/10 transition-all">
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Assign Shift',
      cancelButtonText: 'Cancel',
      preConfirm: () => {
        const endDateVal = (document.getElementById('end-date') as HTMLInputElement).value;
        return {
          employee_id: (document.getElementById('emp-id') as HTMLSelectElement).value,
          shift_id: (document.getElementById('shift-id') as HTMLSelectElement).value,
          start_date: (document.getElementById('start-date') as HTMLInputElement).value,
          end_date: endDateVal && endDateVal.trim() !== '' ? endDateVal : null
        };
      }
    });

    if (formValues) {
      this.apiService.post('/shifts/assign', formValues).subscribe({
        next: () => {
          Swal.fire({
            title: 'Assigned!',
            text: 'Employee roster has been updated.',
            icon: 'success',
            customClass: { popup: 'rounded-2xl' }
          });
          this.loadShifts();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to assign shift', 'error')
      });
    }
  }
}
