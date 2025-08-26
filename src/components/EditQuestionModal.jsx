// src/components/EditQuestionModal.jsx
//git fixed

import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import '../App.css';

// MODIFIED: ListEditor now includes a header for clarity
const ListEditor = ({ title, list, setList, prefix, onListChange, onListAdd, onListRemove, onScoreChange, isScorable }) => (
  <div className="modal-section">
    <label>{title}</label>
    <div className="choice-editor">
        {/* ADDED: Header for clarity */}
        {isScorable && (
            <div className="choice-row" style={{ marginBottom: '8px', fontStyle: 'italic', color: '#666' }}>
                <span style={{ flexGrow: 1 }}>Choice Text</span>
                <span style={{ width: '75px', marginLeft: '8px' }}>Choice Score</span>
                <span style={{ width: '24px', marginLeft: '10px' }}></span>
            </div>
        )}
      {list.map((item, index) => (
        <div key={index} className="choice-row">
          <input
            type="text"
            value={item.text}
            placeholder={`${prefix} ${index + 1}`}
            onChange={(e) => onListChange(list, setList, index, e.target.value)}
          />
          {isScorable && (
            <input
                type="number"
                placeholder="Score"
                // MODIFIED: Allows the input to be empty without breaking
                value={item.score ?? ''}
                onChange={(e) => onScoreChange(list, setList, index, e.target.value)}
                style={{ width: '75px', marginLeft: '8px' }}
            />
          )}
          {list.length > 1 && (
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => onListRemove(list, setList, index)}
              className="remove-choice-btn"
            >
              -
            </button>
          )}
        </div>
      ))}
      <button
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => onListAdd(list, setList, prefix)}
        className="add-choice-btn"
      >
        Add {prefix}
      </button>
    </div>
  </div>
);

function EditQuestionModal({ field, onSave, onClose }) {
  const [title, setTitle] = useState(field.title);
  const [choices, setChoices] = useState(field.choices?.map(c => ({...c, score: c.score ?? 0 })) || [{ value: 'item1', text: '', score: 0 }]);
  const [matrixRows, setMatrixRows] = useState(field.rows || [{ value: 'row1', text: '' }]);
  const [matrixCols, setMatrixCols] = useState(field.columns || [{ value: 'col1', text: '' }]);

  const handleListChange = (list, setList, index, newText) => {
    const updatedList = list.map((item, i) =>
      i === index ? { ...item, text: newText } : item
    );
    setList(updatedList);
  };
  
  const handleListAdd = (list, setList, prefix) => {
    const newItem = { value: `${prefix}${list.length + 1}`, text: '', score: 0 };
    setList([...list, newItem]);
  };
  
  const handleListRemove = (list, setList, index) => {
    setList(list.filter((_, i) => i !== index));
  };
  
  // MODIFIED: Allows the score input to be temporarily empty
  const handleScoreChange = (list, setList, index, newScore) => {
      const updatedList = list.map((item, i) => {
        if (i === index) {
            if (newScore === '') {
                return { ...item, score: '' };
            }
            return { ...item, score: parseInt(newScore, 10) };
        }
        return item;
    });
    setList(updatedList);
  };

  const isScorable = field.type === 'radiogroup' || field.type === 'dropdown';

  const handleSave = () => {
    if (!title.trim()) {
      alert('Question title cannot be empty.');
      return;
    }
    const updatedField = { ...field, title };
    
    if (showChoicesEditor) {
        updatedField.choices = choices.map(c => ({
            ...c,
            // MODIFIED: Correctly converts empty string back to 0 on save
            score: isScorable ? (Number(c.score) || 0) : undefined,
        })).filter(c => c.text.trim() !== '');
    }

    if (field.type === 'matrix') {
      updatedField.rows = matrixRows.filter(r => r.text.trim() !== '');
      updatedField.columns = matrixCols.filter(c => c.text.trim() !== '');
    }
    onSave(updatedField);
    onClose();
  };
  
  const showChoicesEditor = ['radiogroup', 'checkbox', 'dropdown', 'ranking'].includes(field.type);
  const showMatrixEditor = field.type === 'matrix';

  const modalContent = (
    <div className="modal-backdrop" onMouseDown={(e) => e.stopPropagation()}>
      <div className="modal-content">
        <h3>Edit Question</h3>

        {/* ... (rest of the modal is the same) ... */}
        <div className="modal-section">
          <label htmlFor="question-title">Question Title</label>
          <input id="question-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        
        <div className="modal-section">
            <label>Question Type</label>
            <input type="text" value={field.type} disabled />
        </div>

        {showChoicesEditor && (
          <ListEditor 
            title="Choices" 
            list={choices} 
            setList={setChoices} 
            prefix="Choice"
            onListChange={handleListChange}
            onListAdd={handleListAdd}
            onListRemove={handleListRemove}
            onScoreChange={handleScoreChange}
            isScorable={isScorable}
          />
        )}
        {showMatrixEditor && (
          <>
            <ListEditor 
              title="Rows" 
              list={matrixRows} 
              setList={setMatrixRows} 
              prefix="Row"
              onListChange={handleListChange}
              onListAdd={handleListAdd}
              onListRemove={handleListRemove}
              isScorable={false}
            />
            <ListEditor 
              title="Columns" 
              list={matrixCols} 
              setList={setMatrixCols} 
              prefix="Column"
              onListChange={handleListChange}
              onListAdd={handleListAdd}
              onListRemove={handleListRemove}
              isScorable={false}
            />
          </>
        )}

        <div className="modal-actions">
          <button onClick={handleSave}>Save Changes</button>
          <button onClick={onClose} className="cancel-btn">Cancel</button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}

export default EditQuestionModal;