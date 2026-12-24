import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit {
  activeTab = 'profile';
  activeSubTab = 'departments';
  loading = true;

  companyInfo: any = {};
  departments: any[] = [];
  designations: any[] = [];
  leaveTypes: any[] = [];
  roles: any[] = [];
  users: any[] = [];
  branches: any[] = [];
  employees: any[] = [];
  regional: any = {};
  security: any = {};
  
  selectedRoleId: any = null;
  selectedRolePermissions: any[] = [];
  availableScreens: string[] = ['Dashboard', 'Employees', 'Attendance', 'Leaves', 'Shifts', 'Payroll', 'Reports', 'Settings', 'Profile', 'Support'];


  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadSettings();
    this.loadDepartments();
    this.loadDesignations();
    this.loadBranches();
    this.loadLeaveTypes();
    this.loadRoles();
    this.loadUsers();
    this.loadEmployees();
  }

  loadEmployees() {
    this.apiService.get('/employees').subscribe({
      next: (res) => { if (res && res.success) this.employees = res.data; }
    });
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }

  setSubTab(tab: string) {
    this.activeSubTab = tab;
  }

  getEmployeesByDept(deptId: number) {
    return this.employees.filter(e => e.department_id === deptId);
  }

  roleHierarchy: any[] = [];
  buildRoleHierarchy() {
    const roleMap = new Map(this.roles.map(r => [r.id, { ...r, children: [] }]));
    const roots: any[] = [];

    roleMap.forEach(role => {
      if (role.parent_role_id && roleMap.has(role.parent_role_id)) {
        roleMap.get(role.parent_role_id).children.push(role);
      } else {
        roots.push(role);
      }
    });
    this.roleHierarchy = roots;
  }

  updateRoleParent(roleId: number, parentId: any) {
    const role = this.roles.find(r => r.id === roleId);
    if (!role) return;

    this.apiService.put(`/roles/${roleId}`, {
      role_name: role.role_name,
      parent_role_id: parentId === 'null' ? null : parseInt(parentId)
    }).subscribe({
      next: () => {
        this.loadRoles();
      }
    });
  }

  onLogoSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.companyInfo.logo_url = e.target.result; // For now, storing as base64 for preview and simple saving
      };
      reader.readAsDataURL(file);
    }
  }

  saveSettings() {
    this.loading = true;
    this.apiService.post('/settings', {
      name: this.companyInfo.name,
      website: this.companyInfo.website,
      email: this.companyInfo.email,
      logo_url: this.companyInfo.logo_url
    }).subscribe({
      next: (res: any) => {
        this.loading = false;
        import('sweetalert2').then(Swal => {
          Swal.default.fire('Success', 'Organization settings saved successfully', 'success');
        });
      },
      error: (err) => {
        this.loading = false;
        console.error('Error saving settings', err);
      }
    });
  }

  loadSettings() {
    this.loading = true;
    this.apiService.get('/settings').subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.companyInfo = res.data.companyInfo || {};
          this.regional = res.data.regional || {};
          this.security = res.data.security || {};
        } else {
          this.companyInfo = {};
          this.regional = {};
          this.security = {};
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching settings', err);
        this.loading = false;
      }
    });
  }

  loadDepartments() {
    this.apiService.get('/departments').subscribe({
      next: (res) => {
        if (res && res.success) this.departments = res.data;
      }
    });
  }

  loadDesignations() {
    this.apiService.get('/designations').subscribe({
      next: (res) => {
        if (res && res.success) this.designations = res.data;
      }
    });
  }

  async addDepartment() {
    const Swal = (await import('sweetalert2')).default;
    const { value: departmentName } = await Swal.fire({
      title: 'New Department',
      input: 'text',
      inputPlaceholder: 'Enter department name...',
      showCancelButton: true,
      confirmButtonColor: '#668477',
      inputValidator: (value) => !value ? 'Name is required!' : null
    });

    if (departmentName) {
      this.apiService.post('/departments', { department_name: departmentName }).subscribe({
        next: () => {
          Swal.fire('Added!', 'Department created successfully.', 'success');
          this.loadDepartments();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteDepartment(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545',
      cancelButtonColor: '#64748B',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/departments/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Department has been deleted.', 'success');
          this.loadDepartments();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }

  async addDesignation() {
    const Swal = (await import('sweetalert2')).default;
    const { value: name } = await Swal.fire({
      title: 'New Designation',
      input: 'text',
      inputPlaceholder: 'Enter designation name...',
      showCancelButton: true,
      confirmButtonColor: '#668477',
      inputValidator: (value) => !value ? 'Name is required!' : null
    });

    if (name) {
      this.apiService.post('/designations', { designation_name: name }).subscribe({
        next: () => {
          Swal.fire('Added!', 'Designation created successfully.', 'success');
          this.loadDesignations();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteDesignation(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545',
      cancelButtonColor: '#64748B',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/designations/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Designation has been deleted.', 'success');
          this.loadDesignations();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }

  loadBranches() {
    this.apiService.get('/branches').subscribe({
      next: (res) => {
        if (res && res.success) this.branches = res.data;
      }
    });
  }

  async addBranch() {
    const Swal = (await import('sweetalert2')).default;
    const { value: formValues } = await Swal.fire({
      title: 'New Branch',
      html:
        '<input id="branch-n" class="swal2-input" placeholder="Branch Name">' +
        '<input id="branch-a" class="swal2-input" placeholder="Address">' +
        '<input id="branch-r" type="number" class="swal2-input" placeholder="Radius (meters)">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#668477',
      preConfirm: () => {
        return [
          (document.getElementById('branch-n') as HTMLInputElement).value,
          (document.getElementById('branch-a') as HTMLInputElement).value,
          (document.getElementById('branch-r') as HTMLInputElement).value
        ];
      }
    });

    if (formValues && formValues[0]) {
      this.apiService.post('/branches', { 
        branch_name: formValues[0], 
        address: formValues[1], 
        radius_meters: parseInt(formValues[2]) || 100,
        latitude: 0,
        longitude: 0
      }).subscribe({
        next: () => {
          Swal.fire('Added!', 'Branch created successfully.', 'success');
          this.loadBranches();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteBranch(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/branches/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Branch deleted.', 'success');
          this.loadBranches();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }

  loadLeaveTypes() {
    this.apiService.get('/leave-types').subscribe({
      next: (res) => {
        if (res && res.success) this.leaveTypes = res.data;
      }
    });
  }

  async addLeaveType() {
    const Swal = (await import('sweetalert2')).default;
    const { value: formValues } = await Swal.fire({
      title: 'New Leave Type',
      html:
        '<input id="swal-input1" class="swal2-input" placeholder="Leave Name (e.g., Sick)">' +
        '<input id="swal-input2" type="number" class="swal2-input" placeholder="Total Allowed Days">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#668477',
      preConfirm: () => {
        return [
          (document.getElementById('swal-input1') as HTMLInputElement).value,
          (document.getElementById('swal-input2') as HTMLInputElement).value
        ];
      }
    });

    if (formValues && formValues[0] && formValues[1]) {
      this.apiService.post('/leave-types', { leave_name: formValues[0], total_allowed: parseInt(formValues[1]), is_paid: true }).subscribe({
        next: () => {
          Swal.fire('Added!', 'Leave type created successfully.', 'success');
          this.loadLeaveTypes();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteLeaveType(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "This will remove the leave type.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/leave-types/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Leave type deleted.', 'success');
          this.loadLeaveTypes();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }

  loadRoles() {
    this.apiService.get('/roles').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.roles = res.data;
          this.buildRoleHierarchy();
        }
      }
    });
  }

  async addRole() {
    const Swal = (await import('sweetalert2')).default;
    const { value: roleName } = await Swal.fire({
      title: 'New Role',
      input: 'text',
      inputPlaceholder: 'Enter role name...',
      showCancelButton: true,
      confirmButtonColor: '#668477',
      inputValidator: (value) => !value ? 'Role name is required!' : null
    });

    if (roleName) {
      this.apiService.post('/roles', { role_name: roleName }).subscribe({
        next: () => {
          Swal.fire('Added!', 'Role created successfully.', 'success');
          this.loadRoles();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteRole(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/roles/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Role deleted.', 'success');
          this.loadRoles();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }

  loadUsers() {
    this.apiService.get('/users').subscribe({
      next: (res) => {
        if (res && res.success) this.users = res.data;
      }
    });
  }

  async addUser() {
    const Swal = (await import('sweetalert2')).default;
    const { value: formValues } = await Swal.fire({
      title: 'New User Account',
      html:
        '<input id="swal-u1" class="swal2-input" placeholder="Username">' +
        '<input id="swal-u2" type="password" class="swal2-input" placeholder="Password">' +
        '<select id="swal-u3" class="swal2-input">' +
          this.roles.map(r => `<option value="${r.id}">${r.role_name}</option>`).join('') +
        '</select>',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#668477',
      preConfirm: () => {
        return [
          (document.getElementById('swal-u1') as HTMLInputElement).value,
          (document.getElementById('swal-u2') as HTMLInputElement).value,
          (document.getElementById('swal-u3') as HTMLSelectElement).value
        ];
      }
    });

    if (formValues && formValues[0] && formValues[1] && formValues[2]) {
      this.apiService.post('/users', { username: formValues[0], password: formValues[1], role_id: parseInt(formValues[2]) }).subscribe({
        next: () => {
          Swal.fire('Added!', 'User account created successfully.', 'success');
          this.loadUsers();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to create', 'error')
      });
    }
  }

  async deleteUser(id: number) {
    const Swal = (await import('sweetalert2')).default;
    const result = await Swal.fire({
      title: 'Are you sure?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC4545'
    });

    if (result.isConfirmed) {
      this.apiService.delete(`/users/${id}`).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'User deleted.', 'success');
          this.loadUsers();
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Failed to delete', 'error')
      });
    }
  }
  onRoleChange(roleId: any) {
    this.selectedRoleId = roleId;
    if (roleId) {
      this.apiService.get(`/permissions/${roleId}`).subscribe({
        next: (res) => {
          if (res && res.success) {
            this.selectedRolePermissions = res.data;
          }
        },
        error: (err) => {
          console.error('Error fetching role permissions', err);
          this.selectedRolePermissions = [];
        }
      });
    } else {
      this.selectedRolePermissions = [];
    }
  }

  isScreenChecked(screen: string): boolean {
    const p = this.selectedRolePermissions.find(x => x.screen_name === screen);
    return p ? !!p.can_view : false;
  }

  async togglePermission(screen: string, event: any) {
    const checked = event.target.checked;
    if (!this.selectedRoleId) return;
    
    this.apiService.post(`/permissions/${this.selectedRoleId}`, {
      screen_name: screen,
      can_view: checked,
      can_create: checked,
      can_update: checked,
      can_delete: checked
    }).subscribe({
      next: () => {
        // Refresh local array
        const p = this.selectedRolePermissions.find(x => x.screen_name === screen);
        if (p) {
          p.can_view = checked;
        } else {
          this.selectedRolePermissions.push({ screen_name: screen, can_view: checked });
        }
      }
    });
  }
}
