// src/utils/surveyJsAdapter.js

export function translateToSurveyJS(formFields) {
  const surveyJson = {
    pages: [
      {
        name: 'page1',
        elements: [],
      },
    ],
    showQuestionNumbers: 'on',
    completedHtml: '<h3>Thank you for completing the survey!</h3>',
  };

  if (!formFields || formFields.length === 0) {
    return surveyJson;
  }

  const surveyJsElements = formFields.map(field => {
    if (field.type === 'panel') {
      return {
        type: 'panel',
        name: field.name,
        title: field.title,
        elements: field.elements.map(element => translateSingleField(element))
      };
    }
    return translateSingleField(field);
  });

  surveyJson.pages[0].elements = surveyJsElements;
  return surveyJson;
}

function translateSingleField(field) {
  const newElement = {
    type: field.type,
    name: field.id || field.name,
    title: field.title,
  };

  if (field.inputType) newElement.inputType = field.inputType;
  if (field.columns) newElement.columns = field.columns;
  if (field.rows) newElement.rows = field.rows;
  if (field.isRequired) newElement.isRequired = field.isRequired;
  if (field.labelTrue) newElement.labelTrue = field.labelTrue;
  if (field.labelFalse) newElement.labelFalse = field.labelFalse;
  if (field.visibleIf) newElement.visibleIf = field.visibleIf;
  if (field.enableIf) newElement.enableIf = field.enableIf;
  if (field.requireIf) newElement.requireIf = field.requireIf;
  if (field.triggers) newElement.triggers = field.triggers;

  if (field.choicesByUrl && field.choicesByUrl.sourceQuestionId && field.choicesByUrl.filterMap) {
    const sourceQuestionId = field.choicesByUrl.sourceQuestionId;
    const filterMap = field.choicesByUrl.filterMap;
    const allOriginalChoices = field.choices || [];

    newElement.choices = allOriginalChoices.map(choice => {
      const choiceValue = choice.value || choice.text;
      const visibilityConditions = [];

      for (const parentChoiceValue in filterMap) {
        if (filterMap[parentChoiceValue].includes(choiceValue)) {
          visibilityConditions.push(`{${sourceQuestionId}} = '${parentChoiceValue}'`);
        }
      }

      if (visibilityConditions.length > 0) {
        return {
          ...choice,
          visibleIf: visibilityConditions.join(' or ')
        };
      }
      
      return {
        ...choice,
        visibleIf: `{${sourceQuestionId}} empty`
      };
    });
    
    newElement.choicesVisibleIf = `{${sourceQuestionId}} notempty`;

  } else if (field.choices) {
    newElement.choices = field.choices;
  }

  if (field.repeat && field.repeat.countSource) {
    newElement.type = 'paneldynamic';
    newElement.title = field.title;
    newElement.allowAddPanel = false;
    newElement.allowRemovePanel = false;
    newElement.visibleIf = `{${field.repeat.countSource}} > 0`;
    newElement.bindings = {
        panelCount: field.repeat.countSource
    };
    newElement.templateElements = [
      {
        type: field.type === 'paneldynamic' ? 'text' : field.type,
        name: `${field.id}_child`,
        title: "Response",
        choices: field.choices,
        isRequired: true,
      },
    ];
  }

  return newElement;
}