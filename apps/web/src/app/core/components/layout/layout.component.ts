import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { authStorage } from '../../services/auth-storage';
import { ApiService } from '../../services/api.service';
import { FirebaseMessagingService } from '../../services/firebase-messaging.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-layout',
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss']
})
export class LayoutComponent implements OnInit {
  menus: any[] = [];
  user: any = {
    name: 'User',
    role: 'Employee',
    initials: 'U',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBCwbt9Nj2cSJkkFtBfvd2AB5DgrNcdza__qTnjgX08twkg3jTToQARsaCFfacBOcml6uUHzgseNlMCdCASbci0aEUK2FXljqoXMOZDhLND8_yr1uyAW_ComAb0pCq9IgBh5nV-a5nvze_Pc1YSITG5k-ppou5H66jX3vljRn708DdCzjfqQ7tpedwga4biifDj_exxKisr-pdXkyeEa-mqfTMmvuUmX_Xvcdlu0e2dHU2S_ukj_ai4DBZIjkorLGh3gnFx6VRVSYVG'
  };

  constructor(
    private authService: AuthService, 
    private apiService: ApiService, 
    private messagingService: FirebaseMessagingService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadUser();
    this.loadMenus();
    this.initPushNotifications();
  }

  initPushNotifications() {
    // Prompt user for push permission and hook up foreground listener
    try {
      this.messagingService.requestPermission();
      this.messagingService.receiveMessage();
    } catch (e) {
      console.warn('Push Notifications registration skipped or unsupported in this browser environment:', e);
    }
  }

  loadUser() {
    const userStr = authStorage.get('currentUser');
    if (userStr) {
      const parsed = JSON.parse(userStr);
      this.user = {
        name: parsed.username || parsed.first_name || 'User',
        role: parsed.role || 'Employee',
        initials: (parsed.username || parsed.first_name || 'U').substring(0, 2).toUpperCase(),
        avatar: parsed.avatar || parsed.profile_picture_url || 'https://ui-avatars.com/api/?name=' + (parsed.username || 'User')
      };
    }
  }

  loadMenus() {
    this.apiService.get('/permissions/menus').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.menus = res.data;
        } else {
          this.menus = [];
        }
      },
      error: () => {
        this.menus = [];
      }
    });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  onFeatureComingSoon(featureName: string) {
    Swal.fire({
      icon: 'info',
      title: 'Coming Soon',
      text: `The ${featureName} feature is currently under development.`,
      confirmButtonColor: '#668477'
    });
  }
}
