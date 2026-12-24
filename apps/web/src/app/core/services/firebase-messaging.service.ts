import { Injectable } from '@angular/core';
import { AngularFireMessaging } from '@angular/fire/compat/messaging';
import { BehaviorSubject, take } from 'rxjs';
import { ApiService } from './api.service';
import { authStorage } from './auth-storage';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class FirebaseMessagingService {
  currentMessage = new BehaviorSubject<any>(null);

  constructor(
    private angularFireMessaging: AngularFireMessaging,
    private apiService: ApiService
  ) {}

  /**
   * Request permission for notifications and retrieve the FCM token
   */
  requestPermission() {
    this.angularFireMessaging.requestToken.subscribe({
      next: (token) => {
        if (token) {
          console.log('FCM Registration Token:', token);
          this.saveTokenToBackend(token);
        } else {
          console.warn('No registration token available. Request permission to generate one.');
        }
      },
      error: (err) => {
        console.error('Unable to get permission or token ', err);
      }
    });
  }

  /**
   * Hook up listener for foreground notifications
   */
  receiveMessage() {
    this.angularFireMessaging.messages.subscribe({
      next: (payload: any) => {
        console.log('Foreground push notification received:', payload);
        this.currentMessage.next(payload);
        
        // Show premium visual alert to the user in the foreground
        if (payload && payload.notification) {
          const title = payload.notification.title || 'New Notification';
          const body = payload.notification.body || '';
          
          Swal.fire({
            title: `<span class="text-primary-hover font-black">${title}</span>`,
            text: body,
            icon: 'info',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 4000,
            timerProgressBar: true,
            background: '#ffffff',
            customClass: {
              popup: 'rounded-3xl border border-slate-200 shadow-xl'
            }
          });
        }
      }
    });
  }

  /**
   * Save the FCM token to the backend for push targeting
   */
  private saveTokenToBackend(token: string) {
    const currentUser = authStorage.get('currentUser');
    if (currentUser) {
      this.apiService.post('/users/fcm-token', { token }).subscribe({
        next: () => console.log('Successfully synced FCM token with organization backend.'),
        error: (err) => console.error('Failed to sync FCM token:', err)
      });
    }
  }
}
