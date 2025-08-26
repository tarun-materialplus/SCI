// src/utils/surveyJsAdapter.js

/**
 * Translates the array of fields from our custom builder into the
 * structured JSON format that the SurveyJS library requires.
 * This is the core of our hybrid architecture.
 * @param {Array} formFields - The array of question objects from our builder state.
 * @returns {Object} A SurveyJS-compatible JSON object.
 */
export function translateToSurveyJS(formFields) {
  const surveyJson = {
    pages: [
      {
        name: 'page1',
        elements: [],
      },
    ],
    showQuestionNumbers: 'on',
    // Updated completedHtml to show the final score
    completedHtml: '<h3>Thank you for completing the survey!</h3><h4>Total Score: {totalScore}</h4>',
    // Added calculatedValues to enable automatic scoring
    calculatedValues: [
        {
            name: "totalScore",
            expression: "sumScore()", // Built-in SurveyJS function
            includeIntoResult: true, // Ensures the score is in the final data
        }
    ]
  };

  if (!formFields || formFields.length === 0) {
    return surveyJson;
  }

  // If any panels are present, pass them directly
  if (formFields.some(f => f.type === 'panel')) {
    surveyJson.pages[0].elements = formFields.map(f => {
      if (f.type === 'panel') {
        return {
          type: 'panel',
          name: f.name,
          title: f.title,
          elements: f.elements.map(field => ({
            ...field,
            name: field.id,
            title: field.title,
            // ...other field properties
          }))
        };
      } else {
        return {
          ...f,
          name: f.id,
          title: f.title,
        };
      }
    });
    return surveyJson;
  }

  const surveyJsElements = formFields.map(field => {
    const isScorable = field.type === 'radiogroup' || field.type === 'dropdown';

    const newElement = {
      type: field.type,
      name: field.id,
      title: field.title,
      inputType: field.inputType,
      // Updated choices mapping logic
      choices: Array.isArray(field.choices) ? field.choices.map(choice => {
          // If the question is scorable, use the score for the value.
          // Otherwise, use the text as the value for other choice types (like checkbox).
          return {
              text: choice.text,
              value: isScorable ? choice.score : (choice.value || choice.text)
          };
      }) : field.choices,
      columns: field.columns,
      rows: field.rows,
      isRequired: field.isRequired,
      labelTrue: field.labelTrue,
      labelFalse: field.labelFalse,
      visibleIf: field.visibleIf,
      enableIf: field.enableIf,
      requireIf: field.requireIf,
      triggers: field.triggers,
    };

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
          type: field.type,
          name: `${field.id}_child`,
          title: "Response",
          choices: field.choices,
          isRequired: true,
        },
      ];
    }
    return newElement;
  });

  surveyJson.pages[0].elements = surveyJsElements;
  return surveyJson;
}