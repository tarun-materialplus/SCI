// src/components/DynamicFormBuilder.jsx
import React from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { v4 as uuidv4 } from 'uuid';
import { set } from 'lodash'; // We need a helper for deep state updates

import QuestionPoolPanel from './QuestionPoolPanel.jsx';
import FormCanvas from './FormCanvas.jsx';

// Helper function to find a field by its ID, searching recursively inside groups
function findFieldById(fields, id) {
  for (const field of fields) {
    if (field.id === id) return field;
    if (field.type === 'panel' && field.elements) {
      const found = findFieldById(field.elements, id);
      if (found) return found;
    }
  }
  return null;
}

function DynamicFormBuilder({ formFields, setFormFields, questionPool }) {
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    // Determine if the active item is from the pool
    const isPoolQuestion = active.data.current?.isPoolQuestion;

    setFormFields((currentFields) => {
      let newFields = JSON.parse(JSON.stringify(currentFields)); // Deep copy for safe mutation

      // Find the container (group or root) of the 'over' item
      let overContainer = null;
      let overContainerPath = '';

      function findOverContainer(fields, path = '') {
        for (let i = 0; i < fields.length; i++) {
          const field = fields[i];
          if (field.id === overId) {
            overContainer = fields;
            overContainerPath = path;
            return;
          }
          if (field.type === 'panel' && field.elements) {
            findOverContainer(field.elements, `${path}[${i}].elements`);
          }
        }
      }
      
      findOverContainer(newFields);
      
      // If the drop target is a group itself, set the container to its elements array
      const overField = findFieldById(newFields, overId);
      if (overField && overField.type === 'panel') {
          overContainer = overField.elements;
          // Find the path to the group to update its elements
          findOverContainer(newFields); // This is a bit inefficient but safe
      }


      if (isPoolQuestion) {
        // --- SCENARIO 1: ADDING A NEW QUESTION FROM THE POOL ---
        const originalQuestion = questionPool.find(q => q.id === activeId);
        if (!originalQuestion) return currentFields;

        const newQuestion = {
          ...originalQuestion,
          id: `field-${uuidv4()}`,
          name: `q_${uuidv4().substring(0, 8)}`,
          title: originalQuestion.label,
        };
        delete newQuestion.label;

        if (overContainer) {
          // Dropped into a group or onto another question
          const overIndex = overContainer.findIndex(f => f.id === overId);
          if (overIndex > -1) {
            overContainer.splice(overIndex, 0, newQuestion);
          } else {
             overContainer.push(newQuestion); // Add to end of group
          }
        } else {
          // Dropped on the main canvas
          newFields.push(newQuestion);
        }
      } else {
        // --- SCENARIO 2: MOVING AN EXISTING QUESTION ---
        // Find and remove the active item from its original position
        let activeItem = null;
        let activeContainer = null;
        
        function findAndRemoveActive(fields) {
            for(let i = 0; i < fields.length; i++) {
                if(fields[i].id === activeId) {
                    activeItem = fields.splice(i, 1)[0];
                    activeContainer = fields;
                    return;
                }
                if(fields[i].type === 'panel' && fields[i].elements) {
                    findAndRemoveActive(fields[i].elements);
                }
            }
        }
        findAndRemoveActive(newFields);

        if (activeItem && overContainer) {
            // Add the active item to its new container
            const overIndex = overContainer.findIndex(f => f.id === overId);
            if(overIndex > -1) {
                overContainer.splice(overIndex, 0, activeItem);
            } else {
                overContainer.push(activeItem);
            }
        } else if (activeItem) {
            // Fallback: if something went wrong, add it back to the end of the root
            newFields.push(activeItem);
        }
      }
      
      return newFields;
    });
  };

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={handleDragEnd}
      collisionDetection={closestCenter}
    >
      <div className="form-builder-layout">
        <QuestionPoolPanel
          questionPool={questionPool}
          setFormFields={setFormFields}
        />
        <FormCanvas formFields={formFields} setFormFields={setFormFields} />
      </div>
    </DndContext>
  );
}

export default DynamicFormBuilder;