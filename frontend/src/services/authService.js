// frontend/src/services/authService.js
// Comentário: Este serviço é responsável por toda a comunicação com o backend
// relacionada à autenticação de usuários (registro, login, logout).
import axios from 'axios'; // Importa a biblioteca axios para fazer requisições HTTP de forma fácil

// Define a URL base do nosso backend.
// Note que esta URL deve ser a mesma onde seu servidor Node.js está rodando.
const API_URL = 'http://localhost:5000/api/auth';

/**
 * Função para registrar um novo usuário no backend.
 * @param {string} username - O nome de usuário a ser registrado.
 * @param {string} password - A senha do usuário.
 * @returns {Promise<object>} - Os dados da resposta do servidor (ex: mensagem de sucesso, usuário).
 */
const register = async (username, password) => {
    try {
        const response = await axios.post(`${API_URL}/register`, {
            username, // Envia o nome de usuário no corpo da requisição
            password, // Envia a senha no corpo da requisição
        });
        // Se a requisição for bem-sucedida, retorna os dados da resposta
        return response.data;
    } catch (error) {
        // Em caso de erro, exibe uma mensagem no console e propaga o erro.
        // `error.response.data` contém a mensagem de erro detalhada do backend.
        console.error('Erro no serviço de registro:', error.response ? error.response.data : error.message);
        throw error; // Lança o erro para que o componente que chamou possa tratá-lo
    }
};

/**
 * Função para fazer login de um usuário no backend.
 * @param {string} username - O nome de usuário.
 * @param {string} password - A senha.
 * @returns {Promise<object>} - Os dados da resposta do servidor (ex: token JWT, usuário).
 */
const login = async (username, password) => {
    try {
        const response = await axios.post(`${API_URL}/login`, {
            username,
            password,
        });
        // Se o login for bem-sucedido e o backend retornar um token, armazena-o.
        if (response.data.token) {
            // Armazena o objeto de usuário (com token) no localStorage do navegador.
            // Isso permite manter o estado de login do usuário mesmo após fechar/abrir a aba.
            localStorage.setItem('user', JSON.stringify(response.data));
        }
        return response.data;
    } catch (error) {
        console.error('Erro no serviço de login:', error.response ? error.response.data : error.message);
        throw error;
    }
};

/**
 * Função para deslogar o usuário.
 * Remove o token do localStorage, "esquecendo" o usuário.
 */
const logout = () => {
    localStorage.removeItem('user');
};

/**
 * Função para obter as informações do usuário atualmente logado (do localStorage).
 * @returns {object|null} - O objeto do usuário se estiver logado, ou null caso contrário.
 */
const getCurrentUser = () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
};

// Exporta todas as funções de autenticação em um único objeto.
const authService = {
    register,
    login,
    logout,
    getCurrentUser,
};

export default authService; // Exporta o serviço para ser usado em outros componentes