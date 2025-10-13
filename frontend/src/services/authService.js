// frontend/src/services/authService.js
import axios from 'axios';

// URL base para as rotas de autenticação (ajuste conforme seu backend)
const API_URL = 'http://localhost:5000/api/auth/'; // Por favor, VERIFIQUE se esta URL corresponde ao seu backend

const register = (username, password) => {
  return axios.post(API_URL + 'register', { username, password });
};

const login = (username, password) => {
  return axios.post(API_URL + 'login', { username, password })
    .then(response => {
      if (response.data.token) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('token', response.data.token); // Salva o token no localStorage
      }
      return response.data.user;
    });
};

const logout = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('token'); // Remove o token do localStorage
};

const getCurrentUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

// --- FUNÇÃO GETTOKEN ---
const getToken = () => {
  return localStorage.getItem('token');
};

// Exporta todas as funções como um objeto padrão
const authService = {
  register,
  login,
  logout,
  getCurrentUser,
  getToken, // <-- ESSA LINHA É CRUCIAL! Garanta que 'getToken' esteja aqui.
};

export default authService;