// frontend/src/components/LadderRung.js
import React from 'react';
import LadderCell from './LadderCell';

const LadderRung = ({ rung, rungIndex, onCellDrop, onCellClickForEdit, isSimulating, simulationTags }) => { // NOVAS PROPS
  return (
    <div style={{ display: 'flex', marginBottom: '5px' }}>
      {rung.map((cell, colIndex) => (
        <LadderCell
          key={`${rungIndex}-${colIndex}-${cell.id}`}
          element={cell}
          rungIndex={rungIndex}
          colIndex={colIndex}
          onCellDrop={onCellDrop}
          onCellClickForEdit={onCellClickForEdit}
          isSimulating={isSimulating} // PASSA A PROP
          simulationTags={simulationTags} // PASSA A PROP
        />
      ))}
    </div>
  );
};

export default LadderRung;