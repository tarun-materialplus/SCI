// src/utils/xlsFormConverter.js
import * as XLSX from 'xlsx';

// A helper to translate our SurveyJS-style expressions to Kobo/XLSForm syntax
function translateExpression(expression) {
  if (!expression) return '';
  // This regex is more robust for replacing curly braces
  return expression.replace(/\{([^}]+)\}/g, '${$1}');
}

export function convertJsonToXlsForm(formFields, formTitle = 'Survey') {
  const surveyRows = [];
  const choiceRows = [];
  const settingsRows = [
    { form_title: formTitle, form_id: formTitle.toLowerCase().replace(/\s+/g, '_') }
  ];

  const processedChoiceLists = new Map();

  function processFields(fields, context = {}) {
    fields.forEach(field => {
      // Handle Group Headers from our flat-list model
      if (field.isGroupHeader) {
        surveyRows.push({ type: 'begin group', name: field.id, label: field.title });
        const groupItems = formFields.filter(item => item.groupId === field.id);
        processFields(groupItems, { inGroup: true });
        surveyRows.push({ type: 'end group', name: `end_${field.id}` });
        return;
      }
      
      if (field.groupId && !context.inGroup) {
        return; // Skip items in groups, they're handled by the header
      }

      // Handle Repeats
      if (field.repeat && field.repeat.countSource) {
        const repeatCountExpression = translateExpression(`{${field.repeat.countSource}}`);
        surveyRows.push({ type: 'begin repeat', name: field.id, label: field.title, repeat_count: repeatCountExpression });
        
        const repeatedQuestion = { ...field };
        delete repeatedQuestion.repeat;
        
        // =======================================================================
        // CRITICAL FIX #1: Give the question inside the repeat a unique name
        // =======================================================================
        repeatedQuestion.id = `${field.id}_child`;
        
        processFields([repeatedQuestion], { inRepeat: true });
        surveyRows.push({ type: 'end repeat', name: `end_${field.id}` });
        return;
      }
      
      // Handle Matrix Questions
      if (field.type === 'matrix') {
        const listName = field.id.replace('field-', '');
        surveyRows.push({ type: 'begin group', name: field.id, label: field.title, appearance: 'field-list' });

        if (field.columns && !processedChoiceLists.has(listName)) {
            processedChoiceLists.set(listName, true);
            field.columns.forEach(col => {
                choiceRows.push({ list_name: listName, name: col.value || col.text.toLowerCase().replace(/\s+/g, '_'), label: col.text });
            });
        }

        if (field.rows) {
            field.rows.forEach(row => {
                surveyRows.push({
                    type: `select_one ${listName}`,
                    name: `${field.id}_${row.value || row.text.toLowerCase().replace(/\s+/g, '_')}`,
                    label: row.text
                });
            });
        }
        surveyRows.push({ type: 'end group', name: `end_${field.id}` });
        return;
      }

      const row = {};
      let questionType = field.type;
      const listName = field.id.replace('field-', '');

      if (['radiogroup', 'dropdown'].includes(field.type)) {
        questionType = `select_one ${listName}`;
      } else if (field.type === 'checkbox') {
        questionType = `select_multiple ${listName}`;
      } else if (field.type === 'comment') {
        questionType = 'text';
      } else if (field.type === 'boolean') {
        questionType = 'select_one yes_no';
        if (!processedChoiceLists.has('yes_no')) {
            processedChoiceLists.set('yes_no', true);
            choiceRows.push({ list_name: 'yes_no', name: 'true', label: 'Yes' });
            choiceRows.push({ list_name: 'yes_no', name: 'false', label: 'No' });
        }
      }

      row.type = questionType;
      row.name = field.id;
      row.label = field.title;
      
      if (field.visibleIf) row.relevant = translateExpression(field.visibleIf);
      
      // =======================================================================
      // CRITICAL FIX #2: Correctly handle read_only logic
      // =======================================================================
      if (field.enableIf) {
        // The question is read-only IF the condition is NOT met.
        row.read_only = `not(${translateExpression(field.enableIf)})`;
      }
      
      if (field.constraint) row.constraint = field.constraint;
      if (field.constraintMessage) row.constraint_message = field.constraintMessage;
      if (field.isRequired) row.required = 'yes';
      
      if (field.triggers) {
        const requireTrigger = field.triggers.find(t => t.type === 'makeRequired');
        if (requireTrigger) {
          row.required = translateExpression(requireTrigger.expression);
        }
      }

      if (field.choices && !processedChoiceLists.has(listName)) {
        processedChoiceLists.set(listName, true);
        field.choices.forEach(choice => {
            choiceRows.push({ 
                list_name: listName, 
                name: choice.value || choice.text.toLowerCase().replace(/\s+/g, '_'),
                label: choice.text
            });
        });
      }

      surveyRows.push(row);
    });
  }

  processFields(formFields);

  const surveyWorksheet = XLSX.utils.json_to_sheet(surveyRows);
  const choicesWorksheet = XLSX.utils.json_to_sheet(choiceRows);
  const settingsWorksheet = XLSX.utils.json_to_sheet(settingsRows);
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, surveyWorksheet, 'survey');
  if (choiceRows.length > 0) {
    XLSX.utils.book_append_sheet(workbook, choicesWorksheet, 'choices');
  }
  XLSX.utils.book_append_sheet(workbook, settingsWorksheet, 'settings');
  
  XLSX.writeFile(workbook, `${formTitle}.xlsx`);
}