// frontend/src/pages/LadderBuilderPage.js
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import LadderRung from '../components/LadderRung';
import { GRID_COLS } from '../components/LadderCell';

const generateUniqueId = () => Math.random().toString(36).substring(2, 9);

// --- Definição do Desafio de Selo ---
const SELO_CHALLENGE = {
    id: 'latch_circuit_basic',
    title: 'Desafio: Contato de Selo (Latch Circuit)',
    description: `
    Crie um programa Ladder para um circuito de contato de selo.
    Você deve usar as seguintes tags (o nome exato é importante):
    - Uma entrada 'I0.0' para o botão de 'Ligar' (Start Button).
    - Uma entrada 'I0.1' para o botão de 'Desligar' (Stop Button).
    - Uma saída 'Q0.0' para o 'Motor' (Motor Output).

    A lógica deve funcionar da seguinte forma:
    1. Pressionar 'I0.0' (Ligar) deve energizar 'Q0.0' (Motor).
    2. 'Q0.0' deve permanecer energizado mesmo após 'I0.0' ser liberado.
    3. Pressionar 'I0.1' (Desligar) deve desenergizar 'Q0.0'.
    4. 'Q0.0' deve permanecer desenergizado após 'I0.1' ser liberado.
    `,
    requiredTags: {
        inputStart: 'I0.0',
        inputStop: 'I0.1',
        outputMotor: 'Q0.0',
    },
    maxAttempts: 3,
};

function LadderBuilderPage() {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [rungs, setRungs] = useState([]);

    // Estados para edição de componentes (existentes)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingComponent, setEditingComponent] = useState(null);
    const [editingRungIndex, setEditingRungIndex] = useState(null);
    const [editingColIndex, setEditingColIndex] = useState(null);
    const [currentTag, setCurrentTag] = useState('');
    const [currentLabel, setCurrentLabel] = useState('');

    // Estados para edição de comentários (existentes)
    const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
    const [editingRungCommentIndex, setEditingRungCommentIndex] = useState(null);
    const [currentRungComment, setCurrentRungComment] = useState('');

    // ESTADOS PARA SIMULAÇÃO (existentes)
    const [isSimulating, setIsSimulating] = useState(false); // Simulação normal de "playground"
    const [simulationTags, setSimulationTags] = useState({});
    const [allUniqueTags, setAllUniqueTags] = useState([]);
    const [simulationRunCounter, setSimulationRunCounter] = useState(0);

    // --- NOVOS ESTADOS PARA DESAFIO ---
    const [challengeMode, setChallengeMode] = useState(false); // Estamos em modo desafio?
    const [currentChallengeData, setCurrentChallengeData] = useState(SELO_CHALLENGE); // Usar o desafio de selo como padrão
    const [challengeAttemptsLeft, setChallengeAttemptsLeft] = useState(SELO_CHALLENGE.maxAttempts);
    const [challengeScore, setChallengeScore] = useState(0); // Score para a tentativa atual
    const [challengeStatusMessage, setChallengeStatusMessage] = useState(''); // Feedback ao usuário
    const [userBestChallengeScore, setUserBestChallengeScore] = useState(0); // Melhor score do usuário para este desafio

    // --- NOVAS FLAGS COMBINADAS PARA CONTROLE ---
    // `isEditingAllowed` será TRUE se NÃO estiver em modo de simulação normal (playground)
    const isEditingAllowed = !isSimulating;
    // `isVisualSimulationActive` será TRUE se estiver em modo de simulação normal OU desafio
    const isVisualSimulationActive = isSimulating || challengeMode;


    useEffect(() => {
        const user = authService.getCurrentUser();
        if (user) {
            setCurrentUser(user);
            if (rungs.length === 0 && !challengeMode) { 
                addEmptyRung();
            }
        } else {
            navigate('/login');
        }
    }, [navigate, rungs.length, challengeMode]);

    // --- NOVO: Função para carregar o melhor score do usuário para o desafio atual ---
    const fetchUserChallengeScores = useCallback(async () => {
        try {
            const token = authService.getToken(); 
            if (!token) {
                console.warn("Nenhum token encontrado, impossível buscar scores.");
                return;
            }

            const response = await fetch('http://localhost:5000/api/auth/challenges/scores', { 
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': token,
                },
            });

            if (response.ok) {
                const scores = await response.json();
                const currentChallengeRecord = scores.find(s => s.challengeId === currentChallengeData.id);
                if (currentChallengeRecord) {
                    setUserBestChallengeScore(currentChallengeRecord.bestScore);
                } else {
                    setUserBestChallengeScore(0);
                }
            } else {
                console.error('Falha ao buscar scores do usuário:', response.statusText);
            }
        } catch (error) {
            console.error('Erro ao buscar scores do usuário:', error);
        }
    }, [currentChallengeData.id]);

    useEffect(() => {
        if (currentUser) { 
            fetchUserChallengeScores();
        }
    }, [currentUser, fetchUserChallengeScores]);


    // --- FUNÇÃO CENTRAL DE SIMULAÇÃO (pequena modificação nas condições) ---
    const runSimulationCycle = useCallback(() => {
        // A simulação visual roda se estiver no modo normal de simulação OU no modo desafio
        if (!isVisualSimulationActive) return; 

        let changedTags = false;
        let newSimulationTags = { ...simulationTags };
        // Criamos uma cópia profunda dos rungs para manipular sem afetar o estado original
        let newRungs = JSON.parse(JSON.stringify(rungs)); 
        // Resetar o estado de energia visual em cada ciclo
        newRungs = newRungs.map(rung => ({
            ...rung,
            cells: rung.cells.map(cell => ({ ...cell, isEnergized: false }))
        }));

        // O algoritmo de simulação pode precisar de várias iterações para convergir
        const MAX_ITERATIONS = 5; 
        for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
            let iterationChangedTags = false;
            let currentIterationNewSimulationTags = { ...newSimulationTags };

            newRungs = newRungs.map(rungData => {
                let currentPowerFlow = true; 
                rungData.cells.forEach(cell => { 
                    if (cell.type === 'EMPTY' || cell.type.includes('POWER_RAIL')) {
                        // Células vazias ou Power Rails não bloqueiam o fluxo
                        cell.isEnergized = currentPowerFlow; // Indicam que a energia chegou até elas
                        return;
                    }

                    const tagValue = currentIterationNewSimulationTags[cell.tag] || false;
                    let passesPower = false;

                    switch (cell.type) {
                        case 'NO_CONTACT': 
                            passesPower = tagValue;
                            break;
                        case 'NC_CONTACT': 
                            passesPower = !tagValue;
                            break;
                        case 'COIL': 
                            passesPower = currentPowerFlow; // A bobina é energizada se o powerFlow chega nela
                            if (currentIterationNewSimulationTags[cell.tag] !== passesPower) {
                                currentIterationNewSimulationTags[cell.tag] = passesPower;
                                iterationChangedTags = true;
                            }
                            break;
                        default:
                            break;
                    }
                    
                    cell.isEnergized = currentPowerFlow && (passesPower || cell.type === 'COIL');
                    currentPowerFlow = currentPowerFlow && passesPower;
                });
                return rungData; 
            });

            if (!iterationChangedTags) {
                break;
            }
            newSimulationTags = currentIterationNewSimulationTags;
            changedTags = true;
        }

        if (changedTags) {
          setSimulationTags(newSimulationTags);
          setRungs(newRungs); 
        }
    }, [isVisualSimulationActive, simulationTags, rungs]); 

    // Efeito para re-executar a simulação (existente)
    useEffect(() => {
        if (isVisualSimulationActive) { 
            const timeoutId = setTimeout(() => runSimulationCycle(), 50);
            return () => clearTimeout(timeoutId);
        }
    }, [isVisualSimulationActive, simulationTags, runSimulationCycle, simulationRunCounter]);


    // --- FUNÇÕES DE GERENCIAMENTO DE TAGS E SIMULAÇÃO (existentes) ---
    const collectAllUniqueTags = useCallback(() => {
        const uniqueTagsMap = new Map(); 
        rungs.forEach(rungData => {
          rungData.cells.forEach(cell => {
            if (cell.tag && cell.tag !== '') {
              let tagType = 'UNKNOWN';
              if (cell.tag.toUpperCase().startsWith('I')) {
                tagType = 'INPUT';
              } else if (cell.tag.toUpperCase().startsWith('Q') || cell.tag.toUpperCase().startsWith('M')) {
                tagType = 'OUTPUT_MEMORY';
              }
              uniqueTagsMap.set(cell.tag, tagType);
            }
          });
        });
        setAllUniqueTags(Array.from(uniqueTagsMap, ([name, type]) => ({ name, type })));
    }, [rungs]);

    useEffect(() => {
        collectAllUniqueTags();
    }, [rungs, collectAllUniqueTags]);

    // Inicia ou Para o modo de simulação
    const toggleSimulationMode = () => {
        if (isSimulating) { // Se estava no modo de simulação normal
          setIsSimulating(false);
          setSimulationTags({});
        } else {
          // Garante que o desafio não está ativo antes de iniciar a simulação normal
          if (challengeMode) {
              setChallengeStatusMessage("Saia do modo desafio para iniciar a simulação normal.");
              return;
          }
          collectAllUniqueTags();
          const initialSimulationTags = {};
          allUniqueTags.forEach(tagInfo => {
            initialSimulationTags[tagInfo.name] = false;
          });
          setSimulationTags(initialSimulationTags);
          setIsSimulating(true);
          setSimulationRunCounter(prev => prev + 1);
        }
    };

    // Atualiza o valor de uma tag simulada (apenas tags de "input" manual)
    const updateSimulatedTagValue = (tagToUpdate) => {
        const tagInfo = allUniqueTags.find(t => t.name === tagToUpdate);
        
        if (tagInfo && tagInfo.type === 'INPUT') {
            setSimulationTags(prevTags => {
                const newTags = {
                    ...prevTags,
                    [tagToUpdate]: !prevTags[tagToUpdate],
                };
                return newTags;
            });
            setSimulationRunCounter(prev => prev + 1);
        } else {
            console.warn(`Tentativa de alterar tag não-INPUT (${tagToUpdate}) manualmente. Ignorado.`);
        }
    };

    // --- Funções para o Desafio ---

    const startChallengeMode = () => {
        setChallengeMode(true);
        setIsSimulating(false); // Garante que a simulação normal está desativada
        setChallengeAttemptsLeft(currentChallengeData.maxAttempts);
        setChallengeScore(0);
        setChallengeStatusMessage(`Desafio iniciado! Crie o circuito de selo. Você tem ${currentChallengeData.maxAttempts} tentativas.`);
        setRungs([]); // Limpa o grid para começar do zero
        addEmptyRung(true); // Adiciona um rung vazio, true para indicar que é do desafio
    };

    const resetChallenge = () => {
        setChallengeAttemptsLeft(currentChallengeData.maxAttempts);
        setChallengeScore(0);
        setChallengeStatusMessage(`Desafio resetado. Você tem ${currentChallengeData.maxAttempts} tentativas.`);
        setRungs([]); // Limpa o grid
        addEmptyRung(true); // Adiciona um rung vazio, true para indicar que é do desafio
        // Reinicia a simulação para o novo grid limpo
        setSimulationTags({});
        setSimulationRunCounter(prev => prev + 1);
    };

    const exitChallengeMode = () => {
        setChallengeMode(false);
        setChallengeStatusMessage('');
        setUserBestChallengeScore(0); // Limpa o melhor score exibido
        setRungs([]); // Limpa o grid
        addEmptyRung(); // Adiciona um rung vazio para o modo normal (sem "true")
        setIsSimulating(false); 
        setSimulationTags({}); 
        setSimulationRunCounter(prev => prev + 1); 
    };

    const saveChallengeScore = async (finalScore, attempts) => {
        try {
            const token = authService.getToken();
            if (!token) return;

            const response = await fetch('http://localhost:5000/api/auth/challenges/score', { 
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': token,
                },
                body: JSON.stringify({
                    challengeId: currentChallengeData.id,
                    score: finalScore,
                    attemptsUsed: attempts,
                }),
            });

            if (response.ok) {
                setChallengeStatusMessage('Score salvo com sucesso!');
                fetchUserChallengeScores(); // Atualiza o melhor score exibido
            } else {
                console.error('Falha ao salvar score do desafio:', response.statusText);
                setChallengeStatusMessage('Erro ao salvar score.');
            }
        } catch (error) {
            console.error('Erro ao salvar score do desafio:', error);
            setChallengeStatusMessage('Erro ao salvar score.');
        }
    };

    const runFullTestSimulation = useCallback((currentRungsSnapshot, initialTestSimTags) => {
        let finalTestSimTags = { ...initialTestSimTags };
        let currentTestRungs = JSON.parse(JSON.stringify(currentRungsSnapshot));
        let changed = true;
        const MAX_FULL_ITERATIONS = 10; 

        for (let i = 0; i < MAX_FULL_ITERATIONS && changed; i++) {
            let iterationChangedTags = false;
            let currentIterationNewSimulationTags = { ...finalTestSimTags };

            currentTestRungs = currentTestRungs.map(rungData => {
                let currentPowerFlow = true;
                rungData.cells.forEach(cell => { 
                    if (cell.type === 'EMPTY' || cell.type.includes('POWER_RAIL')) {
                        return;
                    }
                    const tagValue = currentIterationNewSimulationTags[cell.tag] || false;
                    let passesPower = false;
                    switch (cell.type) {
                        case 'NO_CONTACT': passesPower = tagValue; break;
                        case 'NC_CONTACT': passesPower = !tagValue; break;
                        case 'COIL':
                            passesPower = currentPowerFlow;
                            if (currentIterationNewSimulationTags[cell.tag] !== passesPower) {
                                currentIterationNewSimulationTags[cell.tag] = passesPower;
                                iterationChangedTags = true;
                            }
                            break;
                        default: break;
                    }
                    currentPowerFlow = currentPowerFlow && passesPower;
                });
                return rungData; 
            });
            if (iterationChangedTags) {
                changed = true;
            } else {
                changed = false;
            }
            finalTestSimTags = currentIterationNewSimulationTags;
        }
        return finalTestSimTags;
    }, []); 

    const checkSeloChallengeLogic = (currentRungs, requiredTags) => {
        const { inputStart, inputStop, outputMotor } = requiredTags;
        
        const currentProgramTags = currentRungs.flatMap(r => r.cells).filter(c => c.tag).map(c => c.tag);
        if (!currentProgramTags.includes(inputStart) || !currentProgramTags.includes(inputStop) || !currentProgramTags.includes(outputMotor)) {
            setChallengeStatusMessage(`Tags obrigatórias (${inputStart}, ${inputStop}, ${outputMotor}) não encontradas no seu programa.`);
            return false;
        }

        // --- Simula o comportamento através de múltiplos cenários ---
        let testSimTagsForScenario = {}; 

        // Test Case 1: Initial State (I0.0=F, I0.1=F) -> Q0.0 should be F
        testSimTagsForScenario[inputStart] = false;
        testSimTagsForScenario[inputStop] = false;
        testSimTagsForScenario[outputMotor] = false; 
        testSimTagsForScenario = runFullTestSimulation(currentRungs, testSimTagsForScenario);
        if (testSimTagsForScenario[outputMotor]) {
            setChallengeStatusMessage("Falha no Teste 1: Motor ligado no estado inicial (I0.0=F, I0.1=F).");
            return false;
        }

        // Test Case 2: Press Start (I0.0=T, I0.1=F) -> Q0.0 should be T
        testSimTagsForScenario[inputStart] = true; 
        testSimTagsForScenario[inputStop] = false;
        testSimTagsForScenario = runFullTestSimulation(currentRungs, testSimTagsForScenario);
        if (!testSimTagsForScenario[outputMotor]) {
            setChallengeStatusMessage("Falha no Teste 2: Motor não ligou ao pressionar Start (I0.0=T).");
            return false;
        }

        // Test Case 3: Release Start (I0.0=F, I0.1=F) -> Q0.0 should remain T (selo)
        testSimTagsForScenario[inputStart] = false; 
        testSimTagsForScenario[inputStop] = false;
        testSimTagsForScenario = runFullTestSimulation(currentRungs, testSimTagsForScenario);
        if (!testSimTagsForScenario[outputMotor]) {
            setChallengeStatusMessage("Falha no Teste 3: Motor desligou ao liberar Start (selo falhou).");
            return false;
        }

        // Test Case 4: Press Stop (I0.0=F, I0.1=T) -> Q0.0 should be F
        testSimTagsForScenario[inputStart] = false;
        testSimTagsForScenario[inputStop] = true; 
        testSimTagsForScenario = runFullTestSimulation(currentRungs, testSimTagsForScenario);
        if (testSimTagsForScenario[outputMotor]) {
            setChallengeStatusMessage("Falha no Teste 4: Motor não desligou ao pressionar Stop (I0.1=T).");
            return false;
        }

        // Test Case 5: Release Stop (I0.0=F, I0.1=F) -> Q0.0 should remain F
        testSimTagsForScenario[inputStart] = false;
        testSimTagsForScenario[inputStop] = false; 
        testSimTagsForScenario = runFullTestSimulation(currentRungs, testSimTagsForScenario);
        if (testSimTagsForScenario[outputMotor]) {
            setChallengeStatusMessage("Falha no Teste 5: Motor religou ao liberar Stop.");
            return false;
        }
        
        return true; 
    };

    const submitChallenge = () => {
        if (rungs.length === 0 || rungs.every(r => r.cells.every(c => c.type === 'EMPTY' || c.type.includes('POWER_RAIL')))) {
            setChallengeStatusMessage('O programa Ladder está vazio. Adicione componentes!');
            return;
        }
        const allUsedCells = rungs.flatMap(r => r.cells).filter(c => c.type !== 'EMPTY' && !c.type.includes('POWER_RAIL'));
        if (allUsedCells.length < 3) { 
            setChallengeStatusMessage('Seu programa parece muito simples ou incompleto para o desafio de selo.');
            return;
        }

        if (challengeScore > 0) {
            setChallengeStatusMessage('Desafio já concluído. Resete para tentar novamente.');
            return;
        }

        const attemptsUsedBeforeThis = currentChallengeData.maxAttempts - challengeAttemptsLeft; 
        setChallengeAttemptsLeft(prev => prev - 1); 
        
        const isCorrect = checkSeloChallengeLogic(rungs, currentChallengeData.requiredTags);

        if (isCorrect) {
            const score = 100 + (challengeAttemptsLeft * 50); 
            setChallengeScore(score);
            setChallengeStatusMessage(`Parabéns! Desafio completo! Pontuação: ${score}`);
            saveChallengeScore(score, attemptsUsedBeforeThis + 1); 
        } else {
            if (challengeAttemptsLeft - 1 <= 0) { 
                setChallengeStatusMessage('Tentativas esgotadas. Desafio falhou. Tente novamente!');
            } else {
                setChallengeStatusMessage(`Resposta incorreta. Você tem ${challengeAttemptsLeft - 1} tentativas restantes.`);
            }
        }
    };

    // --- FUNÇÕES DE EDIÇÃO (agora usando a flag `isEditingAllowed`) ---

    // Parâmetro `isChallenge` para permitir adicionar rungs no desafio sem limpar o grid
    const addEmptyRung = (isChallenge = false) => {
        // Agora, só impede adição se estiver em simulação normal E NÃO for do desafio
        if (!isEditingAllowed && !isChallenge) return; 

        const newRung = Array(GRID_COLS).fill(null).map((_, colIdx) => {
          if (colIdx === 0) return { type: 'POWER_RAIL_LEFT', id: generateUniqueId(), isEnergized: false };
          if (colIdx === GRID_COLS - 1) return { type: 'POWER_RAIL_RIGHT', id: generateUniqueId(), isEnergized: false };
          return { type: 'EMPTY', id: generateUniqueId(), isEnergized: false };
        });
        setRungs(prevRungs => [...prevRungs, { cells: newRung, comment: '' }]);
    };

    const removeRung = (rungIndexToRemove) => {
        if (!isEditingAllowed) return; // Agora usa `isEditingAllowed`
        setRungs(prevRungs => prevRungs.filter((_, index) => index !== rungIndexToRemove));
    };

    const handleCellDrop = (rungIndex, colIndex, componentType) => {
        if (!isEditingAllowed) return; // Agora usa `isEditingAllowed`

        setRungs(prevRungs => {
          const newRungs = [...prevRungs];
          const targetRungCells = [...newRungs[rungIndex].cells];
          
          if (targetRungCells[colIndex].type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1) {
            targetRungCells[colIndex] = { type: componentType, id: generateUniqueId(), tag: '', label: '', isEnergized: false };
            newRungs[rungIndex] = { ...newRungs[rungIndex], cells: targetRungCells };
          }
          return newRungs;
        });
    };

    const handleDragStart = (e, componentType) => {
        if (!isEditingAllowed) { // Agora usa `isEditingAllowed` para desabilitar o arrasto da paleta
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('componentType', componentType);
        e.dataTransfer.effectAllowed = 'copy';
    };

    const handleCellClickForEdit = (rungIndex, colIndex, element) => {
        if (!isEditingAllowed) return; // Agora usa `isEditingAllowed`

        setEditingComponent(element);
        setEditingRungIndex(rungIndex);
        setEditingColIndex(colIndex);
        setCurrentTag(element.tag || '');
        setCurrentLabel(element.label || '');
        setIsEditModalOpen(true);
    };

    const handleSaveComponentProperties = () => {
        setRungs(prevRungs => {
          const newRungs = [...prevRungs];
          const targetRungCells = [...newRungs[editingRungIndex].cells];
          targetRungCells[editingColIndex] = { ...editingComponent, tag: currentTag, label: currentLabel };
          newRungs[editingRungIndex] = { ...newRungs[editingRungIndex], cells: targetRungCells };
          return newRungs;
        });
        setIsEditModalOpen(false);
        setEditingComponent(null);
        setCurrentLabel('');
        setSimulationRunCounter(prev => prev + 1);
    };

    const handleDeleteComponent = () => {
        setRungs(prevRungs => {
          const newRungs = [...prevRungs];
          const targetRungCells = [...newRungs[editingRungIndex].cells];
          targetRungCells[editingColIndex] = { type: 'EMPTY', id: generateUniqueId(), isEnergized: false };
          newRungs[editingRungIndex] = { ...newRungs[editingRungIndex], cells: targetRungCells };
          return newRungs;
        });
        setIsEditModalOpen(false);
        setEditingComponent(null);
        setCurrentLabel('');
        setSimulationRunCounter(prev => prev + 1);
    };

    const handleEditRungComment = (rungIndex) => {
        if (!isEditingAllowed) return; // Agora usa `isEditingAllowed`

        setEditingRungCommentIndex(rungIndex);
        setCurrentRungComment(rungs[rungIndex].comment || '');
        setIsCommentModalOpen(true);
    };

    const handleSaveRungComment = () => {
        setRungs(prevRungs => {
          const newRungs = [...prevRungs];
          newRungs[editingRungCommentIndex] = {
            ...newRungs[editingRungCommentIndex],
            comment: currentRungComment,
          };
          return newRungs;
        });
        setIsCommentModalOpen(false);
        setEditingRungCommentIndex(null);
        setCurrentRungComment('');
    };

    const handleLogout = () => {
        authService.logout();
        navigate('/login');
    };

    if (!currentUser) {
        return <div className="auth-container">Carregando informações do usuário...</div>;
    }

    return (
        <div style={{ display: 'flex', height: 'calc(100vh - 60px)', backgroundColor: '#f0f2f5', overflow: 'hidden' }}>
            {/* Paleta de Componentes */}
            <div style={{
                width: '250px',
                backgroundColor: '#fff',
                borderRight: '1px solid #ddd',
                padding: '15px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
                overflowY: 'auto',
            }}>
                {challengeMode ? ( // UI específica para o modo desafio
                    <>
                        <h3 style={{color: '#007bff'}}>{currentChallengeData.title}</h3>
                        <p style={{ fontSize: '0.9em', color: '#555', marginBottom: '10px' }}>{currentChallengeData.description}</p>
                        <p style={{ fontWeight: 'bold' }}>Tentativas restantes: {challengeAttemptsLeft}</p>
                        {userBestChallengeScore > 0 && <p style={{ fontWeight: 'bold', color: '#007bff' }}>Seu Melhor Score Pessoal: {userBestChallengeScore}</p>}
                        {challengeScore > 0 && <p style={{ fontWeight: 'bold', color: '#28a745' }}>Pontuação atual: {challengeScore}</p>}
                        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                            <button
                                onClick={submitChallenge}
                                disabled={challengeAttemptsLeft <= 0 || challengeScore > 0} 
                                style={{
                                    padding: '8px 15px',
                                    backgroundColor: (challengeAttemptsLeft <= 0 || challengeScore > 0) ? '#adb5bd' : '#28a745',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: (challengeAttemptsLeft <= 0 || challengeScore > 0) ? 'not-allowed' : 'pointer',
                                    flexGrow: 1,
                                }}
                            >
                                Submeter Solução
                            </button>
                            <button
                                onClick={resetChallenge}
                                style={{
                                    padding: '8px 15px',
                                    backgroundColor: '#ffc107',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    flexGrow: 1,
                                }}
                            >
                                Resetar Desafio
                            </button>
                        </div>
                        <button
                            onClick={exitChallengeMode}
                            style={{
                                padding: '8px 15px',
                                backgroundColor: '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                marginTop: '10px',
                            }}
                        >
                            Sair do Desafio
                        </button>
                        {challengeStatusMessage && (
                            <p style={{ marginTop: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px', backgroundColor: challengeStatusMessage.includes('Parabéns') ? '#d4edda' : '#f8d7da', color: challengeStatusMessage.includes('Parabéns') ? '#155724' : '#721c24' }}>
                                {challengeStatusMessage}
                            </p>
                        )}
                        <hr style={{ margin: '20px 0' }} /> 

                        <h3>Componentes Ladder</h3>
                        {/* Draggable enabled sempre que não estiver em simulação normal */}
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'NO_CONTACT')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───┤ ├─── Contato NO </div>
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'NC_CONTACT')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───┤/├─── Contato NF </div>
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'COIL')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───( )─── Bobina </div>
                        <p style={{marginTop: '20px', fontSize: '0.9em', color: '#666'}}>Arraste os componentes para o grid.</p>

                        {/* PAINEL DE SIMULAÇÃO - ATIVO NO MODO DESAFIO para feedback visual */}
                        <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #007bff', borderRadius: '8px', backgroundColor: '#eaf5ff', maxHeight: '300px', overflowY: 'auto', }} >
                            <h4>Monitor de Tags</h4>
                            {!isVisualSimulationActive ? (
                                <p style={{ fontSize: '0.8em', color: '#555' }}>Inicie a simulação para ver as tags.</p>
                            ) : allUniqueTags.length === 0 ? (
                                <p style={{ fontSize: '0.8em', color: '#555' }}>Nenhuma tag encontrada no programa.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {allUniqueTags.map(tagInfo => (
                                        <div key={tagInfo.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontWeight: 'bold' }}>{tagInfo.name}:</span>
                                            {tagInfo.type === 'INPUT' ? (
                                                <button onClick={() => updateSimulatedTagValue(tagInfo.name)} style={{ padding: '5px 10px', backgroundColor: simulationTags[tagInfo.name] ? '#28a745' : '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', minWidth: '80px', }} > {simulationTags[tagInfo.name] ? 'TRUE' : 'FALSE'} </button>
                                            ) : (
                                                <span style={{ padding: '5px 10px', backgroundColor: simulationTags[tagInfo.name] ? '#28a745' : '#dc3545', color: 'white', border: 'none', borderRadius: '4px', minWidth: '80px', textAlign: 'center' }} > {simulationTags[tagInfo.name] ? 'TRUE' : 'FALSE'} </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                ) : ( // UI para o modo de edição normal (quando não está em desafio)
                    <>
                        <button
                            onClick={startChallengeMode}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#007bff',
                                color: 'white',
                                border: 'none',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                marginBottom: '20px',
                            }}
                        >
                            Iniciar Desafio de Selo
                        </button>
                        {/* Componentes Ladder */}
                        <h3>Componentes Ladder</h3>
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'NO_CONTACT')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───┤ ├─── Contato NO </div>
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'NC_CONTACT')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───┤/├─── Contato NF </div>
                        <div draggable={isEditingAllowed} onDragStart={(e) => handleDragStart(e, 'COIL')} style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f0f0f0', cursor: isEditingAllowed ? 'grab' : 'not-allowed', opacity: isEditingAllowed ? 1 : 0.6, textAlign: 'left', borderRadius: '4px', }} > ───( )─── Bobina </div>
                        <p style={{marginTop: '20px', fontSize: '0.9em', color: '#666'}}>Arraste os componentes para o grid. ({isEditingAllowed ? 'Modo de edição ativo' : 'Modo de simulação ativo'})</p>

                        {/* PAINEL DE SIMULAÇÃO (apenas no modo normal) */}
                        {isVisualSimulationActive && (
                            <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #007bff', borderRadius: '8px', backgroundColor: '#eaf5ff', maxHeight: '300px', overflowY: 'auto', }} >
                                <h4>Monitor de Tags (Simulação)</h4>
                                {allUniqueTags.length === 0 ? (
                                    <p style={{ fontSize: '0.8em', color: '#555' }}>Nenhuma tag encontrada no programa.</p>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {allUniqueTags.map(tagInfo => (
                                            <div key={tagInfo.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontWeight: 'bold' }}>{tagInfo.name}:</span>
                                                {tagInfo.type === 'INPUT' ? (
                                                    <button onClick={() => updateSimulatedTagValue(tagInfo.name)} style={{ padding: '5px 10px', backgroundColor: simulationTags[tagInfo.name] ? '#28a745' : '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', minWidth: '80px', }} > {simulationTags[tagInfo.name] ? 'TRUE' : 'FALSE'} </button>
                                                ) : (
                                                    <span style={{ padding: '5px 10px', backgroundColor: simulationTags[tagInfo.name] ? '#28a745' : '#dc3545', color: 'white', border: 'none', borderRadius: '4px', minWidth: '80px', textAlign: 'center' }} > {simulationTags[tagInfo.name] ? 'TRUE' : 'FALSE'} </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Área de Construção do Ladder (Canvas Principal) */}
            <div style={{ flexGrow: 1, padding: '20px', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
                <h2 style={{ marginBottom: '20px', color: '#333' }}>Editor Ladder Logic</h2>
                <p style={{ color: '#666' }}>{currentUser.username}, arraste componentes da paleta para as células vazias ou clique para editar.</p>

                {/* Controles do Construtor */}
                <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                    <button onClick={() => addEmptyRung()} disabled={!isEditingAllowed} style={{ padding: '8px 15px', backgroundColor: !isEditingAllowed ? '#adb5bd' : '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: !isEditingAllowed ? 'not-allowed' : 'pointer', }} > Adicionar Rung </button>
                    {rungs.length > 0 && (
                        <button onClick={() => removeRung(rungs.length - 1)} disabled={!isEditingAllowed} style={{ padding: '8px 15px', backgroundColor: !isEditingAllowed ? '#adb5bd' : '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: !isEditingAllowed ? 'not-allowed' : 'pointer', }} > Remover Último Rung </button>
                    )}
                    {/* Botão de simulação visível apenas fora do modo desafio */}
                    {!challengeMode && (
                        <button onClick={toggleSimulationMode} style={{ padding: '8px 15px', backgroundColor: isVisualSimulationActive ? '#ffc107' : '#17a2b8', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginLeft: 'auto', }} > {isVisualSimulationActive ? 'Parar Simulação' : 'Iniciar Simulação'} </button>
                    )}
                </div>

                {/* Renderiza todos os rungs */}
                <div style={{ border: '1px solid #ddd', padding: '10px', backgroundColor: '#e9ecef', flexGrow: 1, overflowY: 'auto' }}>
                    {rungs.map((rungData, index) => (
                        <div key={`rung-${index}`} style={{ marginBottom: '15px', padding: '5px', borderBottom: index < rungs.length -1 ? '1px solid #bbb' : 'none' }}>
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '5px', gap: '10px' }}>
                                <span style={{ fontSize: '12px', color: '#555', marginRight: '5px' }}>Rung {index + 1}:</span>
                                {rungData.comment && <span style={{ fontSize: '12px', fontStyle: 'italic', color: '#008000' }}>// {rungData.comment}</span>}
                                <button onClick={() => handleEditRungComment(index)} disabled={!isEditingAllowed} style={{ padding: '3px 8px', fontSize: '10px', backgroundColor: !isEditingAllowed ? '#adb5bd' : '#6c757d', color: 'white', border: 'none', borderRadius: '3px', cursor: !isEditingAllowed ? 'not-allowed' : 'pointer', }} > {rungData.comment ? 'Editar Comentário' : 'Adicionar Comentário'} </button>
                            </div>
                            <LadderRung
                                rung={rungData.cells}
                                rungIndex={index}
                                onCellDrop={handleCellDrop}
                                onCellClickForEdit={handleCellClickForEdit}
                                isEditingEnabled={isEditingAllowed} // Passa a nova flag para controle de edição
                                isVisualSimulationActive={isVisualSimulationActive} // Passa a nova flag para controle visual
                                simulationTags={simulationTags}
                            />
                        </div>
                    ))}
                    {rungs.length === 0 && <p style={{ textAlign: 'center', color: '#666', marginTop: '50px' }}>Clique em "Adicionar Rung" para começar!</p>}
                </div>

                <button onClick={handleLogout} style={{ marginTop: '30px', backgroundColor: '#dc3545', padding: '10px 20px', border: 'none', borderRadius: '5px', color: 'white', cursor: 'pointer', alignSelf: 'flex-end' }}>
                    Logout
                </button>
            </div>

            {/* Modal de Edição de Componente */}
            {isEditModalOpen && editingComponent && isEditingAllowed && ( // Só permite abrir se a edição estiver habilitada
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
                }}>
                    <div style={{
                        backgroundColor: '#fff', padding: '30px', borderRadius: '8px',
                        boxShadow: '0 5px 15px rgba(0,0,0,0.3)', width: '350px', display: 'flex',
                        flexDirection: 'column', gap: '15px',
                    }}>
                        <h3>Editar Componente: {editingComponent.type}</h3>
                        <label>
                            Tag/Endereço:
                            <input type="text" value={currentTag} onChange={(e) => setCurrentTag(e.target.value)} style={{ width: 'calc(100% - 20px)', padding: '8px', marginTop: '5px', border: '1px solid #ddd', borderRadius: '4px', }} />
                        </label>
                        <label>
                            Rótulo/Descrição:
                            <input type="text" value={currentLabel} onChange={(e) => setCurrentLabel(e.target.value)} placeholder="Ex: Sensor de Nível" style={{ width: 'calc(100% - 20px)', padding: '8px', marginTop: '5px', border: '1px solid #ddd', borderRadius: '4px', }} />
                        </label>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '10px' }}>
                            <button onClick={handleSaveComponentProperties} style={{ padding: '10px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', flexGrow: 1, }} > Salvar </button>
                            <button onClick={handleDeleteComponent} style={{ padding: '10px 15px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', flexGrow: 1, }} > Excluir </button>
                            <button onClick={() => { setIsEditModalOpen(false); setCurrentLabel(''); }} style={{ padding: '10px 15px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', flexGrow: 1, }} > Cancelar </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Edição de Comentário de Rung */}
            {isCommentModalOpen && editingRungCommentIndex !== null && isEditingAllowed && ( // Só permite abrir se a edição estiver habilitada
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
                }}>
                    <div style={{
                        backgroundColor: '#fff', padding: '30px', borderRadius: '8px',
                        boxShadow: '0 5px 15px rgba(0,0,0,0.3)', width: '400px', display: 'flex',
                        flexDirection: 'column', gap: '15px',
                    }}>
                        <h3>Comentário do Rung {editingRungCommentIndex + 1}</h3>
                        <textarea value={currentRungComment} onChange={(e) => setCurrentRungComment(e.target.value)} placeholder="Digite seu comentário aqui..." rows="5" style={{ width: 'calc(100% - 20px)', padding: '8px', border: '1px solid #ddd', borderRadius: '4px', resize: 'vertical', }} />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                            <button onClick={handleSaveRungComment} style={{ padding: '10px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', }} > Salvar Comentário </button>
                            <button onClick={() => setIsCommentModalOpen(false)} style={{ padding: '10px 15px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', }} > Cancelar </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default LadderBuilderPage;