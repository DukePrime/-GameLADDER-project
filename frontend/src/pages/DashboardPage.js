// frontend/src/pages/DashboardPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';

function DashboardPage() {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        const user = authService.getCurrentUser();
        if (user) {
            setCurrentUser(user);
        } else {
            // Se não há usuário logado, redireciona para a página de login
            navigate('/login');
        }
    }, [navigate]);

    const handleLogout = () => {
        authService.logout();
        navigate('/login');
    };

    // --- Verificação defensiva antes de renderizar ---
    if (!currentUser) {
        // Exibe uma mensagem de carregamento ou redireciona
        // O useEffect acima já tenta redirecionar, mas essa verificação
        // é importante para o estado inicial antes do useEffect ser executado.
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <p>Carregando informações do usuário ou redirecionando...</p>
            </div>
        );
    }

    // Agora que currentUser está garantido de existir, você pode acessar suas propriedades.
    // Se você estiver fazendo alguma operação `substring` em uma propriedade específica,
    // como `currentUser.username.substring(0, 5)`, você pode querer adicionar uma
    // verificação extra para essa propriedade também, caso ela possa ser undefined
    // por algum motivo (embora `username` geralmente seja obrigatório).
    
    // Exemplo de como usar substring defensivamente, se necessário:
    // const displayUsername = currentUser.username && typeof currentUser.username === 'string'
    //     ? currentUser.username.substring(0, Math.min(currentUser.username.length, 10)) + (currentUser.username.length > 10 ? '...' : '')
    //     : 'Usuário';


    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h1 style={{ color: '#333' }}>Bem-vindo ao seu Dashboard, {currentUser.username}!</h1>
            <p style={{ color: '#555' }}>Aqui você pode ver um resumo das suas atividades e acessar outras funcionalidades.</p>

            <div style={{ marginTop: '30px' }}>
                <h2 style={{ color: '#333' }}>Status da Conta:</h2>
                <p><strong>ID do Usuário:</strong> {currentUser.id}</p>
                <p><strong>Nome de Usuário:</strong> {currentUser.username}</p>
                {/* Adicione outras informações do usuário se houver */}
            </div>

            <div style={{ marginTop: '30px' }}>
                <h2 style={{ color: '#333' }}>Próximos Passos:</h2>
                <ul style={{ listStyleType: 'disc', marginLeft: '20px' }}>
                    <li><a href="/builder" style={{ color: '#007bff', textDecoration: 'none' }}>Acesse o Ladder Builder para continuar programando.</a></li>
                    <li>Explore os desafios para testar suas habilidades.</li>
                    <li>Configure suas preferências.</li>
                </ul>
            </div>

            <button
                onClick={handleLogout}
                style={{
                    marginTop: '50px',
                    padding: '10px 20px',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '16px'
                }}
            >
                Logout
            </button>
        </div>
    );
}

export default DashboardPage;