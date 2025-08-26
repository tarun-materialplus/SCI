// src/components/CustomQuestionModal.jsx
import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { generateCustomUniqueId } from '../utils/idGenerator.js';
import '../App.css';

// Use the custom unique ID generator for question names
const generateUniqueName = () => generateCustomUniqueId();

function CustomQuestionModal({ onSave, onClose }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('text');

  const [choices, setChoices] = useState([{ value: 'item1', text: '', score: 0 }]);
  const [matrixRows, setMatrixRows] = useState([{ value: 'row1', text: '' }]);
  const [matrixCols, setMatrixCols] = useState([{ value: 'col1', text: '' }]);

  const handleListTextChange = (list, setList, index, newText) => {
    const updatedList = list.map((item, i) =>
      i === index ? { ...item, text: newText } : item
    );
    setList(updatedList);
  };

  const handleListAddItem = (list, setList, prefix) => {
    const newItem = { value: `${prefix}${list.length + 1}`, text: '', score: 0 };
    setList([...list, newItem]);
  };

  const handleListRemoveItem = (list, setList, index) => {
    setList(list.filter((_, i) => i !== index));
  };

  // MODIFIED: Allows the input box to be temporarily empty for a better UX
  const handleScoreChange = (list, setList, index, newScore) => {
    const updatedList = list.map((item, i) => {
        if (i === index) {
            // If the user clears the input, store an empty string.
            if (newScore === '') {
                return { ...item, score: '' };
            }
            // Otherwise, store the parsed number.
            return { ...item, score: parseInt(newScore, 10) };
        }
        return item;
    });
    setList(updatedList);
  };

  const handleSave = () => {
    if (!title.trim()) {
      alert('Please enter a question title.');
      return;
    }
    const newQuestion = {
      id: generateCustomUniqueId(),
      name: generateUniqueName(),
      type,
      title,
    };
    if (type === 'text-number') {
      newQuestion.type = 'text';
      newQuestion.inputType = 'number';
    }

    const isScorable = ['radiogroup', 'dropdown'].includes(type);
    const hasChoices = ['radiogroup', 'checkbox', 'dropdown', 'ranking'].includes(type);

    if (hasChoices) {
      newQuestion.choices = choices.map(c => ({
        ...c,
        // MODIFIED: This now correctly handles empty strings, converting them back to 0 for data integrity.
        score: isScorable ? (Number(c.score) || 0) : undefined,
      })).filter(c => c.text.trim() !== '');
      if (newQuestion.choices.length < 1) {
        alert('Please add at least one choice.');
        return;
      }
    }

    if (type === 'matrix') {
      newQuestion.rows = matrixRows.filter(r => r.text.trim() !== '');
      newQuestion.columns = matrixCols.filter(c => c.text.trim() !== '');
      if (newQuestion.rows.length < 1 || newQuestion.columns.length < 1) {
        alert('Please add at least one row and one column for the matrix.');
        return;
      }
    }
    if (type === 'boolean') {
      newQuestion.labelTrue = 'Yes';
      newQuestion.labelFalse = 'No';
    }

    onSave(newQuestion);
    onClose();
  };

  // MODIFIED: Added a header row inside the ListEditor
  const ListEditor = ({ title, list, setList, prefix, isScorable }) => (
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
              onChange={(e) => handleListTextChange(list, setList, index, e.target.value)}
            />
            {isScorable && (
              <input
                type="number"
                // MODIFIED: The nullish coalescing operator (??) prevents 0 from becoming an empty string.
                value={item.score ?? ''}
                onChange={(e) => handleScoreChange(list, setList, index, e.target.value)}
                placeholder="Score"
                style={{ width: '75px', marginLeft: '8px' }}
              />
            )}
            {list.length > 1 && (
              <button onClick={() => handleListRemoveItem(list, setList, index)} className="remove-choice-btn">-</button>
            )}
          </div>
        ))}
        <button onClick={() => handleListAddItem(list, setList, prefix)} className="add-choice-btn">Add {prefix}</button>
      </div>
    </div>
  );

  const hasChoices = ['radiogroup', 'checkbox', 'dropdown', 'ranking'].includes(type);
  const isScorable = ['radiogroup', 'dropdown'].includes(type);
  const showMatrixEditor = type === 'matrix';

  const modalContent = (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Create Custom Question</h3>
        {/* ... (rest of the modal is the same) ... */}
        <div className="modal-section">
          <label htmlFor="question-title">Question Title</label>
          <input id="question-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., How satisfied are you with our service?"/>
        </div>

        <div className="modal-section">
          <label htmlFor="question-type">Question Type</label>
          <select id="question-type" value={type} onChange={(e) => setType(e.target.value)}>
            <optgroup label="Basic Inputs">
              <option value="text">Single Line Text</option>
              <option value="comment">Paragraph Text</option>
              <option value="text-number">Number Input</option>
            </optgroup>
            <optgroup label="Choices">
              <option value="radiogroup">Radio Buttons (Select One)</option>
              <option value="checkbox">Checkboxes (Select Many)</option>
              <option value="dropdown">Dropdown (Select One)</option>
              <option value="boolean">Yes/No Switch</option>
            </optgroup>
             <optgroup label="Advanced">
              <option value="rating">Rating (Stars)</option>
              <option value="matrix">Matrix (Grid)</option>
              <option value="ranking">Ranking</option>
              <option value="file">File Upload</option>
            </optgroup>
          </select>
        </div>

        {hasChoices && <ListEditor title="Choices" list={choices} setList={setChoices} prefix="Choice" isScorable={isScorable} />}
        {showMatrixEditor && (
            <>
                <ListEditor title="Rows (the questions on the left)" list={matrixRows} setList={setMatrixRows} prefix="Row" isScorable={false} />
                <ListEditor title="Columns (the answer options at the top)" list={matrixCols} setList={setCols} prefix="Column" isScorable={false} />
            </>
        )}

        <div className="modal-actions">
          <button onClick={handleSave}>Add Question to Form</button>
          <button onClick={onClose} className="cancel-btn">Cancel</button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}

export default CustomQuestionModal;