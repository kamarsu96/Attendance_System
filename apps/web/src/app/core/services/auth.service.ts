import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { ApiService } from './api.service';
import { authStorage } from './auth-storage';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<any>;
  public currentUser: Observable<any>;

  constructor(private apiService: ApiService) {
    this.currentUserSubject = new BehaviorSubject<any>(JSON.parse(authStorage.get('currentUser') || 'null'));
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): any {
    return this.currentUserSubject.value;
  }

  login(organisationCode: string, username: string, password: string, remember: boolean): Observable<any> {
    return this.apiService.post('/auth/login', { organisation_code: organisationCode, username, password })
      .pipe(map(response => {
        if (response && response.token) {
          authStorage.save(response.token, response.user, remember);
          this.currentUserSubject.next(response.user);
        }
        return response;
      }));
  }

  logout() {
    authStorage.clear();
    this.currentUserSubject.next(null);
  }

  isLoggedIn(): boolean {
    return !!authStorage.get('auth_token');
  }
}
