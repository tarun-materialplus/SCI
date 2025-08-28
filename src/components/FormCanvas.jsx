// src/components/FormCanvas.jsx
import React, { useState, useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { v4 as uuidv4 } from 'uuid';
import LogicEditor from './LogicEditor.jsx';
import EditQuestionModal from './EditQuestionModal.jsx';

// This component renders a single question card. It can be dragged and has Edit/Logic buttons.
function SortableFormField({ field, formFields, setFormFields }) {
  const [isLogicEditorOpen, setLogicEditorOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: field.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const removeField = () => {
    setFormFields(fields => fields.filter(f => f.id !== field.id));
  };

  const handleSaveChanges = (updatedField) => {
    setFormFields(prevFields => 
      prevFields.map(f => (f.id === updatedField.id ? updatedField : f))
    );
  };

  // A helper to show a simplified preview of the question type on the canvas
  const renderFieldPreview = () => {
    switch(field.type) {
      case 'text':
      case 'number':
        return <input type={field.type} placeholder={field.placeholder || '...'} disabled />;
      case 'comment':
        return <textarea placeholder="..." rows="2" disabled />;
      case 'radiogroup':
      case 'checkbox':
      case 'dropdown':
      case 'ranking':
        return (
            <select disabled>
                <option>Choices configured...</option>
                {field.choices?.map((c, i) => <option key={i}>{c.text || `Choice ${i+1}`}</option>)}
            </select>
        );
      case 'matrix':
         return <p className="preview-text">Matrix: {field.rows?.length || 0} rows, {field.columns?.length || 0} columns</p>
      default:
        return <p className="preview-text">Type: {field.type}</p>;
    }
  };

  return (
    <>
      <div ref={setNodeRef} style={style} className="form-field">
        <div className="drag-handle" {...attributes} {...listeners}>
          <svg viewBox="0 0 20 20" width="12"><path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 6zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 12z"></path></svg>
        </div>
        <div className="field-content">
          <label>{field.title}</label>
          <div className="logic-indicator-container">
            {field.isRequired && <span className="logic-badge required">Required</span>}
            {field.visibleIf && <span className="logic-badge visible">Visibility Logic</span>}
            {field.enableIf && <span className="logic-badge enable">Enable Logic</span>}
            {field.repeat && <span className="logic-badge repeat">Repeat Logic</span>}
          </div>
          {renderFieldPreview()}
          <div className="field-actions">
            <button onClick={() => setIsEditModalOpen(true)} className="edit-btn">Edit</button>
            <button onClick={() => setLogicEditorOpen(true)}>Add Logic</button>
            <button onClick={removeField} className="remove-btn">Remove</button>
          </div>
        </div>
      </div>
      
      {isLogicEditorOpen && (
        <LogicEditor
            field={field}
            formFields={formFields}
            setFormFields={setFormFields}
            onClose={() => setLogicEditorOpen(false)}
        />
      )}
      
      {isEditModalOpen && (
        <EditQuestionModal
            field={field}
            onSave={handleSaveChanges}
            onClose={() => setIsEditModalOpen(false)}
        />
      )}
    </>
  );
}

// A modal for selecting questions and assigning them to a named group
function GroupQuestionsModal({ formFields, onGroup, onClose }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [groupName, setGroupName] = useState('');

  const handleToggle = (id) => {
    setSelectedIds(ids => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]);
  };

  const handleSubmit = () => {
    if (!groupName.trim() || selectedIds.length < 2) {
        alert("Please enter a group name and select at least two questions.");
        return;
    }
    onGroup(selectedIds, groupName.trim());
    onClose();
  };

  return ReactDOM.createPortal(
    <div className="modal-backdrop">
      <div className="modal-content">
        <h3>Group Questions</h3>
        <div className="modal-section">
            <label htmlFor="group-name">Group Heading:</label>
            <input id="group-name" value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="e.g. Personal Info" />
        </div>
        <div className="modal-section">
          <label>Select questions to group:</label>
          <div className="group-question-list">
            {formFields.map(q => (
                <div key={q.id} className="group-question-item">
                <label>
                    <input type="checkbox" checked={selectedIds.includes(q.id)} onChange={() => handleToggle(q.id)} />
                    <span>{q.title}</span>
                </label>
                </div>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button onClick={handleSubmit} disabled={!groupName.trim() || selectedIds.length < 2}>Create Group</button>
          <button onClick={onClose} className="cancel-btn">Cancel</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// The main canvas component that orchestrates grouping and rendering
function FormCanvas({ formFields, setFormFields }) {
  const { setNodeRef } = useDroppable({ id: 'canvas-droppable' });
  const [isGroupModalOpen, setGroupModalOpen] = useState(false);

  // This function takes the selected question IDs and creates a 'panel' object
  const handleGroupQuestions = (idsToGroup, groupName) => {
    const groupId = `group-${uuidv4()}`;
    const groupTitle = groupName;

    setFormFields(currentFields => {
      const idsToGroupSet = new Set(idsToGroup);
      
      const groupHeader = {
          id: groupId,
          isGroupHeader: true,
          title: groupTitle,
      };

      const firstItemIndex = currentFields.findIndex(f => idsToGroupSet.has(f.id));

      let newFields = currentFields.map(field => {
        if (idsToGroupSet.has(field.id)) {
          return { ...field, groupId: groupId };
        }
        return field;
      });

      if (firstItemIndex > -1) {
        newFields.splice(firstItemIndex, 0, groupHeader);
      }

      return newFields;
    });
  };
  
  // This memoized calculation creates a "view model" for rendering,
  // separating the visual grouping from the flat data structure that dnd-kit needs.
  const groupedRenderData = useMemo(() => {
    const groups = {};
    const topLevelItems = [];

    formFields.forEach(field => {
      if (field.groupId) {
        if (!groups[field.groupId]) {
          const header = formFields.find(f => f.id === field.groupId);
          groups[field.groupId] = {
            title: header?.title || 'Group',
            items: []
          };
        }
        groups[field.groupId].items.push(field);
      } else {
        topLevelItems.push(field);
      }
    });

    return { groups, topLevelItems };
  }, [formFields]);


  return (
    <section ref={setNodeRef} className="form-canvas">
      <div className="canvas-header-actions">
        <button onClick={() => setGroupModalOpen(true)} disabled={formFields.filter(f => !f.groupId && !f.isGroupHeader).length < 2}>
          Group Questions
        </button>
      </div>
      {isGroupModalOpen && (
        <GroupQuestionsModal
          formFields={formFields.filter(f => !f.groupId && !f.isGroupHeader)}
          onGroup={handleGroupQuestions}
          onClose={() => setGroupModalOpen(false)}
        />
      )}
      
      {formFields.length === 0 && <p className="canvas-placeholder">Drop questions here to build your form</p>}

      {/* SortableContext needs a flat array of all draggable IDs, which formFields provides perfectly */}
      <SortableContext items={formFields.map(f => f.id)} strategy={verticalListSortingStrategy}>
        {groupedRenderData.topLevelItems.map(field => {
          // If the item is a group header, render the visual group container
          if (field.isGroupHeader) {
            const groupItems = groupedRenderData.groups[field.id]?.items || [];
            return (
              <div key={field.id} className="group-container-wrapper">
                <div className="group-header">{field.title}</div>
                <div className="group-content">
                  {/* Render the actual sortable fields inside the visual group */}
                  {groupItems.map(element => (
                    <SortableFormField
                      key={element.id}
                      field={element}
                      formFields={formFields}
                      setFormFields={setFormFields}
                    />
                  ))}
                </div>
              </div>
            );
          }
          // If the item is a regular, ungrouped question, render it directly
          if (!field.groupId) {
            return (
              <SortableFormField
                key={field.id}
                field={field}
                formFields={formFields}
                setFormFields={setFormFields}
              />
            );
          }
          // If an item is part of a group, it's rendered inside the container above, so we return null here to avoid duplication.
          return null;
        })}
      </SortableContext>
    </section>
  );
};

export default FormCanvas;