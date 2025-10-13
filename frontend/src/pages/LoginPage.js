// frontend/src/pages/LoginPage.js
// Comentário: Página responsável pela interface e lógica de login de usuários.
import React, { useState } from 'react';
// Importa hooks do react-router-dom para navegação programática e links
import { useNavigate, Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm'; // Importa o componente de formulário genérico
import authService from '../services/authService'; // Importa o serviço de autenticação para interagir com o backend

function LoginPage() {
  const [errorMessage, setErrorMessage] = useState(''); // Estado para armazenar e exibir mensagens de erro
  const navigate = useNavigate(); // Hook para redirecionar o usuário para outra rota após o login

  // Função assíncrona que lida com o envio do formulário de login
  const handleLogin = async (username, password) => {
    try {
      setErrorMessage(''); // Limpa qualquer mensagem de erro anterior antes de tentar logar
      // Chama a função de login do nosso serviço de autenticação
      await authService.login(username, password);
      // Exibe um alerta de sucesso para o usuário
      alert('Login bem-sucedido!');
      // Redireciona o usuário para uma futura página de dashboard ou do jogo principal
      navigate('/dashboard'); // Iremos criar esta página futuramente
    } catch (error) {
      // Em caso de erro, extrai a mensagem de erro do backend ou define uma mensagem padrão
      setErrorMessage(error.response?.data?.message || 'Erro no login. Verifique suas credenciais.');
    }
  };

  return (
    <div>
      {/* Renderiza o AuthForm, passando a função handleLogin e o tipo 'login' */}
      <AuthForm onSubmit={handleLogin} formType="login" errorMessage={errorMessage} />
      {/* Link para a página de Registro, para usuários que ainda não possuem uma conta */}
      <p style={{ textAlign: 'center', marginTop: '10px' }}>
        Não tem uma conta? <Link to="/register">Crie uma!</Link>
      </p>
    </div>
  );
}

export default LoginPage; // Exporta a página de Login