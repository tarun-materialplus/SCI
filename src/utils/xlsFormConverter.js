// src/utils/xlsFormConverter.js
import * as XLSX from 'xlsx';

// A helper to translate our UI logic expressions to Kobo/XLSForm syntax
function translateExpression(expression) {
  if (!expression) return '';
  let translated = expression.replace(/\{([^}]+)\}/g, '${$1}');
  translated = translated.replace(/ empty/g, " = ''");
  translated = translated.replace(/ notempty/g, " != ''");
  return translated;
}

export function convertJsonToXlsForm(formFields, formTitle = 'Survey') {
  const surveyRows = [];
  const choiceRows = [];
  const settingsRows = [
    { form_title: formTitle, form_id: formTitle.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') }
  ];

  const processedChoiceLists = new Map();
  let totalScoreCalculation = [];

  function processFields(fields, context = {}) {
    fields.forEach(field => {
      const fieldName = field.id; 

      if (field.isGroupHeader) {
        surveyRows.push({ type: 'begin group', name: fieldName, label: field.title });
        const groupItems = formFields.filter(item => item.groupId === field.id);
        processFields(groupItems, { inGroup: true });
        surveyRows.push({ type: 'end group', name: `end_${fieldName}` });
        return;
      }
      
      if (field.groupId && !context.inGroup) return;

      if (field.repeat && field.repeat.countSource) {
        const repeatCountExpression = translateExpression(`{${field.repeat.countSource}}`);
        surveyRows.push({ type: 'begin repeat', name: fieldName, label: field.title, repeat_count: repeatCountExpression });
        const repeatedQuestion = { ...field };
        delete repeatedQuestion.repeat;
        repeatedQuestion.id = `${fieldName}_child`;
        processFields([repeatedQuestion], { inRepeat: true });
        surveyRows.push({ type: 'end repeat', name: `end_${fieldName}` });
        return;
      }
      
      if (field.type === 'matrix') {
        const listName = fieldName;
        surveyRows.push({ type: 'begin group', name: fieldName, label: field.title, appearance: 'field-list' });
        if (field.columns && !processedChoiceLists.has(listName)) {
            processedChoiceLists.set(listName, true);
            field.columns.forEach(col => {
                choiceRows.push({ list_name: listName, name: col.value, label: col.text });
            });
        }
        if (field.rows) {
            field.rows.forEach(row => {
                surveyRows.push({
                    type: `select_one ${listName}`,
                    name: `${fieldName}_${row.value}`,
                    label: row.text
                });
            });
        }
        surveyRows.push({ type: 'end group', name: `end_${fieldName}` });
        return;
      }

      const row = {};
      let questionType = field.type;
      const listName = fieldName;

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
      row.name = fieldName;
      row.label = field.title;
      
      if (field.visibleIf) row.relevant = translateExpression(field.visibleIf);
      if (field.enableIf) row.read_only = `not(${translateExpression(field.enableIf)})`;
      if (field.constraint) row.constraint = field.constraint;
      if (field.constraintMessage) row.constraint_message = field.constraintMessage;
      if (field.isRequired) row.required = 'yes';
      
      if (field.triggers) {
        const requireTrigger = field.triggers.find(t => t.type === 'makeRequired');
        if (requireTrigger) {
          row.required = translateExpression(requireTrigger.expression);
        }
      }
      
      // NEW: Handle choice filtering by adding the 'choice_filter' column
      if (field.choicesByUrl && field.choicesByUrl.sourceQuestionId) {
        const sourceQuestion = formFields.find(f => f.id === field.choicesByUrl.sourceQuestionId);
        if (sourceQuestion) {
            const filterColumnName = sourceQuestion.id; // The name of the new column in the choices sheet
            row.choice_filter = `${filterColumnName}=\${${sourceQuestion.id}}`;
        }
      }

      if (field.choices && !processedChoiceLists.has(listName)) {
        processedChoiceLists.set(listName, true);
        let isScorable = false;
        
        field.choices.forEach(choice => {
            const choiceRow = { list_name: listName, name: choice.value, label: choice.text };
            
            // Add data for the choice filter column if it exists
            if (field.choicesByUrl?.filterMap) {
                const sourceQuestion = formFields.find(f => f.id === field.choicesByUrl.sourceQuestionId);
                if (sourceQuestion) {
                    const filterColumnName = sourceQuestion.id;
                    // Find which parent choice this choice belongs to
                    for (const parentChoiceValue in field.choicesByUrl.filterMap) {
                        if (field.choicesByUrl.filterMap[parentChoiceValue].includes(choice.value)) {
                            choiceRow[filterColumnName] = parentChoiceValue;
                            break;
                        }
                    }
                }
            }
            
            choiceRows.push(choiceRow);

            if(choice.score !== undefined && choice.score !== 0) {
                isScorable = true;
            }
        });
        
        if (isScorable) {
            const scoreQuestionName = `${fieldName}_score`;
            let calculation = '';
            field.choices.forEach(choice => {
                const choiceName = choice.value;
                const score = choice.score || 0;
                calculation += `if(selected(\${${fieldName}}, '${choiceName}'), ${score}, `;
            });
            calculation += '0' + ')'.repeat(field.choices.length);

            surveyRows.push({ type: 'calculate', name: scoreQuestionName, calculation: calculation });
            totalScoreCalculation.push(`\${${scoreQuestionName}}`);
        }
      }

      surveyRows.push(row);
    });
  }

  processFields(formFields);

  if (totalScoreCalculation.length > 0) {
    surveyRows.push({ type: 'calculate', name: 'total_score', calculation: totalScoreCalculation.join(' + ') });
    surveyRows.push({ type: 'note', name: 'display_score', label: `Your total score is: \${total_score}` });
  }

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