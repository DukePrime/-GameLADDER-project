// backend/routes/auth.js
const express = require('express');
const router = express.Router(); // Cria um "mini-aplicativo" para rotas
const bcrypt = require('bcrypt'); // Para criptografar senhas
const jwt = require('jsonwebtoken'); // Para tokens de autenticação
const { query } = require('../db'); // Importa nossa função de query do banco de dados

require('dotenv').config(); // Garante que as variáveis de ambiente estejam carregadas

// Rota de Registro de Usuário
router.post('/register', async (req, res) => {
    const { username, password } = req.body; // Pega nome de usuário e senha do corpo da requisição

    try {
        // Verifica se o usuário já existe
        const userExists = await query('SELECT * FROM users WHERE username = $1', [username]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: 'Nome de usuário já existe.' });
        }

        // Criptografa a senha antes de salvar
        const hashedPassword = await bcrypt.hash(password, 10); // 10 é o custo de "salt"

        // Insere o novo usuário no banco de dados
        const newUser = await query(
            'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username',
            [username, hashedPassword]
        );

        // Retorna sucesso
        res.status(201).json({
            message: 'Usuário registrado com sucesso!',
            user: { id: newUser.rows[0].id, username: newUser.rows[0].username }
        });

    } catch (error) {
        console.error('Erro ao registrar usuário:', error);
        res.status(500).json({ message: 'Erro interno do servidor.' });
    }
});

// Rota de Login de Usuário
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        // Busca o usuário pelo nome de usuário
        const user = await query('SELECT * FROM users WHERE username = $1', [username]);
        if (user.rows.length === 0) {
            return res.status(400).json({ message: 'Credenciais inválidas.' });
        }

        const dbUser = user.rows[0];

        // Compara a senha fornecida com a senha criptografada no banco
        const isMatch = await bcrypt.compare(password, dbUser.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Credenciais inválidas.' });
        }

        // Se as senhas combinam, gera um token JWT
        const token = jwt.sign(
            { id: dbUser.id, username: dbUser.username },
            process.env.JWT_SECRET, // Usa a chave secreta do .env
            { expiresIn: '1h' } // Token expira em 1 hora
        );

        // Retorna o token e informações do usuário
        res.status(200).json({
            message: 'Login bem-sucedido!',
            token,
            user: { id: dbUser.id, username: dbUser.username }
        });

    } catch (error) {
        console.error('Erro ao fazer login:', error);
        res.status(500).json({ message: 'Erro interno do servidor.' });
    }
});

module.exports = router; // Exporta o router para ser usado no server.js