// backend/models/user.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  // --- NOVO: Campo para armazenar scores de desafios ---
  challenges: [
    {
      challengeId: { // Identificador único do desafio (ex: 'latch_circuit_basic')
        type: String,
        required: true,
      },
      bestScore: { // A maior pontuação já alcançada pelo usuário para este desafio
        type: Number,
        default: 0,
      },
      attemptsUsed: { // Número de tentativas que levou para resolver na última vez que resolveu com sucesso
        type: Number,
        default: 0,
      },
      completed: { // Se o usuário já completou este desafio pelo menos uma vez
        type: Boolean,
        default: false,
      },
      // Poderíamos adicionar um timestamp para createdAt, updatedAt se necessário
    },
  ],
});

module.exports = mongoose.model('User', UserSchema);