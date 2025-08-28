// src/components/EditQuestionModal.jsx
import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import '../App.css';

// A robust helper to create a safe, unique value for a choice from its text
const createChoiceValue = (text) => {
  if (!text) return `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const sanitized = text.toString().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  return sanitized || `item_${Date.now()}`;
};

// ListEditor component now includes a header for clarity and handles scoring
const ListEditor = ({ title, list, setList, prefix, isScorable }) => {
  
  const handleListChange = (index, newText) => {
    const updatedList = list.map((item, i) =>
      i === index ? { ...item, text: newText } : item
    );
    setList(updatedList);
  };
  
  const handleListAdd = () => {
    // When adding a new item, give it a unique value immediately
    const newItem = { value: `item_${Date.now()}_${list.length}`, text: '', score: 0 };
    setList([...list, newItem]);
  };
  
  const handleListRemove = (index) => {
    setList(list.filter((_, i) => i !== index));
  };
  
  const handleScoreChange = (index, newScore) => {
    const updatedList = list.map((item, i) => {
      if (i === index) {
        // Allow the input to be temporarily empty without breaking
        return { ...item, score: newScore === '' ? '' : parseInt(newScore, 10) };
      }
      return item;
    });
    setList(updatedList);
  };

  return (
    <div className="modal-section">
      <label>{title}</label>
      <div className="choice-editor">
        {isScorable && (
            <div className="choice-row" style={{ marginBottom: '8px', fontStyle: 'italic', color: '#666' }}>
                <span style={{ flexGrow: 1 }}>Choice Text</span>
                <span style={{ width: '75px', marginLeft: '8px' }}>Choice Score</span>
                <span style={{ width: '24px', marginLeft: '10px' }}></span>
            </div>
        )}
        {list.map((item, index) => (
          <div key={item.value || index} className="choice-row">
            <input
              type="text"
              value={item.text}
              placeholder={`${prefix} ${index + 1}`}
              onChange={(e) => handleListChange(index, e.target.value)}
            />
            {isScorable && (
              <input
                  type="number"
                  placeholder="Score"
                  value={item.score ?? ''}
                  onChange={(e) => handleScoreChange(index, e.target.value)}
                  style={{ width: '75px', marginLeft: '8px' }}
              />
            )}
            {list.length > 1 && (
              <button onClick={() => handleListRemove(index)} className="remove-choice-btn">-</button>
            )}
          </div>
        ))}
        <button onClick={handleListAdd} className="add-choice-btn">Add {prefix}</button>
      </div>
    </div>
  );
};


function EditQuestionModal({ field, onSave, onClose }) {
  const [title, setTitle] = useState(field.title);
  
  // On load, ensure every choice has a stable 'value' property.
  // This is the critical fix for data integrity.
  const [choices, setChoices] = useState(
    field.choices?.map(c => ({ text: c.text, score: c.score ?? 0, value: c.value || createChoiceValue(c.text) })) || []
  );
  const [matrixRows, setMatrixRows] = useState(
    field.rows?.map(r => ({ text: r.text, value: r.value || createChoiceValue(r.text) })) || []
  );
  const [matrixCols, setMatrixCols] = useState(
    field.columns?.map(c => ({ text: c.text, value: c.value || createChoiceValue(c.text) })) || []
  );

  const isScorable = field.type === 'radiogroup' || field.type === 'dropdown';

  const handleSave = () => {
    if (!title.trim()) {
      alert('Question title cannot be empty.');
      return;
    }
    const updatedField = { ...field, title };
    
    // On save, ensure all choices have a stable value and filter out empty ones.
    if (showChoicesEditor) {
        updatedField.choices = choices.map(c => ({
            text: c.text,
            value: c.value || createChoiceValue(c.text),
            score: isScorable ? (Number(c.score) || 0) : undefined,
        })).filter(c => c.text.trim() !== '');
    }

    if (field.type === 'matrix') {
      updatedField.rows = matrixRows.map(r => ({ text: r.text, value: r.value || createChoiceValue(r.text) })).filter(r => r.text.trim() !== '');
      updatedField.columns = matrixCols.map(c => ({ text: c.text, value: c.value || createChoiceValue(c.text) })).filter(c => c.text.trim() !== '');
    }
    onSave(updatedField);
    onClose();
  };
  
  const showChoicesEditor = ['radiogroup', 'checkbox', 'dropdown', 'ranking'].includes(field.type);
  const showMatrixEditor = field.type === 'matrix';

  const modalContent = (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Edit Question</h3>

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
              isScorable={false}
            />
            <ListEditor 
              title="Columns" 
              list={matrixCols} 
              setList={setMatrixCols} 
              prefix="Column"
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