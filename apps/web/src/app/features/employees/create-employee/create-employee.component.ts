import { Component, OnInit, HostListener } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Router, ActivatedRoute } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-create-employee',
  templateUrl: './create-employee.component.html',
  styleUrls: ['./create-employee.component.scss']
})
export class CreateEmployeeComponent implements OnInit {
  departments: any[] = [];
  designations: any[] = [];
  branches: any[] = [];
  contractors: any[] = [];
  managers: any[] = [];
  genders: any[] = [];
  maritalStatuses: any[] = [];
  employmentTypes: any[] = [];
  isEditMode = false;
  employeeId: number | null = null;
  
  employee: any = {
    first_name: '',
    last_name: '',
    employee_code: '',
    email: '',
    phone: '',
    department_id: '',
    designation_id: '',
    branch_id: '',
    contractor_id: '',
    employment_type: 'full-time',
    joining_date: '',
    qualification: '',
    dob: '',
    gender: '',
    marital_status: '',
    blood_group: '',
    nationality: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    country: '',
    reporting_manager_id: '',
    work_location: 'Remote',
    emergency_contact_name: '',
    emergency_contact_relation: '',
    emergency_contact_phone: '',
    emergency_contact_email: '',
    secondary_contact_name: '',
    secondary_contact_relation: '',
    secondary_contact_phone: '',
    secondary_contact_email: '',
    bank_name: '',
    account_number: '',
    routing_number: '',
    pan_number: '',
    payment_method: 'Direct Deposit',
    tax_status: 'Single'
  };

  loading = false;
  errors: any = {};
  uploadedFiles: any[] = [];
  activeSection = 'personal';
  profilePicPreview: string | null = null;

  // Custom UI State
  openDropdown: string | null = null;
  calendarData: any = {
    isOpen: false,
    targetField: '',
    currentDate: new Date(),
    days: [] as any[]
  };

  constructor(
    private apiService: ApiService,
    public router: Router,
    private route: ActivatedRoute
  ) {}

  handleProfilePic(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.profilePicPreview = e.target.result;
      };
      reader.readAsDataURL(file);
      
      // Optionally store the file object for upload
      this.employee.profile_pic_file = file;
    }
  }

  @HostListener('window:scroll', ['$event'])
  onScroll() {
    const sections = ['personal', 'job', 'payroll', 'documents'];
    const triggerPoint = 250; // Pixels from top to trigger section change

    for (const section of sections) {
      const element = document.getElementById(section);
      if (element) {
        const rect = element.getBoundingClientRect();
        
        // If the top of the section is within the trigger range
        if (rect.top <= triggerPoint && rect.bottom >= triggerPoint) {
          this.activeSection = section;
          break;
        }
      }
    }
  }

  get completionPercentage(): number {
    const fieldsToTrack = [
      'first_name', 'last_name', 'dob', 'gender', 'phone', 
      'address', 'city', 'country', 'employee_code', 'email', 
      'department_id', 'designation_id', 'joining_date',
      'pan_number', 'bank_name', 'account_number'
    ];
    
    const filledCount = fieldsToTrack.filter(field => !!this.employee[field]).length;
    // Add documents if any
    const docWeight = this.uploadedFiles.length > 0 ? 1 : 0;
    
    return Math.round(((filledCount + docWeight) / (fieldsToTrack.length + 1)) * 100);
  }

  ngOnInit() {
    this.loadDropdowns();
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.isEditMode = true;
        this.employeeId = parseInt(id, 10);
        this.loadEmployeeDetails(this.employeeId);
      }
    });
  }

  handleFileUpload(event: any) {
    const files = event.target.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // In a real app, you would upload to a server here.
        // For now, we simulate adding to the local state.
        this.uploadedFiles.push({
          name: file.name,
          size: file.size,
          type: file.type,
          file: file // Reference to the actual file object
        });
      }
      
      Swal.fire({
        title: 'Files Uploaded',
        text: `${files.length} document(s) added to the onboarding profile.`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }
  }

  removeFile(index: number) {
    this.uploadedFiles.splice(index, 1);
  }

  scrollToSection(id: string) {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      
      // Update active section immediately on click
      this.activeSection = id;
    }
  }

  loadDropdowns() {
    this.apiService.get('/departments').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.departments = res.data || [];
        }
      },
      error: (err) => console.error('Error fetching departments', err)
    });

    this.apiService.get('/designations').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.designations = res.data || [];
        }
      },
      error: (err) => console.error('Error fetching designations', err)
    });

    this.apiService.get('/branches').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.branches = res.data || [];
        }
      },
      error: (err) => console.error('Error fetching branches', err)
    });

    this.apiService.get('/contractors').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.contractors = res.data || [];
        }
      },
      error: (err) => console.error('Error fetching contractors', err)
    });

    // Fetch potential reporting managers (all active employees)
    this.apiService.get('/employees').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.managers = res.data || [];
        }
      },
      error: (err) => console.error('Error fetching managers', err)
    });

    this.apiService.get('/metadata').subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.genders = res.data.genders || [];
          this.maritalStatuses = res.data.maritalStatuses || [];
          this.employmentTypes = res.data.employmentTypes || [];
        }
      },
      error: (err) => console.error('Error fetching metadata', err)
    });
  }

  // --- Custom Dropdown Handlers ---
  toggleDropdown(id: string, event?: Event) {
    if (event) event.stopPropagation();
    this.openDropdown = this.openDropdown === id ? null : id;
  }

  selectOption(field: string, value: any) {
    this.employee[field] = value;
    this.openDropdown = null;
  }

  getDisplayValue(field: string, list: any[], labelKey: string = 'label', valueKey: string = 'value'): string {
    const val = this.employee[field];
    if (!val) return '-- Select --';
    const item = list.find(i => i[valueKey] == val);
    return item ? item[labelKey] : '-- Select --';
  }

  // --- Custom Calendar Handlers ---
  toggleCalendar(field: string, event: Event) {
    event.stopPropagation();
    if (this.calendarData.isOpen && this.calendarData.targetField === field) {
      this.calendarData.isOpen = false;
    } else {
      this.calendarData.targetField = field;
      this.calendarData.isOpen = true;
      // Initialize with field value if exists
      const val = this.employee[field];
      this.calendarData.currentDate = val ? new Date(val) : new Date();
      this.generateCalendar();
    }
  }

  generateCalendar() {
    const year = this.calendarData.currentDate.getFullYear();
    const month = this.calendarData.currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    // Padding for first week
    for (let i = 0; i < firstDay; i++) {
      days.push({ day: null });
    }
    // Days of month
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push({
        day: i,
        date: d,
        isSelected: this.isSameDay(d, new Date(this.employee[this.calendarData.targetField]))
      });
    }
    this.calendarData.days = days;
  }

  changeMonth(delta: number, event: Event) {
    event.stopPropagation();
    const d = this.calendarData.currentDate;
    this.calendarData.currentDate = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    this.generateCalendar();
  }

  selectDate(date: Date, event: Event) {
    event.stopPropagation();
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - (offset * 60 * 1000));
    this.employee[this.calendarData.targetField] = localDate.toISOString().split('T')[0];
    this.calendarData.isOpen = false;
  }

  isSameDay(d1: Date, d2: Date): boolean {
    if (!d1 || !d2 || isNaN(d1.getTime()) || isNaN(d2.getTime())) return false;
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }

  @HostListener('document:click')
  closePopovers() {
    this.openDropdown = null;
    this.calendarData.isOpen = false;
  }

  loadEmployeeDetails(id: number) {
    this.apiService.get(`/employees/${id}`).subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const emp = res.data;
          // Format joining date to YYYY-MM-DD
          let joining_date = emp.joining_date || '';
          if (joining_date.includes('T')) {
            joining_date = joining_date.split('T')[0];
          }
          let dob = emp.dob || '';
          if (dob.includes('T')) {
            dob = dob.split('T')[0];
          }

          this.employee = {
            ...emp,
            joining_date,
            dob,
            employment_type: emp.employment_type || 'full-time'
          };

          // Set profile picture preview if exists
          if (emp.profile_picture_url) {
            this.profilePicPreview = emp.profile_picture_url;
          }

          // Load existing documents into the list
          if (emp.documents && emp.documents.length > 0) {
            this.uploadedFiles = emp.documents.map((doc: any) => ({
              name: doc.document_type,
              url: doc.file_path,
              isExisting: true // Flag to distinguish from new uploads if needed
            }));
          }

          // Clean up null values to empty strings for form inputs
          Object.keys(this.employee).forEach(key => {
            if (this.employee[key] === null) {
              this.employee[key] = '';
            }
          });
        }
      },
      error: (err) => {
        console.error('Error fetching employee details', err);
      }
    });
  }

  validate(): boolean {
    this.errors = {};
    if (!this.employee.first_name) this.errors.first_name = 'First name is required';
    if (!this.employee.last_name) this.errors.last_name = 'Last name is required';
    if (!this.employee.employee_code) this.errors.employee_code = 'Employee ID Code is required';
    if (!this.employee.email) {
      this.errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.employee.email)) {
      this.errors.email = 'Invalid email address';
    }
    if (!this.employee.joining_date) this.errors.joining_date = 'Joining date is required';
    if (!this.employee.department_id) this.errors.department_id = 'Department is required';
    if (!this.employee.designation_id) this.errors.designation_id = 'Designation is required';
    return Object.keys(this.errors).length === 0;
  }

  save() {
    if (!this.validate()) {
      Swal.fire('Validation Error', 'Please correct the fields highlighted in red.', 'error');
      return;
    }

    this.loading = true;
    const formData = new FormData();
    
    // Add all employee fields except for file placeholders
    Object.keys(this.employee).forEach(key => {
      const value = this.employee[key];
      // Skip file fields and empty values to keep payload clean
      if (key !== 'profile_pic_file' && key !== 'profile_pic' && key !== 'documents' && value !== null && value !== undefined) {
        formData.append(key, value);
      }
    });

    // Add profile picture file if exists
    if (this.employee.profile_pic_file) {
      formData.append('profile_pic', this.employee.profile_pic_file);
    }

    // Add multiple documents
    if (this.uploadedFiles && this.uploadedFiles.length > 0) {
      this.uploadedFiles.forEach(fileObj => {
        if (fileObj.file) {
          formData.append('documents', fileObj.file);
        }
      });
    }

    const obs = this.isEditMode && this.employeeId 
      ? this.apiService.put(`/employees/${this.employeeId}`, formData)
      : this.apiService.post('/employees', formData);

    obs.subscribe({
      next: (res) => {
        this.loading = false;
        if (res && res.success) {
          Swal.fire('Success', this.isEditMode ? 'Employee updated successfully!' : 'Employee onboarded successfully!', 'success');
          this.router.navigate(['/employees']);
        } else {
          Swal.fire('Error', res.message || 'Operation failed.', 'error');
        }
      },
      error: (err) => {
        this.loading = false;
        Swal.fire('Error', err.error?.message || 'Server error occurred.', 'error');
      }
    });
  }

  cancel() {
    this.router.navigate(['/employees']);
  }
}
