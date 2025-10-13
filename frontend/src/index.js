// frontend/src/index.js
// Comentário: Este arquivo inicializa a aplicação React.
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // Importa os estilos CSS globais para toda a aplicação
import App from './App'; // Importa o componente principal 'App'

// Cria a raiz do React onde o aplicativo será renderizado
const root = ReactDOM.createRoot(document.getElementById('root'));

// Renderiza o componente 'App' dentro do modo estrito do React
// React.StrictMode ajuda a identificar potenciais problemas no aplicativo.
root.render(
  <React.StrictMode>
    <App /> {/* O componente App é o ponto de partida da UI */}
  </React.StrictMode>
);