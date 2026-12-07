import {
  createContext,
  useState,
  useContext
} from 'react';

import API from '../services/api';

const AuthContext = createContext();

// Traduce el rol del backend (CLI, PRO, ADMIN...) al que usa el frontend
const normalizarRol = (rol) => {
  const r = String(rol || '').toUpperCase();

  if (['CLI', 'CLIENTE'].includes(r)) return 'cliente';

  if (['PRO', 'PROF', 'PROFESIONAL', 'PRESTADOR'].includes(r))
    return 'profesional';

  if (['DUENO', 'DUEÑO', 'OWNER'].includes(r)) return 'dueno';

  if (['ADM', 'ADMIN', 'ADMINISTRADOR'].includes(r)) return 'admin';

  return String(rol || '').toLowerCase();
};

export function AuthProvider({ children }) {

  const [user, setUser] = useState(() => {
    try {
      const usuarioGuardado = sessionStorage.getItem('servigo_user');

      if (usuarioGuardado) {
        return JSON.parse(usuarioGuardado);
      }

      return null;
    } catch (error) {
      console.error('Error recuperando la sesión:', error);
      return null;
    }
  });

  // ================================
  // LOGIN REAL CONTRA EL BACKEND
  // ================================
  const login = async (username, password) => {
    const response = await API.post('/login/', {
      username,
      password
    });

    const { token, usuario } = response.data;

    const usuarioNormalizado = {
      ...usuario,
      rol: normalizarRol(usuario.rol)
    };

    // Guardar la sesión en esta pestaña
    sessionStorage.setItem('token', token);

    sessionStorage.setItem(
      'servigo_user',
      JSON.stringify(usuarioNormalizado)
    );

    setUser(usuarioNormalizado);

    return usuarioNormalizado;
  };

  const updateUser = (updatedUser) => {
    const usuarioNormalizado = {
      ...updatedUser,
      rol: normalizarRol(updatedUser.rol)
    };
    sessionStorage.setItem('servigo_user', JSON.stringify(usuarioNormalizado));
    setUser(usuarioNormalizado);
  };

  // ================================
  // CERRAR SESIÓN
  // ================================
  const logout = () => {
    setUser(null);

    sessionStorage.removeItem('servigo_user');
    sessionStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
      logout,
      updateUser
    }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Context hooks are intentionally exported beside their provider.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}