export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TEACHER' | 'PARENT';
  roleDetails?: any;
}

export function getLoggedInUser(): UserSession | null {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem('edutrack_user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch (e) {
    localStorage.removeItem('edutrack_user');
    return null;
  }
}

export function setLoggedInUser(user: UserSession): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('edutrack_user', JSON.stringify(user));
}

export function clearLoggedInUser(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('edutrack_user');
}

export function checkRoleRedirect(role: 'ADMIN' | 'TEACHER' | 'PARENT'): string {
  switch (role) {
    case 'ADMIN':
      return '/dashboard/admin';
    case 'TEACHER':
      return '/dashboard/teacher';
    case 'PARENT':
      return '/dashboard/parent';
    default:
      return '/login';
  }
}
