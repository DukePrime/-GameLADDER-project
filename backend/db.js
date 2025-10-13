// backend/db.js
require('dotenv').config(); // Carrega as variáveis do .env
const { Pool } = require('pg'); // Importa a classe Pool do pacote 'pg'

// Cria uma nova instância do Pool de conexão com o banco de dados
const pool = new Pool({
    connectionString: process.env.DATABASE_URL, // Pega a URL do banco de dados do .env
});

// Função para executar queries no banco de dados
async function query(text, params) {
    const client = await pool.connect(); // Obtém um cliente do pool de conexões
    try {
        const res = await client.query(text, params); // Executa a query
        return res; // Retorna o resultado
    } finally {
        client.release(); // Libera o cliente de volta para o pool
    }
}

module.exports = {
    query, // Exporta a função query para ser usada em outros arquivos
};