import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { v4 as uuidv4 } from 'uuid';
import '../App.css';
 
function LogicEditor({ field, formFields, setFormFields, onClose }) {
  const [isRequired, setIsRequired] = useState(!!field.isRequired);
  const [logicSavedCount, setLogicSavedCount] = useState(null);
  const [logicMode, setLogicMode] = useState('conditional');
  const [rules, setRules] = useState([]);
  const [repeatRule, setRepeatRule] = useState({ sourceQuestionId: '' });
  const [choiceFilter, setChoiceFilter] = useState({ 
    sourceQuestionId: '', 
    filterMap: {} 
  });
 
  const isEligibleForChoiceFiltering = ['radiogroup', 'dropdown'].includes(field.type);

  const currentIndex = formFields.findIndex(f => f.id === field.id);
  const availableQuestions = formFields.filter((f, idx) => idx < currentIndex);
 
  useEffect(() => {
    if (field.repeat) {
      setLogicMode('repeat');
      setRepeatRule({ sourceQuestionId: field.repeat.countSource || '' });
    } else if (isEligibleForChoiceFiltering && field.choicesByUrl) {
      setLogicMode('choiceFilter');
      setChoiceFilter({
        sourceQuestionId: field.choicesByUrl.sourceQuestionId || '',
        filterMap: field.choicesByUrl.filterMap || {}
      });
    } else {
      setLogicMode('conditional');
      const allRules = [];
      const parseExpression = (expression, type) => {
        if (!expression) return;
        const match = expression.match(/\{([^}]+)\}\s*([<>=!]+|empty|notempty)\s*'([^']*)'?/);
        if (match) {
          allRules.push({ id: uuidv4(), type, sourceQuestionId: match[1], operator: match[2], value: match[3] || '' });
        }
      };
      
      parseExpression(field.visibleIf, 'visible');
      parseExpression(field.enableIf, 'enable');
      
      setRules(allRules);
    }
  }, [field, isEligibleForChoiceFiltering]);
 
  const addRule = () => {
    const newRule = { id: uuidv4(), type: 'visible', operator: '=', value: '', sourceQuestionId: '' };
    setRules([...rules, newRule]);
  };
  
  const updateRule = (id, property, value) => {
    setRules(rules.map(rule => (rule.id === id ? { ...rule, [property]: value } : rule)));
  };

  const updateChoiceFilter = (parentChoice, filteredChoices) => {
    setChoiceFilter(prev => ({
      ...prev,
      filterMap: {
        ...prev.filterMap,
        [parentChoice]: filteredChoices
      }
    }));
  };

  const initializeAllMappings = () => {
    const sourceQuestion = availableQuestions.find(q => q.id === choiceFilter.sourceQuestionId);
    if (sourceQuestion && sourceQuestion.choices && sourceQuestion.choices.length > 0) {
      const newFilterMap = {};
      sourceQuestion.choices.forEach(choice => {
        const choiceValue = choice.value || choice.text;
        if (!choiceFilter.filterMap[choiceValue]) {
          newFilterMap[choiceValue] = [];
        } else {
          newFilterMap[choiceValue] = choiceFilter.filterMap[choiceValue];
        }
      });
      setChoiceFilter(prev => ({
        ...prev,
        filterMap: newFilterMap
      }));
    }
  };

  const removeChoiceMapping = (parentChoice) => {
    setChoiceFilter(prev => {
      const newFilterMap = { ...prev.filterMap };
      delete newFilterMap[parentChoice];
      return {
        ...prev,
        filterMap: newFilterMap
      };
    });
  };
  
  const handleSave = () => {
    setFormFields(prevFields =>
      prevFields.map(f => {
        if (f.id === field.id) {
          const updatedField = { ...f };
          delete updatedField.triggers;
          delete updatedField.repeat;
          delete updatedField.visibleIf;
          delete updatedField.enableIf;
          delete updatedField.choicesByUrl;
          
          updatedField.isRequired = isRequired;
 
          if (logicMode === 'conditional') {
            let visibleIfExpression = null;
            let enableIfExpression = null;
            
            rules.forEach(rule => {
              const { sourceQuestionId, operator, value, type } = rule;
              let expression = '';
              const refQuestion = availableQuestions.find(q => q.id === sourceQuestionId);
              if (sourceQuestionId && operator) {
                if (refQuestion && (refQuestion.type === 'checkbox' || refQuestion.type === 'ranking')) {
                  expression = `{${sourceQuestionId}} contains '${value}'`;
                } else {
                  expression = (operator === 'empty' || operator === 'notempty')
                    ? `{${sourceQuestionId}} ${operator}`
                    : `{${sourceQuestionId}} ${operator} '${value}'`;
                }
              }
 
              if (expression) {
                if (type === 'visible') {
                  visibleIfExpression = expression;
                } else if (type === 'enable') {
                  enableIfExpression = expression;
                }
              }
            });
            
            if (visibleIfExpression) updatedField.visibleIf = visibleIfExpression;
            if (enableIfExpression) updatedField.enableIf = enableIfExpression;

          } else if (logicMode === 'repeat' && repeatRule.sourceQuestionId) {
            updatedField.repeat = { countSource: repeatRule.sourceQuestionId };
          } else if (logicMode === 'choiceFilter' && isEligibleForChoiceFiltering && choiceFilter.sourceQuestionId) {
            updatedField.choicesByUrl = {
              sourceQuestionId: choiceFilter.sourceQuestionId,
              filterMap: choiceFilter.filterMap
            };
          }
          return updatedField;
        }
        return f;
      })
    );

    setLogicSavedCount(rules.length > 0 || logicMode !== 'conditional' ? 1 : 0);
    setTimeout(() => {
      setLogicSavedCount(null);
      onClose();
    }, 1200);
  };
 
  const ConditionalLogicBuilder = () => (
    <>
      <div className="rules-container">
        {rules.length === 0 && <p className='logic-note'>No conditional rules defined. Add a rule to make this question dynamic.</p>}
        {rules.map(rule => (
          <div key={rule.id} className="rule-builder">
            <div className="rule-row">
              <select value={rule.type || 'visible'} onChange={e => updateRule(rule.id, 'type', e.target.value)}>
                <option value="visible">Make question Visible</option>
                <option value="enable">Make question Enabled</option>
              </select>
              <span>if</span>
              <select value={rule.sourceQuestionId || ''} onChange={e => updateRule(rule.id, 'sourceQuestionId', e.target.value)}>
                <option value="">Select question...</option>
                {availableQuestions.map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
              </select>
              <select value={rule.operator || '='} onChange={e => updateRule(rule.id, 'operator', e.target.value)}>
                <option value="=">is equal to</option>
                <option value="<>">is not equal to</option>
                <option value="empty">is empty</option>
                <option value="notempty">is not empty</option>
              </select>
              {(rule.operator !== 'empty' && rule.operator !== 'notempty') && (() => {
                const refQuestion = availableQuestions.find(q => q.id === rule.sourceQuestionId);
                if (refQuestion && refQuestion.type === 'boolean') {
                  return (
                    <select value={rule.value === true ? 'true' : rule.value === false ? 'false' : rule.value || ''} onChange={e => updateRule(rule.id, 'value', e.target.value === 'true' ? true : e.target.value === 'false' ? false : e.target.value)}>
                      <option value="">Select...</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  );
                }
                if (refQuestion && (refQuestion.type === 'radiogroup' || refQuestion.type === 'dropdown') && Array.isArray(refQuestion.choices)) {
                  return (
                    <select value={rule.value || ''} onChange={e => updateRule(rule.id, 'value', e.target.value)}>
                      <option value="">Select choice...</option>
                      {refQuestion.choices.map(opt => (
                        <option key={opt.value || opt.text} value={opt.value || opt.text}>{opt.text || opt.value}</option>
                      ))}
                    </select>
                  );
                }
                if (refQuestion && (refQuestion.type === 'checkbox' || refQuestion.type === 'ranking') && Array.isArray(refQuestion.choices)) {
                  return (
                    <select value={rule.value || ''} onChange={e => updateRule(rule.id, 'value', e.target.value)}>
                      <option value="">Select option...</option>
                      {refQuestion.choices.map(opt => (
                        <option key={opt.value || opt.text} value={opt.value || opt.text}>{opt.text || opt.value}</option>
                      ))}
                    </select>
                  );
                }
                return (
                  <input type="text" value={rule.value || ''} placeholder="value..." onChange={e => updateRule(rule.id, 'value', e.target.value)} />
                );
              })()}
              <button onClick={() => setRules(rules.filter(r => r.id !== rule.id))} className="remove-choice-btn">-</button>
            </div>
          </div>
        ))}
      </div>
      <button onClick={addRule} className="add-choice-btn">+ Add a new conditional rule</button>
    </>
  );
 
  const RepeatLogicBuilder = () => (
     <div className="logic-builder">
        Repeat this question based on the answer to
        <select value={repeatRule.sourceQuestionId} onChange={e => setRepeatRule({ sourceQuestionId: e.target.value })}>
            <option value="">Select a question (must be a number)...</option>
            {availableQuestions.filter(q => q.inputType === 'number').map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
        </select>
        <p className='logic-note'>Note: The selected source question must be a Number Input type.</p>
    </div>
  );

  const ChoiceFilterBuilder = () => {
    const sourceQuestion = availableQuestions.find(q => q.id === choiceFilter.sourceQuestionId);
    
    return (
      <div className="choice-filter-builder">
        <div className="logic-builder">
          Filter choices based on
          <select 
            value={choiceFilter.sourceQuestionId} 
            onChange={e => setChoiceFilter(prev => ({ ...prev, sourceQuestionId: e.target.value, filterMap: {} }))}
          >
            <option value="">Select a question with choices...</option>
            {availableQuestions
              .filter(q => ['radiogroup', 'dropdown'].includes(q.type) && q.choices)
              .map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
          </select>
          
          {sourceQuestion && (
            <button 
              onClick={initializeAllMappings} 
              className="add-choice-btn"
              style={{ marginLeft: '10px', padding: '5px 10px' }}
            >
              Initialize All Mappings
            </button>
          )}
        </div>
        
        {sourceQuestion && Object.keys(choiceFilter.filterMap).length > 0 && (
          <div className="filter-mappings">
            <h4>Choice Mappings:</h4>
            {Object.entries(choiceFilter.filterMap).map(([parentChoice, filteredChoices]) => {
              const parentChoiceText = sourceQuestion.choices.find(c => (c.value || c.text) === parentChoice)?.text || parentChoice;
              return (
                <div key={parentChoice} className="filter-mapping" style={{ 
                  background: '#f9f9f9', 
                  padding: '12px', 
                  margin: '8px 0', 
                  borderRadius: '4px',
                  border: '1px solid #ddd'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong>When "{parentChoiceText}" is selected:</strong>
                    <button 
                      onClick={() => removeChoiceMapping(parentChoice)}
                      className="remove-choice-btn"
                      style={{ background: '#dc3545', color: 'white' }}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="filtered-choices" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '4px' }}>
                    {field.choices && field.choices.map(choice => {
                      const choiceVal = choice.value || choice.text;
                      return (
                        <label key={choiceVal} style={{ display: 'flex', alignItems: 'center', fontSize: '14px' }}>
                          <input
                            type="checkbox"
                            checked={filteredChoices.includes(choiceVal)}
                            onChange={e => {
                              const newFilteredChoices = e.target.checked 
                                ? [...filteredChoices, choiceVal]
                                : filteredChoices.filter(c => c !== choiceVal);
                              updateChoiceFilter(parentChoice, newFilteredChoices);
                            }}
                            style={{ marginRight: '6px' }}
                          />
                          {choice.text}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <p className='logic-note'>
          Note: This question must be a radiogroup or dropdown with choices to filter. The parent question must also be a radiogroup or dropdown.
        </p>
      </div>
    );
  };
 
  const modalContent = (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Logic for "{field.title}"</h3>
        {logicSavedCount !== null && (
          <div className="logic-saved-indicator" style={{background:'#2ecc40',color:'#fff',padding:'8px',borderRadius:'4px',marginBottom:'10px',textAlign:'center'}}>
            {logicSavedCount === 0 ? 'Logic cleared.' : `Logic saved successfully.`}
          </div>
        )}
 
        <div className="top-level-logic">
            <label>
                <input
                    type="checkbox"
                    checked={isRequired}
                    onChange={(e) => setIsRequired(e.target.checked)}
                />
                This question is always required
            </label>
        </div>
 
        <div className="logic-mode-selector">
          <label><input type="radio" value="conditional" checked={logicMode === 'conditional'} onChange={() => setLogicMode('conditional')} /> Conditional Logic (Show/Hide, Enable/Disable)</label>
          <label><input type="radio" value="repeat" checked={logicMode === 'repeat'} onChange={() => setLogicMode('repeat')} /> Repeat Logic (Loop)</label>
          {isEligibleForChoiceFiltering && (
            <label><input type="radio" value="choiceFilter" checked={logicMode === 'choiceFilter'} onChange={() => setLogicMode('choiceFilter')} /> Choice Filter</label>
          )}
        </div>
        
        {logicMode === 'conditional' && <ConditionalLogicBuilder />}
        {logicMode === 'repeat' && <RepeatLogicBuilder />}
        {logicMode === 'choiceFilter' && isEligibleForChoiceFiltering && <ChoiceFilterBuilder />}
        
        <div className="modal-actions">
          <button onClick={handleSave}>Save Logic</button>
          <button onClick={onClose} className="cancel-btn">Cancel</button>
        </div>
      </div>
    </div>
  );
 
  return ReactDOM.createPortal(modalContent, document.body);
}
 
export default LogicEditor;