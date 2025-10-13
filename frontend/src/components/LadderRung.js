// frontend/src/components/LadderRung.js
import React from 'react';
import LadderCell from './LadderCell';
import { GRID_COLS } from './LadderCell'; // Importe GRID_COLS para consistência

// Atualizado para receber as novas flags
const LadderRung = ({ rung, rungIndex, onCellDrop, onCellClickForEdit, isEditingEnabled, isVisualSimulationActive, simulationTags }) => {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${GRID_COLS}, minmax(40px, 1fr))`, gap: '2px', border: 'none' }}>
      {rung.map((cell, colIndex) => (
        <LadderCell
          key={cell.id}
          element={cell}
          rungIndex={rungIndex}
          colIndex={colIndex}
          onCellDrop={onCellDrop}
          onCellClickForEdit={onCellClickForEdit}
          isEditingEnabled={isEditingEnabled} // Passa a nova flag para controle de edição
          isVisualSimulationActive={isVisualSimulationActive} // Passa a nova flag para controle visual
          simulationTags={simulationTags}
        />
      ))}
    </div>
  );
};

export default LadderRung;