// backend/server.js
require('dotenv').config(); // Carrega as variáveis do .env no início
const express = require('express');
const cors = require('cors'); // Importa o CORS
const authRoutes = require('./routes/auth'); // Importa nossas rotas de autenticação

const app = express(); // Cria uma instância do aplicativo Express
const PORT = process.env.PORT || 5000; // Define a porta do servidor, pegando do .env ou padrão 5000

// Middlewares
app.use(cors()); // Habilita o CORS para permitir requisições do frontend
app.use(express.json()); // Permite que o Express entenda requisições com corpo JSON

// Rotas
app.get('/', (req, res) => {
    res.send('API do Ladder Logic Builder rodando!'); // Rota de teste
});

// Usa as rotas de autenticação com um prefixo /api/auth
app.use('/api/auth', authRoutes);

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`Servidor backend rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
});