// src/App.jsx
import React, { useState } from 'react';
import DynamicFormBuilder from './components/DynamicFormBuilder.jsx';
import FormRenderer from './components/FormRenderer.jsx';
import SaveLoadModal from './components/SaveLoadModal.jsx';
import { convertJsonToXlsForm } from './utils/xlsFormConverter.js';
import { QUESTION_POOL } from './questions.js';
import './App.css';

function App() {
  const [formFields, setFormFields] = useState([]);
  const [mode, setMode] = useState('build');
  const [isSaveLoadModalOpen, setIsSaveLoadModalOpen] = useState(false);

  // Function to save the current formFields state to localStorage
  const handleSaveForm = (formName) => {
    const savedFormsIndex = JSON.parse(localStorage.getItem('savedFormsIndex')) || [];
    const existingFormIndex = savedFormsIndex.findIndex(form => form.name === formName);
    
    if (existingFormIndex > -1) {
      if (!window.confirm(`A form named "${formName}" already exists. Do you want to overwrite it?`)) {
        return; // User canceled the overwrite
      }
      savedFormsIndex[existingFormIndex].savedAt = new Date().toISOString();
    } else {
      savedFormsIndex.push({ name: formName, savedAt: new Date().toISOString() });
    }

    localStorage.setItem('savedFormsIndex', JSON.stringify(savedFormsIndex));
    localStorage.setItem(`form_${formName}`, JSON.stringify(formFields));
    
    alert(`Form "${formName}" saved successfully!`);
  };

  // Function to load a form from localStorage into the formFields state
  const handleLoadForm = (formName) => {
    const savedFormJson = localStorage.getItem(`form_${formName}`);
    if (savedFormJson) {
      setFormFields(JSON.parse(savedFormJson));
      alert(`Form "${formName}" loaded successfully!`);
    } else {
      alert(`Error: Could not find a saved form named "${formName}".`);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Dynamic Survey Builder</h1>
        <div className="header-actions">
          <button onClick={() => setIsSaveLoadModalOpen(true)} className="save-load-header-btn">
            Save / Load
          </button>
          
          <button 
            onClick={() => convertJsonToXlsForm(formFields, 'MyKoboForm')}
            className="export-btn"
            disabled={formFields.length === 0} // Disable if the form is empty
          >
            Export to XLSForm
          </button>

          <div className="mode-switcher">
            <button onClick={() => setMode('build')} disabled={mode === 'build'}>
              Build Mode
            </button>
            <button onClick={() => setMode('preview')} disabled={mode === 'preview'}>
              Preview Mode
            </button>
          </div>
        </div>
      </header>
      <main className="main-content">
        {mode === 'build' ? (
          <DynamicFormBuilder
            formFields={formFields}
            setFormFields={setFormFields}
            questionPool={QUESTION_POOL}
          />
        ) : (
          <FormRenderer formSchema={formFields} />
        )}
      </main>
      
      {isSaveLoadModalOpen && (
        <SaveLoadModal
            onSave={handleSaveForm}
            onLoad={handleLoadForm}
            onClose={() => setIsSaveLoadModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;