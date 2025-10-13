// backend/routes/auth.js
const express = require('express');
const router = express.Router(); // Cria um "mini-aplicativo" para rotas
const bcrypt = require('bcrypt'); // Para criptografar senhas
const jwt = require('jsonwebtoken'); // Para tokens de autenticação
const { query } = require('../db'); // Importa nossa função de query do banco de dados
const auth = require('../middleware/auth'); // Importa o middleware de autenticação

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
            { user: { id: dbUser.id, username: dbUser.username } }, // Payload do token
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

// --- NOVO: Rota para salvar/atualizar o score de um desafio ---
// Utiliza o middleware 'auth' para garantir que o usuário está logado
router.post('/challenges/score', auth, async (req, res) => {
    const { challengeId, score, attemptsUsed } = req.body;
    const userId = req.user.id; // ID do usuário vem do token JWT, injetado pelo middleware 'auth'

    try {
        // Tenta encontrar um registro existente para este usuário e desafio
        const existingChallenge = await query(
            'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2',
            [userId, challengeId]
        );

        if (existingChallenge.rows.length > 0) {
            // Se o registro existe, atualiza-o
            const currentRecord = existingChallenge.rows[0];
            let newBestScore = Math.max(score, currentRecord.best_score); // Novo score é o maior entre o atual e o submetido

            await query(
                'UPDATE user_challenges SET best_score = $1, attempts_used = $2, completed = TRUE, updated_at = CURRENT_TIMESTAMP WHERE user_id = $3 AND challenge_id = $4 RETURNING *',
                [newBestScore, attemptsUsed, userId, challengeId]
            );
            res.status(200).json({ message: 'Score do desafio atualizado com sucesso!' });
        } else {
            // Se o registro não existe, cria um novo
            await query(
                'INSERT INTO user_challenges (user_id, challenge_id, best_score, attempts_used, completed) VALUES ($1, $2, $3, $4, TRUE) RETURNING *',
                [userId, challengeId, score, attemptsUsed]
            );
            res.status(201).json({ message: 'Score do desafio salvo com sucesso!' });
        }

    } catch (error) {
        console.error('Erro ao salvar score do desafio:', error);
        res.status(500).json({ message: 'Erro do servidor ao salvar score do desafio.' });
    }
});

// --- NOVO: Rota para obter os scores de desafios do usuário logado ---
// Utiliza o middleware 'auth' para garantir que o usuário está logado
router.get('/challenges/scores', auth, async (req, res) => {
    const userId = req.user.id; // ID do usuário vem do token JWT, injetado pelo middleware 'auth'

    try {
        const userChallenges = await query(
            'SELECT challenge_id, best_score, attempts_used, completed FROM user_challenges WHERE user_id = $1',
            [userId]
        );
        // O frontend espera um array de objetos, onde cada objeto tem challengeId, bestScore, etc.
        // Mapeamos os nomes das colunas do DB para o formato que o frontend espera.
        const formattedChallenges = userChallenges.rows.map(row => ({
            challengeId: row.challenge_id,
            bestScore: row.best_score,
            attemptsUsed: row.attempts_used,
            completed: row.completed,
        }));

        res.status(200).json(formattedChallenges);

    } catch (error) {
        console.error('Erro ao obter scores de desafios:', error);
        res.status(500).json({ message: 'Erro do servidor ao obter scores de desafios.' });
    }
});

module.exports = router; // Exporta o router para ser usado no server.js