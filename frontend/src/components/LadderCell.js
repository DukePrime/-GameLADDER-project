// frontend/src/components/LadderCell.js
import React, { useState } from 'react';

export const GRID_COLS = 15;

// Adicionamos isSimulating e simulationTags para o estado de simulação
const LadderCell = ({ element, rungIndex, colIndex, onCellDrop, onCellClickForEdit, isSimulating, simulationTags }) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const cellStyle = {
    minWidth: '70px',
    height: '40px',
    border: '1px solid #eee',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#333',
    backgroundColor: '#fdfdfd',
    cursor: (element.type !== 'EMPTY' && !element.type.includes('POWER_RAIL') && !isSimulating) ? 'pointer' : 'default', // Desabilita clique para edição durante simulação
    transition: 'background-color 0.1s ease, border 0.1s ease',
    boxSizing: 'border-box',
    position: 'relative',
  };

  if (element.type.includes('POWER_RAIL')) {
    cellStyle.backgroundColor = '#6c757d';
    cellStyle.color = '#fff';
    cellStyle.fontSize = '18px';
    cellStyle.minWidth = '20px';
    cellStyle.cursor = 'not-allowed';
  }

  // Estilo para destacar células vazias e droppáveis (apenas fora da simulação)
  if (isDragOver && element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && !isSimulating) {
    cellStyle.backgroundColor = '#e0ffe0';
    cellStyle.border = '2px dashed #28a745';
    cellStyle.cursor = 'copy';
  }

  // --- NOVA LÓGICA DE ESTILO PARA SIMULAÇÃO ---
  if (isSimulating && element.tag && simulationTags) {
    const tagValue = simulationTags[element.tag];
    switch (element.type) {
      case 'NO_CONTACT': // Normalmente Aberto
        if (tagValue) { // Se a tag está TRUE, o contato está fechado (conduzindo)
          cellStyle.backgroundColor = '#d4edda'; // Verde claro para "ligado"
          cellStyle.border = '1px solid #28a745';
        }
        break;
      case 'NC_CONTACT': // Normalmente Fechado
        if (!tagValue) { // Se a tag está FALSE, o contato está fechado (conduzindo)
          cellStyle.backgroundColor = '#d4edda'; // Verde claro para "ligado"
          cellStyle.border = '1px solid #28a745';
        } else { // Se a tag está TRUE, o contato está aberto
          cellStyle.backgroundColor = '#f8d7da'; // Vermelho claro para "desligado"
          cellStyle.border = '1px solid #dc3545';
        }
        break;
      case 'COIL': // Bobina
        if (tagValue) { // Se a bobina está energizada
          cellStyle.backgroundColor = '#ffeeba'; // Amarelo claro para "energizado"
          cellStyle.border = '1px solid #ffc107';
        }
        break;
      default:
        break;
    }
  }
  // --- FIM DA NOVA LÓGICA DE ESTILO ---


  const renderElementSymbol = () => {
    // ... (Mesmo código existente) ...
    switch (element.type) {
      case 'POWER_RAIL_LEFT':
        return '|';
      case 'POWER_RAIL_RIGHT':
        return '|';
      case 'NO_CONTACT':
        return '───┤ ├───';
      case 'NC_CONTACT':
        return '───┤/├───';
      case 'COIL':
        return '───( )───';
      case 'EMPTY':
      default:
        return '';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault(); 
    if (element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && !isSimulating) { // Não permite arrastar durante simulação
      setIsDragOver(true);
    } else {
      setIsDragOver(false);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);

    if (element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && !isSimulating) { // Não permite drop durante simulação
      const componentType = e.dataTransfer.getData('componentType');
      if (componentType && onCellDrop) {
        onCellDrop(rungIndex, colIndex, componentType);
      }
    }
  };

  const handleClick = () => {
    // Só permite clicar para editar/excluir se NÃO estiver em modo de simulação
    if (!isSimulating && element.type !== 'EMPTY' && !element.type.includes('POWER_RAIL') && onCellClickForEdit) {
      onCellClickForEdit(rungIndex, colIndex, element);
    }
  };

  return (
    <div
      style={cellStyle}
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <pre style={{ margin: 0, padding: 0 }}>{renderElementSymbol()}</pre>
      {element.tag && (
        <span style={{ fontSize: '8px', color: '#666', marginTop: '2px', position: 'absolute', bottom: '2px' }}>
          {element.tag}
        </span>
      )}
    </div>
  );
};

export default LadderCell;