import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-employees',
  templateUrl: './employees.component.html',
  styleUrls: ['./employees.component.scss']
})
export class EmployeesComponent implements OnInit {
  employees: any[] = [];
  filteredEmployees: any[] = [];
  paginatedEmployees: any[] = [];
  loading = true;
  searchTerm = '';
  
  departments: any[] = [];
  designations: any[] = [];
  roles: any[] = [];
  
    // Tab/Filters
    selectedTab = 'Users List';
    selectedRole = 'All Roles';
    selectedDept = 'All Departments';
    selectedStatus = 'All Statuses';
    
    uniqueRoles: string[] = [];
  
    // Pagination states
    pageSize = 5;
    currentPage = 1;
    totalPages = 1;
  
    // UI state
    openMenuId: any = null;
  
    constructor(private apiService: ApiService, private router: Router) {
        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            this.openMenuId = null;
        });
    }
    
    toggleMenu(id: any, event: Event) {
        event.stopPropagation();
        this.openMenuId = this.openMenuId === id ? null : id;
    }

  ngOnInit() {
    this.loadEmployees();
    this.loadMetadata();
  }

  loadMetadata() {
    this.apiService.get('/departments').subscribe({
      next: (res) => { if (res && res.success) this.departments = res.data; }
    });
    this.apiService.get('/roles').subscribe({
      next: (res) => { if (res && res.success) this.roles = res.data; }
    });
    this.apiService.get('/designations').subscribe({
      next: (res) => { 
        if (res && res.success) {
          this.designations = res.data; 
          this.updateUniqueRoles();
        }
      }
    });
  }

  updateUniqueRoles() {
    const dbRoles = this.designations.map(d => d.designation_name);
    const empRoles = this.employees.map(emp => emp.role);
    this.uniqueRoles = [...new Set([...dbRoles, ...empRoles])].filter(Boolean).sort();
  }

  loadEmployees() {
    this.loading = true;
    this.apiService.get('/employees').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.employees = (res.data || []).map((emp: any) => ({
            ...emp,
            name: emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || 'Employee Name',
            dept: emp.dept || emp.department_name || 'Engineering',
            role: emp.role || emp.designation_name || 'Associate',
            initials: emp.initials || (emp.first_name && emp.last_name 
              ? (emp.first_name[0] + emp.last_name[0]).toUpperCase() 
              : (emp.first_name ? emp.first_name[0].toUpperCase() : 'EE')),
            status: emp.status ? (emp.status.charAt(0).toUpperCase() + emp.status.slice(1).toLowerCase()) : 'Active'
          }));
          
          // Generate dynamic unique roles from the actual loaded employees and designations
          this.updateUniqueRoles();
          
          this.applyFilter();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching employees', err);
        this.loading = false;
      }
    });
  }

  applyFilter() {
    this.filteredEmployees = this.employees.filter(emp => {
      const matchDept = this.selectedDept === 'All Departments' || emp.dept === this.selectedDept;
      const matchRole = this.selectedRole === 'All Roles' || emp.role === this.selectedRole;
      const matchStatus = this.selectedStatus === 'All Statuses' || emp.status === this.selectedStatus;
      
      const matchSearch = !this.searchTerm || 
        emp.name.toLowerCase().includes(this.searchTerm.toLowerCase()) || 
        (emp.employee_code && emp.employee_code.toLowerCase().includes(this.searchTerm.toLowerCase())) ||
        (emp.email && emp.email.toLowerCase().includes(this.searchTerm.toLowerCase())) ||
        (emp.role && emp.role.toLowerCase().includes(this.searchTerm.toLowerCase()));

      return matchDept && matchRole && matchStatus && matchSearch;
    });

    this.totalPages = Math.ceil(this.filteredEmployees.length / this.pageSize) || 1;
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
    this.paginate();
  }

  paginate() {
    const start = (this.currentPage - 1) * this.pageSize;
    this.paginatedEmployees = this.filteredEmployees.slice(start, start + this.pageSize);
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.paginate();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.paginate();
    }
  }

  exportToCSV() {
    const data = this.filteredEmployees.map(emp => ({
      'Employee Code': emp.employee_code || emp.id,
      'Name': emp.name,
      'Email': emp.email,
      'Role/Designation': emp.role,
      'Department': emp.dept,
      'Status': emp.status
    }));

    const csvContent = "data:text/csv;charset=utf-8," 
      + [Object.keys(data[0] || {}).join(',')].concat(data.map(row => Object.values(row).join(','))).join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Employees_List.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async addEmployee() {
    this.router.navigate(['/employees/create']);
  }

  async editEmployee(emp: any) {
    const numericId = typeof emp.id === 'string' && emp.id.startsWith('#EMP-') 
      ? parseInt(emp.id.replace('#EMP-', ''), 10) 
      : emp.id;
    this.router.navigate(['/employees/edit', numericId]);
  }

  async deleteEmployee(emp: any) {
    const Swal = (await import('sweetalert2')).default;
    const numericId = typeof emp.id === 'string' && emp.id.startsWith('#EMP-') 
      ? parseInt(emp.id.replace('#EMP-', ''), 10) 
      : emp.id;

    Swal.fire({
      title: '<div class="text-2xl font-black text-slate-800 tracking-tight">Delete User</div>',
      text: `Are you sure you want to delete ${emp.name}? This action is irreversible.`,
      icon: 'warning',
      customClass: {
        popup: 'rounded-3xl p-6 border border-slate-100 shadow-2xl bg-white/95 backdrop-blur-md',
        confirmButton: 'px-6 py-3 bg-red-600 text-white font-bold rounded-2xl shadow-lg shadow-red-500/30 hover:scale-[1.02] transition-all text-sm border-0',
        cancelButton: 'px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all text-sm ml-3 border-0'
      },
      buttonsStyling: false,
      showCancelButton: true,
      confirmButtonText: 'Delete'
    }).then((result) => {
      if (result.isConfirmed) {
        this.apiService.delete(`/employees/${numericId}`).subscribe({
          next: () => {
            Swal.fire('Deleted!', 'Employee removed successfully.', 'success');
            this.loadEmployees();
          },
          error: (err) => {
            Swal.fire('Error', err.error?.message || 'Failed to delete.', 'error');
          }
        });
      }
    });
  }

  async changeStatus(emp: any, status: string) {
    const Swal = (await import('sweetalert2')).default;
    const numericId = typeof emp.id === 'string' && emp.id.startsWith('#EMP-') 
      ? parseInt(emp.id.replace('#EMP-', ''), 10) 
      : emp.id;

    // Map frontend labels to DB ENUM values
    let dbStatus = status.toLowerCase();
    if (dbStatus === 'on leave') dbStatus = 'on-leave';
    if (dbStatus === 'inactive') dbStatus = 'terminated'; // Mapping inactive to terminated or similar if resigned isn't appropriate

    this.apiService.put(`/employees/${numericId}`, { status: dbStatus }).subscribe({
      next: () => {
        Swal.fire('Updated!', `Employee status changed to ${status}.`, 'success');
        this.loadEmployees();
      },
      error: (err) => {
        Swal.fire('Error', err.error?.message || 'Failed to update status.', 'error');
      }
    });
  }

  async manageSalary(emp: any) {
    const Swal = (await import('sweetalert2')).default;
    const numericId = typeof emp.id === 'string' && emp.id.startsWith('#EMP-') 
      ? parseInt(emp.id.replace('#EMP-', ''), 10) 
      : emp.id;
    
    this.apiService.get(`/employees/salary/${numericId}`).subscribe({
      next: async (res) => {
        const structure = res.data || { basic_salary: 0, overtime_rate_per_hour: 0, salary_type: 'monthly', currency: 'INR' };
        
        await Swal.fire({
          title: `<div class="text-2xl font-black text-slate-800 tracking-tight">Salary Setup: ${emp.name}</div>`,
          html: `
            <div class="text-left space-y-5 py-4">
              <div>
                <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Payment Basis</label>
                <div class="grid grid-cols-3 gap-2">
                  <button type="button" id="basis-monthly" class="basis-btn p-3 rounded-xl border-2 text-xs font-black transition-all flex flex-col items-center gap-1 ${structure.salary_type === 'monthly' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-100 text-slate-400 hover:border-slate-200'}">
                    <span class="material-symbols-outlined">calendar_month</span>
                    Monthly
                  </button>
                  <button type="button" id="basis-daily" class="basis-btn p-3 rounded-xl border-2 text-xs font-black transition-all flex flex-col items-center gap-1 ${structure.salary_type === 'daily' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-100 text-slate-400 hover:border-slate-200'}">
                    <span class="material-symbols-outlined">today</span>
                    Daily
                  </button>
                  <button type="button" id="basis-hourly" class="basis-btn p-3 rounded-xl border-2 text-xs font-black transition-all flex flex-col items-center gap-1 ${structure.salary_type === 'hourly' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-100 text-slate-400 hover:border-slate-200'}">
                    <span class="material-symbols-outlined">schedule</span>
                    Hourly
                  </button>
                </div>
                <input type="hidden" id="swal-type" value="${structure.salary_type}">
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label id="salary-label" class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">
                    ${structure.salary_type === 'monthly' ? 'Monthly Salary' : structure.salary_type === 'daily' ? 'Daily Wage' : 'Hourly Rate'}
                  </label>
                  <div class="relative">
                    <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input id="swal-basic" type="number" class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-3.5 text-sm font-black outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all" value="${structure.basic_salary}">
                  </div>
                </div>
                <div>
                  <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Overtime Rate (hr)</label>
                  <div class="relative">
                    <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input id="swal-ot" type="number" class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-3.5 text-sm font-black outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all" value="${structure.overtime_rate_per_hour}">
                  </div>
                </div>
              </div>

              <div>
                <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Currency</label>
                <select id="swal-currency" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all">
                  <option value="INR" ${structure.currency === 'INR' ? 'selected' : ''}>Indian Rupee (INR)</option>
                  <option value="USD" ${structure.currency === 'USD' ? 'selected' : ''}>US Dollar (USD)</option>
                </select>
              </div>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: 'Save Configuration',
          customClass: {
            confirmButton: 'bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-black shadow-lg shadow-indigo-500/30 w-full mb-2',
            cancelButton: 'bg-slate-100 text-slate-500 px-6 py-3.5 rounded-2xl font-bold w-full'
          },
          buttonsStyling: false,
          didOpen: () => {
            const btns = ['monthly', 'daily', 'hourly'];
            btns.forEach(b => {
              document.getElementById(`basis-${b}`)?.addEventListener('click', () => {
                // Update active state
                btns.forEach(x => {
                  const el = document.getElementById(`basis-${x}`);
                  if (el) {
                    el.classList.remove('border-indigo-600', 'bg-indigo-50', 'text-indigo-600');
                    el.classList.add('border-slate-100', 'text-slate-400');
                  }
                });
                const active = document.getElementById(`basis-${b}`);
                active?.classList.add('border-indigo-600', 'bg-indigo-50', 'text-indigo-600');
                active?.classList.remove('border-slate-100', 'text-slate-400');
                
                // Update hidden input
                (document.getElementById('swal-type') as HTMLInputElement).value = b;
                
                // Update label
                const label = document.getElementById('salary-label');
                if (label) {
                  label.innerText = b === 'monthly' ? 'Monthly Salary' : b === 'daily' ? 'Daily Wage' : 'Hourly Rate';
                }
              });
            });
          },
          preConfirm: () => {
            return {
              employee_id: numericId,
              basic_salary: (document.getElementById('swal-basic') as HTMLInputElement).value,
              overtime_rate_per_hour: (document.getElementById('swal-ot') as HTMLInputElement).value,
              salary_type: (document.getElementById('swal-type') as HTMLInputElement).value,
              currency: (document.getElementById('swal-currency') as HTMLSelectElement).value
            }
          }
        }).then((result) => {
          if (result.isConfirmed) {
            this.apiService.post('/payroll/salary-structure', result.value).subscribe({
              next: () => {
                Swal.fire({ icon: 'success', title: 'Saved!', text: 'Salary structure updated.', timer: 1500, showConfirmButton: false });
                this.loadEmployees();
              }
            });
          }
        });
      }
    });
  }
}
