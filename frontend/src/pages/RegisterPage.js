// frontend/src/pages/RegisterPage.js
// Comentário: Página responsável pela interface e lógica de registro de novos usuários.
import React, { useState } from 'react';
// Importa hooks do react-router-dom para navegação programática e links
import { useNavigate, Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm'; // Importa o componente de formulário genérico
import authService from '../services/authService'; // Importa o serviço de autenticação para interagir com o backend

function RegisterPage() {
  const [errorMessage, setErrorMessage] = useState(''); // Estado para armazenar e exibir mensagens de erro
  const navigate = useNavigate(); // Hook para redirecionar o usuário para outra rota após o registro

  // Função assíncrona que lida com o envio do formulário de registro
  const handleRegister = async (username, password) => {
    try {
      setErrorMessage(''); // Limpa qualquer mensagem de erro anterior antes de tentar registrar
      // Chama a função de registro do nosso serviço de autenticação
      await authService.register(username, password);
      // Exibe um alerta de sucesso para o usuário
      alert('Registro bem-sucedido! Agora você pode fazer login.');
      // Redireciona o usuário para a página de login
      navigate('/login');
    } catch (error) {
      // Em caso de erro, extrai a mensagem de erro do backend ou define uma mensagem padrão
      setErrorMessage(error.response?.data?.message || 'Erro no registro. Por favor, tente novamente.');
    }
  };

  return (
    <div>
      {/* Renderiza o AuthForm, passando a função handleRegister e o tipo 'register' */}
      <AuthForm onSubmit={handleRegister} formType="register" errorMessage={errorMessage} />
      {/* Link para a página de Login, para usuários que já possuem uma conta */}
      <p style={{ textAlign: 'center', marginTop: '10px' }}>
        Já tem uma conta? <Link to="/login">Faça Login</Link>
      </p>
    </div>
  );
}

export default RegisterPage; // Exporta a página de Registro