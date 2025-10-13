// frontend/src/pages/DashboardPage.js
// Comentário: Página principal da aplicação após o login.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService'; // Importa o serviço de autenticação

function DashboardPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null); // Estado para armazenar o usuário logado

  // useEffect é um hook do React que executa um efeito colateral após cada renderização.
  // Neste caso, ele carrega as informações do usuário ao montar o componente.
  useEffect(() => {
    const user = authService.getCurrentUser(); // Tenta obter o usuário do localStorage
    if (user) {
      setCurrentUser(user); // Se encontrar um usuário, armazena-o no estado
    } else {
      // Se não houver usuário logado (ex: token expirado, ou acessou direto),
      // redireciona para a página de login.
      navigate('/login');
    }
  }, [navigate]); // O array de dependências garante que este efeito só é executado se 'navigate' mudar.

  // Função para lidar com o logout do usuário
  const handleLogout = () => {
    authService.logout(); // Remove o usuário do localStorage
    navigate('/login'); // Redireciona para a página de login
  };

  // Se o usuário ainda não foi carregado, exibe uma mensagem de carregamento.
  if (!currentUser) {
    return <div className="auth-container">Carregando informações do usuário...</div>;
  }

  return (
    <div className="auth-container" style={{ textAlign: 'center', maxWidth: '600px' }}>
      <h2>Bem-vindo, {currentUser.username}!</h2> {/* Mensagem de boas-vindas */}
      <p>Seu token JWT: {currentUser.token.substring(0, 20)}...</p> {/* Exibe parte do token */}
      <p>Esta é a sua página principal do Ladder Logic Builder.</p>
      <p>Aqui você poderá começar a construir e simular seus programas PLC.</p>

      <div style={{ marginTop: '30px', border: '1px dashed #ccc', padding: '20px', minHeight: '150px' }}>
        <h3>🛠️ Área do Construtor Ladder (Em Breve) 🛠️</h3>
        <p>Imagine aqui sua área de trabalho para arrastar e soltar componentes!</p>
      </div>

      <button onClick={handleLogout} style={{ marginTop: '30px', backgroundColor: '#dc3545' }}>
        Logout
      </button>
    </div>
  );
}

export default DashboardPage; // Exporta o componente