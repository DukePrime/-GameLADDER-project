// frontend/src/components/AuthForm.js
// Comentário: Componente reutilizável para exibir um formulário de autenticação (login ou registro).
import React, { useState } from 'react';

/**
 * Componente AuthForm.
 * @param {object} props - Propriedades do componente.
 * @param {function} props.onSubmit - Função a ser chamada ao submeter o formulário (recebe username, password).
 * @param {'login'|'register'} props.formType - Define se o formulário é para login ou registro.
 * @param {string} [props.errorMessage] - Mensagem de erro a ser exibida, se houver.
 */
function AuthForm({ onSubmit, formType, errorMessage }) {
  const [username, setUsername] = useState(''); // Estado para armazenar o valor do campo de nome de usuário
  const [password, setPassword] = useState(''); // Estado para armazenar o valor do campo de senha

  // Manipulador para o evento de submissão do formulário
  const handleSubmit = (e) => {
    e.preventDefault(); // Previne o comportamento padrão do formulário de recarregar a página
    onSubmit(username, password); // Chama a função onSubmit passada como prop com os valores atuais
  };

  const isRegister = formType === 'register'; // Variável auxiliar para verificar o tipo do formulário

  return (
    <div className="auth-container">
      <h2>{isRegister ? 'Registrar' : 'Login'}</h2> {/* Título dinâmico baseado no tipo do formulário */}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Nome de Usuário"
          value={username} // Vincula o valor do input ao estado 'username'
          onChange={(e) => setUsername(e.target.value)} // Atualiza o estado 'username' ao digitar
          required // Campo obrigatório
        />
        <input
          type="password"
          placeholder="Senha"
          value={password} // Vincula o valor do input ao estado 'password'
          onChange={(e) => setPassword(e.target.value)} // Atualiza o estado 'password' ao digitar
          required // Campo obrigatório
        />
        <button type="submit">{isRegister ? 'Registrar' : 'Entrar'}</button> {/* Texto do botão dinâmico */}
      </form>
      {/* Exibe a mensagem de erro se ela existir */}
      {errorMessage && <p className="error-message">{errorMessage}</p>}
    </div>
  );
}

export default AuthForm; // Exporta o componente AuthForm