import { useAuthContext, type AuthContextValue } from './AuthContext';

export function useAuth(): AuthContextValue {
  return useAuthContext();
}
