import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { authStorage } from './auth-storage';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;

  getBaseUrl() {
    return this.baseUrl;
  }

  constructor(private http: HttpClient) { }

  private getHeaders(isFormData: boolean = false): HttpHeaders {
    const token = authStorage.get('auth_token');
    const headers: any = {
      'Authorization': token ? `Bearer ${token}` : ''
    };
    
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    
    return new HttpHeaders(headers);
  }

  get(endpoint: string, params: any = {}): Observable<any> {
    return this.http.get(`${this.baseUrl}${endpoint}`, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  post(endpoint: string, body: any): Observable<any> {
    const isFormData = body instanceof FormData;
    return this.http.post(`${this.baseUrl}${endpoint}`, body, { headers: this.getHeaders(isFormData) });
  }

  downloadFile(endpoint: string, params: any = {}): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${endpoint}`, {
      headers: this.getHeaders(),
      params: params,
      responseType: 'blob'
    });
  }

  put(endpoint: string, body: any): Observable<any> {
    const isFormData = body instanceof FormData;
    return this.http.put(`${this.baseUrl}${endpoint}`, body, { headers: this.getHeaders(isFormData) });
  }

  delete(endpoint: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}${endpoint}`, { headers: this.getHeaders() });
  }
}
