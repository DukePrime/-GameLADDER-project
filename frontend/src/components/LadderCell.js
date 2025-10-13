// frontend/src/components/LadderCell.js
import React, { useState } from 'react';

export const GRID_COLS = 15;

// Atualizado para receber as novas flags
const LadderCell = ({ element, rungIndex, colIndex, onCellDrop, onCellClickForEdit, isEditingEnabled, isVisualSimulationActive, simulationTags }) => {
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
    // O cursor agora depende de `isEditingEnabled`
    cursor: (element.type !== 'EMPTY' && !element.type.includes('POWER_RAIL') && isEditingEnabled) ? 'pointer' : 'default',
    transition: 'background-color 0.1s ease, border 0.1s ease',
    boxSizing: 'border-box',
    position: 'relative',
    paddingTop: element.tag || element.label ? '10px' : '0', 
  };

  if (element.type.includes('POWER_RAIL')) {
    cellStyle.backgroundColor = '#6c757d';
    cellStyle.color = '#fff';
    cellStyle.fontSize = '18px';
    cellStyle.minWidth = '20px';
    cellStyle.cursor = 'not-allowed';
    cellStyle.paddingTop = '0'; 
  }

  // A cor de destaque para arrastar também depende de `isEditingEnabled`
  if (isDragOver && element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && isEditingEnabled) {
    cellStyle.backgroundColor = '#e0ffe0';
    cellStyle.border = '2px dashed #28a745';
    cellStyle.cursor = 'copy';
  }

  // --- LÓGICA DE ESTILO PARA SIMULAÇÃO (agora usa `isVisualSimulationActive`) ---
  if (isVisualSimulationActive) {
    const tagValue = simulationTags[element.tag];
    const isElementEnergized = element.isEnergized;

    if (isElementEnergized) {
      cellStyle.backgroundColor = '#d4edda';
      cellStyle.border = '1px solid #28a745';
    }

    switch (element.type) {
      case 'NO_CONTACT':
        if (tagValue) {
            cellStyle.color = '#007bff';
            if (!isElementEnergized) {
                cellStyle.backgroundColor = '#fff3cd';
            }
        } else {
            cellStyle.color = '#dc3545';
        }
        break;
      case 'NC_CONTACT':
        if (!tagValue) {
            cellStyle.color = '#007bff';
             if (!isElementEnergized) {
                cellStyle.backgroundColor = '#fff3cd';
            }
        } else {
            cellStyle.color = '#dc3545';
        }
        break;
      case 'COIL':
        if (isElementEnergized) {
          cellStyle.backgroundColor = '#ffeeba';
          cellStyle.border = '1px solid #ffc107';
        } else {
          cellStyle.backgroundColor = '#f8d7da';
          cellStyle.border = '1px solid #dc3545';
        }
        break;
      case 'POWER_RAIL_LEFT':
      case 'POWER_RAIL_RIGHT':
        if (isElementEnergized) {
            cellStyle.backgroundColor = '#4e5459';
        }
        break;
      default:
        break;
    }
  }

  const renderElementSymbol = () => {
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
    // Permite arrastar se a edição estiver habilitada e for uma célula vazia válida
    if (element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && isEditingEnabled) {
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

    // Permite soltar se a edição estiver habilitada e for uma célula vazia válida
    if (element.type === 'EMPTY' && colIndex !== 0 && colIndex !== GRID_COLS - 1 && isEditingEnabled) {
      const componentType = e.dataTransfer.getData('componentType');
      if (componentType && onCellDrop) {
        onCellDrop(rungIndex, colIndex, componentType);
      }
    }
  };

  const handleClick = () => {
    // Permite clicar para editar se a edição estiver habilitada e não for uma célula vazia ou power rail
    if (isEditingEnabled && element.type !== 'EMPTY' && !element.type.includes('POWER_RAIL') && onCellClickForEdit) {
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
        <span style={{ fontSize: '8px', color: '#666', position: 'absolute', top: '2px', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>
          {element.tag}
        </span>
      )}
      {element.label && ( 
        <span style={{ fontSize: '8px', color: '#333', position: 'absolute', bottom: '2px', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>
          {element.label}
        </span>
      )}
    </div>
  );
};

export default LadderCell;