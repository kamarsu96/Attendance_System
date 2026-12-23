import { Component, OnInit, HostListener, ElementRef } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss']
})
export class AttendanceComponent implements OnInit {
  attendanceRecords: any[] = [];
  stats: any[] = [];
  loading = true;

  // Custom Dropdown states
  isDateDropdownOpen = false;
  todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  selectedDate = `Today, ${this.todayStr}`;
  dateOptions = [`Today, ${this.todayStr}`, 'Yesterday', 'Last 7 Days', 'Custom Range'];

  isDeptDropdownOpen = false;
  selectedDept = 'All Departments';
  deptOptions = ['All Departments'];

  isBranchDropdownOpen = false;
  selectedBranch = 'All Branches';
  branchOptions = ['All Branches'];

  constructor(private apiService: ApiService, private eRef: ElementRef) { }

  ngOnInit(): void {
    this.loadData();
    this.loadMetadata();
  }

  loadMetadata() {
    this.apiService.get('/departments').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.deptOptions = ['All Departments', ...res.data.map((d: any) => d.department_name)];
        }
      }
    });

    this.apiService.get('/branches').subscribe({
      next: (res) => {
        if (res && res.success) {
          const names = res.data.map((b: any) => b.branch_name);
          this.branchOptions = ['All Branches', ...names];
          if (!this.branchOptions.includes(this.selectedBranch)) {
            this.selectedBranch = 'All Branches';
          }
        }
      }
    });
  }

  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalRecords = 0;
  paginatedRecords: any[] = [];
  totalPages = 1;

  loadData() {
    this.loading = true;
    const params: any = {};
    if (this.selectedDate !== `Today, ${this.todayStr}`) {
        params.date_range = this.selectedDate;
    }
    if (this.selectedDept !== 'All Departments') {
        params.department = this.selectedDept;
    }
    if (this.selectedBranch !== 'All Branches') {
        params.branch = this.selectedBranch;
    }

    this.apiService.get('/attendance', params).subscribe({
      next: (res) => {
        if (res && res.success) {
          this.attendanceRecords = res.data.attendanceRecords || [];
          this.stats = res.data.stats || [];
          this.applyPagination();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching attendance data', err);
        this.loading = false;
      }
    });
  }

  applyFilters() {
    this.currentPage = 1;
    this.loadData();
  }

  applyPagination() {
    this.totalRecords = this.attendanceRecords.length;
    this.totalPages = Math.ceil(this.totalRecords / this.pageSize) || 1;
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
    
    const start = (this.currentPage - 1) * this.pageSize;
    this.paginatedRecords = this.attendanceRecords.slice(start, start + this.pageSize);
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

  // Dropdown toggle methods
  toggleDateDropdown() {
    this.isDateDropdownOpen = !this.isDateDropdownOpen;
    this.isDeptDropdownOpen = false;
    this.isBranchDropdownOpen = false;
  }

  selectDate(option: string) {
    this.selectedDate = option;
    this.isDateDropdownOpen = false;
  }

  toggleDeptDropdown() {
    this.isDeptDropdownOpen = !this.isDeptDropdownOpen;
    this.isDateDropdownOpen = false;
    this.isBranchDropdownOpen = false;
  }

  selectDept(option: string) {
    this.selectedDept = option;
    this.isDeptDropdownOpen = false;
  }

  toggleBranchDropdown() {
    this.isBranchDropdownOpen = !this.isBranchDropdownOpen;
    this.isDateDropdownOpen = false;
    this.isDeptDropdownOpen = false;
  }

  selectBranch(option: string) {
    this.selectedBranch = option;
    this.isBranchDropdownOpen = false;
  }

  // Close dropdowns when clicking outside
  @HostListener('document:click', ['$event'])
  clickout(event: any) {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.isDateDropdownOpen = false;
      this.isDeptDropdownOpen = false;
      this.isBranchDropdownOpen = false;
    }
  }
}
