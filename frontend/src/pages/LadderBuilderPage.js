// frontend/src/pages/LadderBuilderPage.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import LadderRung from '../components/LadderRung';
import { GRID_COLS } from '../components/LadderCell';

const generateUniqueId = () => Math.random().toString(36).substring(2, 9);

function LadderBuilderPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [rungs, setRungs] = useState([]);

  // Estados para edição de componentes
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState(null);
  const [editingRungIndex, setEditingRungIndex] = useState(null);
  const [editingColIndex, setEditingColIndex] = useState(null);
  const [currentTag, setCurrentTag] = useState('');

  // Estados para edição de comentários
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [editingRungCommentIndex, setEditingRungCommentIndex] = useState(null);
  const [currentRungComment, setCurrentRungComment] = useState('');

  // --- NOVOS ESTADOS PARA SIMULAÇÃO ---
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationTags, setSimulationTags] = useState({}); // { 'TAG_NAME': true/false }

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      if (rungs.length === 0) {
        addEmptyRung();
      }
    } else {
      navigate('/login');
    }
  }, [navigate, rungs.length]);


  // --- FUNÇÃO PARA COLETAR TODAS AS TAGS ÚNICAS ---
  const collectAllUniqueTags = () => {
    const uniqueTags = new Set();
    rungs.forEach(rungData => {
      rungData.cells.forEach(cell => {
        if (cell.tag && cell.tag !== '') {
          uniqueTags.add(cell.tag);
        }
      });
    });
    return Array.from(uniqueTags);
  };

  // --- FUNÇÃO PARA INICIAR/PARAR SIMULAÇÃO ---
  const toggleSimulationMode = () => {
    if (isSimulating) {
      // Parar simulação
      setIsSimulating(false);
      setSimulationTags({}); // Limpar tags simuladas
    } else {
      // Iniciar simulação
      const allTags = collectAllUniqueTags();
      const initialSimulationTags = {};
      allTags.forEach(tag => {
        initialSimulationTags[tag] = false; // Todas as tags começam como FALSE
      });
      setSimulationTags(initialSimulationTags);
      setIsSimulating(true);
    }
  };

  // --- FUNÇÃO PARA ATUALIZAR O VALOR DE UMA TAG SIMULADA ---
  const updateSimulatedTagValue = (tag) => {
    setSimulationTags(prevTags => ({
      ...prevTags,
      [tag]: !prevTags[tag], // Inverte o valor booleano da tag
    }));
  };


  const addEmptyRung = () => {
    const newRung = Array(GRID_COLS).fill(null).map((_, colIdx) => {
      if (colIdx === 0) return { type: 'POWER_RAIL_LEFT', id: generateUniqueId() };
      if (colIdx === GRID_COLS - 1) return { type: 'POWER_RAIL_RIGHT', id: generateUniqueId() };
      return { type: 'EMPTY', id: generateUniqueId() };
    });
    setRungs(prevRungs => [...prevRungs, { cells: newRung, comment: '' }]);
  };

  const removeRung = (rungIndexToRemove) => {
    setRungs(prevRungs => prevRungs.filter((_, index) => index !== rungIndexToRemove));
  };

  const handleCellDrop = (rungIndex, colIndex, componentType) => {
    if (isSimulating) return; // Não permite drop durante simulação

    setRungs(prevRungs => {
      const newRungs = [...prevRungs];
      const targetRungCells = [...newRungs[rungIndex].cells];
      
      if (targetRungCells[colIndex].type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1) {
        targetRungCells[colIndex] = { type: componentType, id: generateUniqueId(), tag: '' };
        newRungs[rungIndex] = { ...newRungs[rungIndex], cells: targetRungCells };
      }
      return newRungs;
    });
  };

  const handleDragStart = (e, componentType) => {
    if (isSimulating) { // Não permite arrastar da paleta durante simulação
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('componentType', componentType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleCellClickForEdit = (rungIndex, colIndex, element) => {
    if (isSimulating) return; // Não permite edição durante simulação

    setEditingComponent(element);
    setEditingRungIndex(rungIndex);
    setEditingColIndex(colIndex);
    setCurrentTag(element.tag || '');
    setIsEditModalOpen(true);
  };

  const handleSaveComponentProperties = () => {
    setRungs(prevRungs => {
      const newRungs = [...prevRungs];
      const targetRungCells = [...newRungs[editingRungIndex].cells];
      targetRungCells[editingColIndex] = { ...editingComponent, tag: currentTag };
      newRungs[editingRungIndex] = { ...newRungs[editingRungIndex], cells: targetRungCells };
      return newRungs;
    });
    setIsEditModalOpen(false);
    setEditingComponent(null);
  };

  const handleDeleteComponent = () => {
    setRungs(prevRungs => {
      const newRungs = [...prevRungs];
      const targetRungCells = [...newRungs[editingRungIndex].cells];
      targetRungCells[editingColIndex] = { type: 'EMPTY', id: generateUniqueId() };
      newRungs[editingRungIndex] = { ...newRungs[editingRungIndex], cells: targetRungCells };
      return newRungs;
    });
    setIsEditModalOpen(false);
    setEditingComponent(null);
  };

  const handleEditRungComment = (rungIndex) => {
    if (isSimulating) return; // Não permite edição durante simulação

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
        <h3>Componentes Ladder</h3>
        <div
          draggable={!isSimulating} // Apenas arrastável se NÃO estiver simulando
          onDragStart={(e) => handleDragStart(e, 'NO_CONTACT')}
          style={{
            padding: '10px',
            border: '1px solid #ccc',
            backgroundColor: '#f0f0f0',
            cursor: isSimulating ? 'not-allowed' : 'grab', // Cursor muda em simulação
            opacity: isSimulating ? 0.6 : 1,
            textAlign: 'left',
            borderRadius: '4px',
          }}
        >
          ───┤ ├─── Contato NO
        </div>
        <div
          draggable={!isSimulating} // Apenas arrastável se NÃO estiver simulando
          onDragStart={(e) => handleDragStart(e, 'NC_CONTACT')}
          style={{
            padding: '10px',
            border: '1px solid #ccc',
            backgroundColor: '#f0f0f0',
            cursor: isSimulating ? 'not-allowed' : 'grab',
            opacity: isSimulating ? 0.6 : 1,
            textAlign: 'left',
            borderRadius: '4px',
          }}
        >
          ───┤/├─── Contato NF
        </div>
        <div
          draggable={!isSimulating} // Apenas arrastável se NÃO estiver simulando
          onDragStart={(e) => handleDragStart(e, 'COIL')}
          style={{
            padding: '10px',
            border: '1px solid #ccc',
            backgroundColor: '#f0f0f0',
            cursor: isSimulating ? 'not-allowed' : 'grab',
            opacity: isSimulating ? 0.6 : 1,
            textAlign: 'left',
            borderRadius: '4px',
          }}
        >
          ───( )─── Bobina
        </div>
        <p style={{marginTop: '20px', fontSize: '0.9em', color: '#666'}}>Arraste os componentes para o grid. ({isSimulating ? 'Modo de simulação ativo' : 'Modo de edição ativo'})</p>

        {/* --- NOVO: PAINEL DE SIMULAÇÃO --- */}
        {isSimulating && (
            <div style={{
                marginTop: '20px',
                padding: '15px',
                border: '1px solid #007bff',
                borderRadius: '8px',
                backgroundColor: '#eaf5ff',
                maxHeight: '300px',
                overflowY: 'auto',
            }}>
                <h4>Monitor de Tags (Simulação)</h4>
                {Object.keys(simulationTags).length === 0 ? (
                    <p style={{ fontSize: '0.8em', color: '#555' }}>Nenhuma tag encontrada no programa.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {Object.entries(simulationTags).map(([tag, value]) => (
                            <div key={tag} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold' }}>{tag}:</span>
                                <button
                                    onClick={() => updateSimulatedTagValue(tag)}
                                    style={{
                                        padding: '5px 10px',
                                        backgroundColor: value ? '#28a745' : '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        minWidth: '80px',
                                    }}
                                >
                                    {value ? 'TRUE' : 'FALSE'}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )}
        {/* --- FIM DO PAINEL DE SIMULAÇÃO --- */}

      </div>

      {/* Área de Construção do Ladder (Canvas Principal) */}
      <div style={{ flexGrow: 1, padding: '20px', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ marginBottom: '20px', color: '#333' }}>Editor Ladder Logic</h2>
        <p style={{ color: '#666' }}>{currentUser.username}, arraste componentes da paleta para as células vazias ou clique para editar.</p>

        {/* Controles do Construtor */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
          <button
            onClick={addEmptyRung}
            disabled={isSimulating} // Desabilitado durante simulação
            style={{
              padding: '8px 15px',
              backgroundColor: isSimulating ? '#adb5bd' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isSimulating ? 'not-allowed' : 'pointer',
            }}
          >
            Adicionar Rung
          </button>
          {rungs.length > 0 && (
            <button
              onClick={() => removeRung(rungs.length - 1)}
              disabled={isSimulating} // Desabilitado durante simulação
              style={{
                padding: '8px 15px',
                backgroundColor: isSimulating ? '#adb5bd' : '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: isSimulating ? 'not-allowed' : 'pointer',
              }}
            >
              Remover Último Rung
            </button>
          )}
          {/* --- NOVO: BOTÃO DE SIMULAÇÃO --- */}
          <button
            onClick={toggleSimulationMode}
            style={{
              padding: '8px 15px',
              backgroundColor: isSimulating ? '#ffc107' : '#17a2b8', // Cor diferente para 'Parar' e 'Iniciar'
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginLeft: 'auto', // Empurra para a direita
            }}
          >
            {isSimulating ? 'Parar Simulação' : 'Iniciar Simulação'}
          </button>
          {/* --- FIM DO BOTÃO DE SIMULAÇÃO --- */}
        </div>

        {/* Renderiza todos os rungs */}
        <div style={{ border: '1px solid #ddd', padding: '10px', backgroundColor: '#e9ecef', flexGrow: 1, overflowY: 'auto' }}>
            {rungs.map((rungData, index) => (
                <div key={`rung-${index}`} style={{ marginBottom: '15px', padding: '5px', borderBottom: index < rungs.length -1 ? '1px solid #bbb' : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '5px', gap: '10px' }}>
                        <span style={{ fontSize: '12px', color: '#555', marginRight: '5px' }}>Rung {index + 1}:</span>
                        {rungData.comment && <span style={{ fontSize: '12px', fontStyle: 'italic', color: '#008000' }}>// {rungData.comment}</span>}
                        <button
                            onClick={() => handleEditRungComment(index)}
                            disabled={isSimulating} // Desabilitado durante simulação
                            style={{
                                padding: '3px 8px',
                                fontSize: '10px',
                                backgroundColor: isSimulating ? '#adb5bd' : '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: isSimulating ? 'not-allowed' : 'pointer',
                            }}
                        >
                            {rungData.comment ? 'Editar Comentário' : 'Adicionar Comentário'}
                        </button>
                    </div>
                    <LadderRung
                        rung={rungData.cells}
                        rungIndex={index}
                        onCellDrop={handleCellDrop}
                        onCellClickForEdit={handleCellClickForEdit}
                        isSimulating={isSimulating} // PASSA A PROP
                        simulationTags={simulationTags} // PASSA A PROP
                    />
                </div>
            ))}
            {rungs.length === 0 && <p style={{ textAlign: 'center', color: '#666', marginTop: '50px' }}>Clique em "Adicionar Rung" para começar!</p>}
        </div>

        <button onClick={handleLogout} style={{ marginTop: '30px', backgroundColor: '#dc3545', padding: '10px 20px', border: 'none', borderRadius: '5px', color: 'white', cursor: 'pointer', alignSelf: 'flex-end' }}>
          Logout
        </button>
      </div>

      {/* Modal de Edição de Componente (EXISTENTE) */}
      {isEditModalOpen && editingComponent && (
        <div style={{ /* ... (manter o mesmo código do modal de edição) ... */
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
            width: '300px',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
          }}>
            <h3>Editar Componente: {editingComponent.type}</h3>
            <label>
              Tag/Endereço:
              <input
                type="text"
                value={currentTag}
                onChange={(e) => setCurrentTag(e.target.value)}
                style={{
                  width: 'calc(100% - 20px)',
                  padding: '8px',
                  marginTop: '5px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                }}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '10px' }}>
              <button
                onClick={handleSaveComponentProperties}
                style={{
                  padding: '10px 15px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  flexGrow: 1,
                }}
              >
                Salvar
              </button>
              <button
                onClick={handleDeleteComponent}
                style={{
                  padding: '10px 15px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  flexGrow: 1,
                }}
              >
                Excluir
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                style={{
                  padding: '10px 15px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  flexGrow: 1,
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edição de Comentário de Rung (EXISTENTE) */}
      {isCommentModalOpen && editingRungCommentIndex !== null && (
        <div style={{ /* ... (manter o mesmo código do modal de comentário) ... */
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '30px',
            borderRadius: '8px',
            boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
            width: '400px',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
          }}>
            <h3>Comentário do Rung {editingRungCommentIndex + 1}</h3>
            <textarea
              value={currentRungComment}
              onChange={(e) => setCurrentRungComment(e.target.value)}
              placeholder="Digite seu comentário aqui..."
              rows="5"
              style={{
                width: 'calc(100% - 20px)',
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                resize: 'vertical',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button
                onClick={handleSaveRungComment}
                style={{
                  padding: '10px 15px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Salvar Comentário
              </button>
              <button
                onClick={() => setIsCommentModalOpen(false)}
                style={{
                  padding: '10px 15px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LadderBuilderPage;